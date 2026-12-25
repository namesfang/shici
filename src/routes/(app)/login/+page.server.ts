import { fail, redirect } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { setSessionCookie } from '#lib/server/auth.js';
import { repositories } from '#lib/server/repository/index.js';
import { parseForm, str } from '#lib/server/form.js';
import { parseConfigSwitch } from '#lib/components/(adm)/config-param.js';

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

export const load: PageServerLoad = ({ url }) => {
	const target = url.searchParams.get('redirectTo') ?? '/adm';
	const redirectTo = target.startsWith('/') && !target.startsWith('//') ? target : '/adm';
	return { redirectTo };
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

		const [allowLogin, legacyConfig] = await Promise.all([
			repositories.configuration.findEnabledByKey('allow_login'),
			repositories.configuration.findEnabledByKey('account_control')
		]);
		let loginEnabled = true;
		if (allowLogin) {
			loginEnabled = parseConfigSwitch(allowLogin.value, true);
		} else if (legacyConfig?.value) {
			try {
				const parsed = JSON.parse(legacyConfig.value) as {
					data?: { login_enable?: boolean };
				};
				loginEnabled = parsed.data?.login_enable !== false;
			} catch {
				loginEnabled = true;
			}
		}
		if (!loginEnabled) {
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
