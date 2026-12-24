import { timingSafeEqual } from 'node:crypto';
import { fail, redirect, type Cookies } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { hashPassword, hmac, setCredentialHash, setSessionCookie } from '#lib/server/auth.js';
import { repositories, transaction } from '#lib/server/repository/index.js';
import { CODE_LENGTH, TTL, createCaptcha } from '#lib/server/captcha.js';
import { parseForm, str } from '#lib/server/form.js';
import { parseConfigSwitch } from '#lib/config-param.js';
import {
	isValidEmail,
	normalizeEmail,
	resolveSiteOrigin,
	sendRegistrationNotice
} from '#lib/server/mail.js';

const signupFormSchema = z.object({
	name: str,
	password: str,
	oldPassword: str,
	email: str,
	captcha: str,
	captchaToken: str
});

const USERNAME_PATTERN = /^[\w\u4e00-\u9fa5.-]{2,32}$/;
const credentialsSchema = z.object({
	name: z.string().regex(USERNAME_PATTERN, '账号需为 2–32 位中英文、数字、下划线、点或连字符'),
	password: z.string().min(6, '密码长度需为 6–72 位').max(72, '密码长度需为 6–72 位')
});

const FAIL_COOKIE = 'shici_signup_fail';
const RECOVERY_WINDOW = 24 * 60 * 60 * 1000; // 首次失败后 24 小时自动恢复

/**
 * 是否需要验证码：仅当记录过一次失败且距首次失败未超过 24 小时。
 * 超过 24 小时（或状态被篡改）时清除状态，回到初始「不显示验证码」。
 */
function captchaRequired(cookies: Cookies): boolean {
	const raw = cookies.get(FAIL_COOKIE);
	if (!raw) return false;
	const [atText, signature] = raw.split('.');
	const at = Number(atText);
	const valid = Number.isInteger(at) && !!signature && hmac(`${at}|signup_fail`) === signature;
	if (!valid || at > Date.now() + 60_000 || Date.now() - at > RECOVERY_WINDOW) {
		cookies.delete(FAIL_COOKIE, { path: '/' });
		return false;
	}
	return true;
}

/** 记录首次提交失败时间；后续失败不刷新，保证 24 小时从首次失败算起 */
function markSignupFailure(cookies: Cookies): void {
	if (captchaRequired(cookies)) return;
	const at = Date.now();
	cookies.set(FAIL_COOKIE, `${at}.${hmac(`${at}|signup_fail`)}`, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env['NODE_ENV'] === 'production',
		maxAge: RECOVERY_WINDOW / 1000
	});
}

function clearSignupFailure(cookies: Cookies): void {
	cookies.delete(FAIL_COOKIE, { path: '/' });
}

function parseFlag(value: string | undefined | null): boolean | null {
	if (!value) return null;
	const text = value.trim();
	if (/^(false|0|no|off)$/i.test(text)) return false;
	if (/^(true|1|yes|on)$/i.test(text)) return true;
	try {
		const parsed = JSON.parse(text) as { data?: Record<string, unknown>; signup_enable?: unknown };
		const flag = parsed.data?.['signup_enable'] ?? parsed.signup_enable;
		if (typeof flag === 'boolean') return flag;
		if (typeof flag === 'string') return parseFlag(flag);
	} catch {
		// 非 JSON 配置值，忽略
	}
	return null;
}

/** 注册开关：优先读取 allow_signup，兼容 signup_enable / account_control 历史配置写法 */
async function signupEnabled(): Promise<boolean> {
	const [allow, flag, control] = await Promise.all([
		repositories.configuration.findEnabledByKey('allow_signup'),
		repositories.configuration.findEnabledByKey('signup_enable'),
		repositories.configuration.findEnabledByKey('account_control')
	]);
	if (allow) return parseConfigSwitch(allow.value, true);
	return parseFlag(flag?.value) ?? parseFlag(control?.value) ?? true;
}

function safeEqual(a: string, b: string): boolean {
	const x = Buffer.from(a);
	const y = Buffer.from(b);
	return x.length === y.length && timingSafeEqual(x, y);
}

/** 校验用户输入与令牌中的答案签名是否一致 */
function verifyCaptcha(token: string | undefined, input: string): boolean {
	if (!token || !input) return false;
	const [expText, signature] = token.split('.');
	const exp = Number(expText);
	const now = Date.now();
	if (!signature || !Number.isInteger(exp) || exp <= now || exp > now + TTL + 60_000) return false;
	const answer = input.trim().toUpperCase();
	if (!new RegExp(`^[A-Z0-9]{${CODE_LENGTH}}$`).test(answer)) return false;
	return safeEqual(hmac(`${answer}|${exp}`), signature);
}

