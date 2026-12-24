import 'dotenv/config';
import { resolve4, resolveMx } from 'node:dns/promises';
import nodemailer from 'nodemailer';

export interface MailConfig {
	host: string;
	port: number;
	secure: boolean;
	user: string;
	pass: string;
	from: string;
	fromName: string;
}

export interface MailMessage {
	subject: string;
	text: string;
	html: string;
}

export interface SendResult {
	delivered: boolean;
	skipped?: 'invalid' | 'unconfigured' | 'unreachable';
	error?: string;
}

export type MailDomainCheck = 'ok' | 'unreachable' | 'unknown';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_FROM_NAME = '中华诗词网';
const DNS_TIMEOUT_MS = 3000;

function env(name: string): string {
	return (process.env[name] ?? '').trim();
}

/** 邮箱归一化：去首尾空白并转小写，库内统一存归一化后的地址 */
export function normalizeEmail(value: string): string {
	return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
	const email = normalizeEmail(value);
	if (!email || email.length > 254) return false;
	const parts = email.split('@');
	if (parts.length !== 2) return false;
	const [local, domain] = parts;
	if (!local || !domain || local.length > 64 || domain.length > 253) return false;
	if (!EMAIL_PATTERN.test(email)) return false;
	if (domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) return false;
	return true;
}

/** 站点公开访问地址：优先 SITE_ORIGIN，其次请求来源，去掉末尾斜杠 */
export function resolveSiteOrigin(fallback = ''): string {
	const origin = env('SITE_ORIGIN') || fallback || 'http://localhost:5173';
	return origin.replace(/\/+$/, '');
}

/** 读取 SMTP 配置；未配置 SMTP_HOST / 发件地址时返回 null（开发环境降级为日志输出） */
export function getMailConfig(): MailConfig | null {
	const host = env('SMTP_HOST');
	if (!host) return null;
	const port = Number(env('SMTP_PORT')) || 465;
	const secureText = env('SMTP_SECURE').toLowerCase();
	const secure = secureText ? !['false', '0', 'no', 'off'].includes(secureText) : port === 465;
	const user = env('SMTP_USER');
	const from = env('MAIL_FROM') || user;
	if (!from) return null;
	return {
		host,
		port,
		secure,
		user,
		pass: env('SMTP_PASS'),
		from,
		fromName: env('MAIL_FROM_NAME') || DEFAULT_FROM_NAME
	};
}

function dnsErrorCode(err: unknown): string {
	if (typeof err !== 'object' || err === null || !('code' in err)) return '';
	const code = (err as { code?: unknown }).code;
	return typeof code === 'string' || typeof code === 'number' ? String(code) : '';
}

/**
 * 发送前预检收件域名是否可接收邮件：优先 MX 记录，无 MX 时回退 A 记录。
 * 明确的域名不存在/无记录返回 unreachable；超时或临时 DNS 故障返回 unknown（不阻断发送）。
 */
export async function checkMailDomain(
	email: string,
	timeoutMs = DNS_TIMEOUT_MS
): Promise<MailDomainCheck> {
	const domain = normalizeEmail(email).split('@')[1];
	if (!domain) return 'unreachable';

	const lookup = async (): Promise<MailDomainCheck> => {
		try {
			const records = await resolveMx(domain);
			if (records.some((r) => r.exchange)) return 'ok';
		} catch (err) {
			const code = dnsErrorCode(err);
			if (code === 'ENOTFOUND' || code === 'ENODATA' || code === 'NXDOMAIN') return 'unreachable';
			return 'unknown';
		}
		try {
			const addresses = await resolve4(domain);
			return addresses.length > 0 ? 'ok' : 'unreachable';
		} catch (err) {
			const code = dnsErrorCode(err);
			if (code === 'ENOTFOUND' || code === 'ENODATA' || code === 'NXDOMAIN') return 'unreachable';
			return 'unknown';
		}
	};

	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<MailDomainCheck>((resolve) => {
		timer = setTimeout(() => resolve('unknown'), timeoutMs);
		timer.unref?.();
	});
	try {
		return await Promise.race([lookup(), timeout]);
	} finally {
		if (timer) clearTimeout(timer);
	}
}

function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

/** 把小时数格式化为邮件里的中文时长文案 */
export function formatTtl(hours: number): string {
	if (Number.isInteger(hours) && hours >= 1) return `${hours} 小时`;
	const minutes = Math.max(1, Math.round(hours * 60));
	if (minutes >= 60) {
		const h = Math.floor(minutes / 60);
		const m = minutes % 60;
		return m > 0 ? `${h} 小时 ${m} 分钟` : `${h} 小时`;
	}
	return `${minutes} 分钟`;
}

