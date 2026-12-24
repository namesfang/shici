import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { parseForm, str } from '#lib/server/form.js';
import { hashResetSecret, resetPasswordByToken } from '#lib/server/password-reset.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ url }) => {
	const token = (url.searchParams.get('token') ?? '').trim();
	let valid = false;
	if (token && token.length <= 200) {
		const row = await repositories.passwordResetToken.findByTokenHash(hashResetSecret(token));
		valid = !!row && !row.used && new Date(row.expiresAt).getTime() > Date.now();
	}
	return { token, valid };
};

const resetSchema = z.object({
	token: str,
	password: str,
	confirmPassword: str
});

export const actions: Actions = {
	default: async ({ request }) => {
		const parsed = await parseForm(request, resetSchema);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { token, password, confirmPassword } = parsed.data;
		if (password.length < 6 || password.length > 72) {
			return fail(400, { message: '密码长度需为 6–72 位' });
		}
		if (password !== confirmPassword) {
			return fail(400, { message: '两次输入的密码不一致' });
		}
		const result = await resetPasswordByToken(token, password);
		if (!result.ok) return fail(400, { message: result.message });
		return { done: true, message: '密码已重置，请使用新密码登录' };
	}
};
