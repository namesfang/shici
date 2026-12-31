import { fail, redirect } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { TITLE } from '$app/env/public';
import { setSessionCookie } from '#lib/server/auth.js';
import { loginEnabled, signupEnabled } from '#lib/server/auth-switches.js';
import { repositories } from '#lib/server/repository/index.js';
import { parseForm, str } from '#lib/server/form.js';

const loginSchema = z
	.object({ name: str, password: str, redirectTo: str })
	.superRefine((v, ctx) => {
		if (!v.name || !v.password) {
			ctx.addIssue({ code: 'custom', message: '请输入账号与密码' });
		}
	});

function verifyPassword(password: string, hash: string): boolean {
	try {
		return bcrypt.compareSync(password, hash);
	} catch {
		return false;
	}
}

export const load: PageServerLoad = async ({ url }) => {
	const target = url.searchParams.get('redirectTo') ?? '/adm';
	const redirectTo = target.startsWith('/') && !target.startsWith('//') ? target : '/adm';
	const [enabled, canSignup] = await Promise.all([loginEnabled(), signupEnabled()]);
	return {
		redirectTo,
		enabled,
		signupEnabled: canSignup,
		description: `登录${TITLE}账号，收藏诗词与诗人，管理个人资料与纠错记录。`
	};
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const parsed = await parseForm(request, loginSchema);
		if (!parsed.ok) {
			const name = typeof parsed.raw.name === 'string' ? parsed.raw.name.trim() : '';
			return fail(400, { name, message: parsed.message });
		}
		const { name, password } = parsed.data;
		const target = parsed.data.redirectTo || '/adm';
		const redirectTo = target.startsWith('/') && !target.startsWith('//') ? target : '/adm';

		if (!(await loginEnabled())) {
			return fail(403, { name, message: '站点已关闭账号登录' });
		}

		const user = await repositories.user.findLoginByName(name);
		const credential = user
			? await repositories.userCredential.findSelectedHashByUserId(user.id)
			: null;
		if (!user || !credential || !verifyPassword(password, credential.hash)) {
			return fail(401, { name, message: '账号或密码不正确' });
		}
		if (user.disabled) {
			return fail(403, { name, message: '该账号已被冻结，请联系管理员' });
		}

		setSessionCookie(cookies, user.id);
		redirect(303, redirectTo);
	}
};
