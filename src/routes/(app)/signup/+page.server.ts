import { timingSafeEqual } from 'node:crypto';
import { fail, redirect, type Cookies } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { hashPassword, hmac, setSessionCookie } from '#lib/server/auth.js';
import { repositories, transaction } from '#lib/server/repository/index.js';
import { CODE_LENGTH, TTL, createCaptcha } from '#lib/server/captcha.js';
import { parseForm, str } from '#lib/server/form.js';
import { parseConfigSwitch } from '#lib/components/(adm)/config-param.js';
import {
	isValidEmail,
	normalizeEmail,
	resolveSiteOrigin,
	sendRegistrationNotice
} from '#lib/server/mail.js';

const signupFormSchema = z.object({
	name: str,
	password: str,
	email: str,
	captcha: str,
	captchaToken: str
});

const USERNAME_PATTERN = /^[\w\u4e00-\u9fa5.-]{2,32}$/;
const credentialsSchema = z.object({
	name: z.string().regex(USERNAME_PATTERN, '账号需为 2–32 位中英文、数字、下划线、点或连字符'),
	password: z.string().min(1, '请输入密码')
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
		const failure = (status: number, message: string) => {
			markSignupFailure(cookies);
			return fail(status, {
				name: formName,
				email: formEmail,
				message,
				requireCaptcha: true,
				captcha: createCaptcha()
			});
		};
		if (!parsed.ok) return failure(400, parsed.message);

		const { name, password, captcha, captchaToken: token } = parsed.data;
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

		const existing = await repositories.user.findIdByName(name);
		if (existing) {
			return failure(400, '该账号已被注册，请直接登录或更换账号');
		}
		const emailOwner = email ? await repositories.user.findIdByEmail(email) : null;
		if (emailOwner) {
			return failure(400, '该邮箱已被其他账号使用');
		}
		const origin = resolveSiteOrigin(url.origin);
		const notifyRegistration = (userId: number, accountName: string) => {
			if (!email) return;
			void sendRegistrationNotice({ to: email, name: accountName, origin }).catch(() => {});
		};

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
