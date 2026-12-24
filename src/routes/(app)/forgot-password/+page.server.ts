import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { parseForm, str } from '#lib/server/form.js';
import {
	isValidEmail,
	normalizeEmail,
	resolveSiteOrigin,
	sendPasswordResetMail
} from '#lib/server/mail.js';
import {
	RESET_CODE_LENGTH,
	issuePasswordReset,
	resetPasswordByCode
} from '#lib/server/password-reset.js';
import { repositories } from '#lib/server/repository/index.js';

const requestSchema = z.object({ email: str });
const resetSchema = z.object({
	email: str,
	code: str,
	password: str,
	confirmPassword: str
});

const REQUEST_NOTICE =
	'如果该邮箱已绑定账号，我们已发送重置邮件，请查收（含一次性重置链接与 6 位验证码）';

export const load: PageServerLoad = () => ({});

export const actions: Actions = {
	request: async ({ request, url }) => {
		const parsed = await parseForm(request, requestSchema);
		if (!parsed.ok) return fail(400, { requestMessage: parsed.message, email: '' });
		const email = normalizeEmail(parsed.data.email);
		if (!isValidEmail(email)) {
			return fail(400, { requestMessage: '请输入正确的邮箱地址', email: parsed.data.email });
		}

		const user = await repositories.user.findAuthByEmail(email);
		if (user && !user.disabled) {
			const issued = await issuePasswordReset({
				id: user.id,
				name: user.name,
				email: user.email,
				disabled: user.disabled
			});
			if (issued.ok) {
				await sendPasswordResetMail({
					to: user.email,
					name: user.name,
					origin: resolveSiteOrigin(url.origin),
					token: issued.token,
					code: issued.code,
					ttlHours: issued.ttlHours
				});
			}
		}

		// 无论邮箱是否存在都返回同一提示，避免泄露账号绑定情况
		return { requestOk: true, requestMessage: REQUEST_NOTICE, email };
	},

	reset: async ({ request }) => {
		const parsed = await parseForm(request, resetSchema);
		if (!parsed.ok) {
			return fail(400, { resetMessage: parsed.message, resetEmail: '', resetCode: '' });
		}
		const email = normalizeEmail(parsed.data.email);
		const code = parsed.data.code.trim();
		const keep = { resetEmail: parsed.data.email, resetCode: code };
		if (!isValidEmail(email)) {
			return fail(400, { ...keep, resetMessage: '请输入正确的邮箱地址' });
		}
		if (!new RegExp(`^\\d{${RESET_CODE_LENGTH}}$`).test(code)) {
			return fail(400, {
				...keep,
				resetMessage: `请输入邮件中的 ${RESET_CODE_LENGTH} 位数字验证码`
			});
		}
		const { password, confirmPassword } = parsed.data;
		if (password.length < 6 || password.length > 72) {
			return fail(400, { ...keep, resetMessage: '密码长度需为 6–72 位' });
		}
		if (password !== confirmPassword) {
			return fail(400, { ...keep, resetMessage: '两次输入的密码不一致' });
		}

		const result = await resetPasswordByCode(email, code, password);
		if (!result.ok) return fail(400, { ...keep, resetMessage: result.message });
		return { resetDone: true, resetMessage: '密码已重置，请使用新密码登录' };
	}
};
