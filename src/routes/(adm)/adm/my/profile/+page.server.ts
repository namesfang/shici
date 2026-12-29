import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireLogin } from '#lib/server/admin.js';
import { parseForm, str } from '#lib/server/form.js';
import { isValidEmail, normalizeEmail } from '#lib/server/mail.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	const session = await requireLogin(cookies, url.pathname + url.search);
	const user = await repositories.user.findProfileById(session.id);
	return {
		profile: {
			name: user?.name ?? session.name,
			nick: user?.nick ?? '',
			email: user?.email ?? ''
		}
	};
};

const profileSchema = z.object({
	nick: str,
	email: str
});

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		const session = await requireLogin(cookies, url.pathname);
		const parsed = await parseForm(request, profileSchema);
		if (!parsed.ok) return fail(400, { message: parsed.message });

		const nick = parsed.data.nick;
		if (Array.from(nick).length > 30) {
			return fail(400, { message: '昵称不能超过 30 个字' });
		}

		const email = normalizeEmail(parsed.data.email);
		if (email) {
			if (!isValidEmail(email)) return fail(400, { message: '邮箱格式不正确' });
			const owner = await repositories.user.findIdByEmail(email);
			if (owner && owner.id !== session.id) {
				return fail(400, { message: '该邮箱已被其他账号使用' });
			}
		}

		await repositories.user.updateProfileById(session.id, { nick, email });
		return { message: '个人资料已保存' };
	}
};