export function buildRegistrationMail(input: { name: string; origin: string }): MailMessage {
	const origin = resolveSiteOrigin(input.origin);
	const loginUrl = `${origin}/login`;
	const name = input.name;
	const subject = '注册成功 · 中华诗词网';
	const text = [
		`${name}，你好：`,
		'',
		`你已成功注册中华诗词网账号「${name}」。`,
		`登录地址：${loginUrl}`,
		'',
		'如非本人操作，请忽略本邮件。',
		'',
		'中华诗词网'
	].join('\n');
	const html = [
		`<p>${escapeHtml(name)}，你好：</p>`,
		`<p>你已成功注册中华诗词网账号「${escapeHtml(name)}」。</p>`,
		`<p>登录地址：<a href="${escapeHtml(loginUrl)}">${escapeHtml(loginUrl)}</a></p>`,
		'<p>如非本人操作，请忽略本邮件。</p>',
		'<p>中华诗词网</p>'
	].join('');
	return { subject, text, html };
}

export function buildPasswordResetMail(input: {
	name: string;
	origin: string;
	token: string;
	code: string;
	ttlHours: number;
}): MailMessage {
	const origin = resolveSiteOrigin(input.origin);
	const link = `${origin}/reset-password?token=${encodeURIComponent(input.token)}`;
	const ttlText = formatTtl(input.ttlHours);
	const name = input.name;
	const subject = '找回密码 · 中华诗词网';
	const text = [
		`${name}，你好：`,
		'',
		`你正在申请找回中华诗词网账号「${name}」的密码，请在 ${ttlText}内完成操作：`,
		'',
		'方式一：打开下面的链接设置新密码（一次性链接，仅可使用一次）：',
		link,
		'',
		'方式二：在找回密码页面输入以下 6 位验证码，直接设置新密码：',
		input.code,
		'',
		'如非本人操作，请忽略本邮件，你的密码不会被修改。',
		'',
		'中华诗词网'
	].join('\n');
	const html = [
		`<p>${escapeHtml(name)}，你好：</p>`,
		`<p>你正在申请找回中华诗词网账号「${escapeHtml(name)}」的密码，请在 ${escapeHtml(ttlText)}内完成操作：</p>`,
		`<p><strong>方式一：</strong>打开下面的链接设置新密码（一次性链接，仅可使用一次）：<br><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>`,
		`<p><strong>方式二：</strong>在找回密码页面输入以下 6 位验证码，直接设置新密码：<br><strong style="font-size:20px;letter-spacing:4px">${escapeHtml(input.code)}</strong></p>`,
		'<p>如非本人操作，请忽略本邮件，你的密码不会被修改。</p>',
		'<p>中华诗词网</p>'
	].join('');
	return { subject, text, html };
}

async function deliver(to: string, message: MailMessage): Promise<SendResult> {
	const config = getMailConfig();
	if (!config) {
		console.info(
			`[mail:log] SMTP 未配置，未实际发送\nTo: ${to}\nSubject: ${message.subject}\n${message.text}`
		);
		return { delivered: false, skipped: 'unconfigured' };
	}

	const domainCheck = await checkMailDomain(to);
	if (domainCheck === 'unreachable') {
		console.warn(`[mail] 收件域名无法接收邮件（无 MX/A 记录），跳过发送：${to}`);
		return { delivered: false, skipped: 'unreachable' };
	}

	try {
		const transporter = nodemailer.createTransport({
			host: config.host,
			port: config.port,
			secure: config.secure,
			auth: config.user ? { user: config.user, pass: config.pass } : undefined,
			connectionTimeout: 10_000,
			greetingTimeout: 10_000,
			socketTimeout: 15_000
		});
		await transporter.sendMail({
			from: { name: config.fromName, address: config.from },
			to,
			subject: message.subject,
			text: message.text,
			html: message.html
		});
		return { delivered: true };
	} catch (err) {
		const error = err instanceof Error ? err.message : String(err);
		console.error(`[mail] 发送失败（${to}）：${error}`);
		return { delivered: false, error };
	}
}

/** 注册成功通知邮件；发信失败只记录日志，不影响注册流程 */
export async function sendRegistrationNotice(input: {
	to: string;
	name: string;
	origin: string;
}): Promise<SendResult> {
	const to = normalizeEmail(input.to);
	if (!isValidEmail(to)) return { delivered: false, skipped: 'invalid' };
	return deliver(to, buildRegistrationMail({ name: input.name, origin: input.origin }));
}

/** 密码找回邮件：同时包含一次性重置链接与 6 位验证码 */
export async function sendPasswordResetMail(input: {
	to: string;
	name: string;
	origin: string;
	token: string;
	code: string;
	ttlHours: number;
}): Promise<SendResult> {
	const to = normalizeEmail(input.to);
	if (!isValidEmail(to)) return { delivered: false, skipped: 'invalid' };
	return deliver(
		to,
		buildPasswordResetMail({
			name: input.name,
			origin: input.origin,
			token: input.token,
			code: input.code,
			ttlHours: input.ttlHours
		})
	);
}
