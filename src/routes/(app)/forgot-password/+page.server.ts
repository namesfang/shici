import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { TITLE } from '$app/env/public';
import { parseForm, str } from '#lib/server/form.js';
import {
	isValidEmail,
	normalizeEmail,
	resolveSiteOrigin,
	sendPasswordResetMail
} from '#lib/server/mail.js';
import { issuePasswordReset } from '#lib/server/password-reset.js';
import { repositories } from '#lib/server/repository/index.js';

const requestSchema = z.object({ email: str });

export const load: PageServerLoad = () => ({
	description: `通过注册邮箱找回${TITLE}账号密码。`
});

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
					ttlHours: issued.ttlHours
				});
			}
		}

		// 无论邮箱是否存在都跳转首页，避免泄露账号绑定情况
		redirect(303, '/');
	}
};