/**
 * 历史用户（线上旧库）的原密码加密方式：bcrypt.hashSync(text, 5)。
 * 注册时用于按旧规则生成哈希，以便与历史数据比对。
 */
function hashLegacyPassword(text: string): string {
	return bcrypt.hashSync(text, 5);
}

/** 校验历史用户填写的原密码是否与库中旧哈希一致 */
function verifyLegacyPassword(text: string, hash: string): boolean {
	if (!text || !hash) return false;
	try {
		// 兼容旧实现直接以 hashSync(text, 5) 结果做字符串比对的情形
		if (hashLegacyPassword(text) === hash) return true;
		// 标准 bcrypt 比对，可正确识别 $2b$05$ 等 cost=5 的历史哈希
		return bcrypt.compareSync(text, hash);
	} catch {
		return false;
	}
}

export const load: PageServerLoad = async ({ cookies }) => {
	const requireCaptcha = captchaRequired(cookies);
	return {
		requireCaptcha,
		captcha: requireCaptcha ? createCaptcha() : null,
		enabled: await signupEnabled()
	};
};

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const parsed = await parseForm(request, signupFormSchema);
		const formName = typeof parsed.raw.name === 'string' ? parsed.raw.name.trim() : '';
		const formEmail = typeof parsed.raw.email === 'string' ? parsed.raw.email.trim() : '';
		// 任何一次失败都会记录首次失败时间，并下发新验证码：
		// 首次提交不要求验证码，第 1 次提交失败后开始要求/显示。
		const failure = (status: number, message: string, needOldPassword = false) => {
			markSignupFailure(cookies);
			return fail(status, {
				name: formName,
				email: formEmail,
				message,
				requireCaptcha: true,
				needOldPassword,
				captcha: createCaptcha()
			});
		};
		if (!parsed.ok) return failure(400, parsed.message);

		const { name, password, oldPassword, captcha, captchaToken: token } = parsed.data;
		const email = normalizeEmail(parsed.data.email);
		if (captchaRequired(cookies) && !verifyCaptcha(token, captcha)) {
			return failure(400, '验证码不正确或已过期，请重新输入');
		}

		if (!(await signupEnabled())) {
			return failure(403, '站点已关闭账号注册');
		}
		const credentials = credentialsSchema.safeParse({ name, password });
		if (!credentials.success) {
			return failure(400, credentials.error.issues[0]?.message ?? '表单参数无效');
		}
		if (email && !isValidEmail(email)) {
			return failure(400, '邮箱格式不正确');
		}

		// 仅取必要字段：线上历史库 user.created_at 为 13 位毫秒字符串，
		// Prisma 8 sqlite/datetime@1 无法解码，读取会报错。
		const existing = await repositories.user.findSignupByName(name);
		const emailOwner = email ? await repositories.user.findIdByEmail(email) : null;
		if (emailOwner && emailOwner.id !== existing?.id) {
			return failure(400, '该邮箱已被其他账号使用');
		}
		const origin = resolveSiteOrigin(url.origin);
		const notifyRegistration = (userId: number, accountName: string) => {
			if (!email) return;
			void sendRegistrationNotice({ to: email, name: accountName, origin }).catch(() => {});
		};

		if (existing) {
			if (existing.disabled) return failure(403, '该账号已被冻结，请联系管理员');
			// 历史用户认领：原密码按 bcrypt hashSync(text, 5) 的历史规则校验
			if (!oldPassword) {
				return failure(400, '该账号为历史用户，请填写原密码完成注册', true);
			}
			const credential = await repositories.userCredential.findHashByUserId(existing.id);
			if (!credential || !verifyLegacyPassword(oldPassword, credential.hash)) {
				return failure(400, '原密码不正确', true);
			}
			await setCredentialHash(existing.id, hashPassword(password));
			if (email) {
				await repositories.user
					.query()
					.where((u) => u.id.eq(existing.id))
					.updateAll({ email });
			}
			clearSignupFailure(cookies);
			setSessionCookie(cookies, existing.id);
			notifyRegistration(existing.id, name);
			redirect(303, '/adm');
		}

		const passwordHash = hashPassword(password);
		await transaction(async (tx) => {
			const user = await tx.user.create({ name, email });
			await tx.userCredential.create({ userId: user.id, hash: passwordHash });
		});
		const created = await repositories.user.findIdByName(name);
		if (!created) return failure(500, '注册失败，请稍后重试');
		clearSignupFailure(cookies);
		setSessionCookie(cookies, created.id);
		notifyRegistration(created.id, name);
		redirect(303, '/adm');
	}
};
