import { fail } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireLogin } from '#lib/server/admin.js';
import { hashPassword, setCredentialHash } from '#lib/server/auth.js';
import { parseForm, str } from '#lib/server/form.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireLogin(cookies, url.pathname + url.search);
	return {};
};

const passwordSchema = z.object({
	oldPassword: str,
	password: str,
	confirmPassword: str
});

function verifyPassword(password: string, hash: string): boolean {
	try {
		return bcrypt.compareSync(password, hash);
	} catch {
		return false;
	}
}

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		const session = await requireLogin(cookies, url.pathname);
		const parsed = await parseForm(request, passwordSchema);
		if (!parsed.ok) return fail(400, { message: parsed.message });

		const { oldPassword, password, confirmPassword } = parsed.data;
		if (!oldPassword) return fail(400, { message: '请输入当前密码' });
		if (!password) return fail(400, { message: '请输入新密码' });
		if (password !== confirmPassword) {
			return fail(400, { message: '两次输入的新密码不一致' });
		}

		const credential = await repositories.userCredential.findHashByUserId(session.id);
		if (!credential || !verifyPassword(oldPassword, credential.hash)) {
			return fail(400, { message: '当前密码不正确' });
		}
		if (password === oldPassword) {
			return fail(400, { message: '新密码不能与当前密码相同' });
		}

		await setCredentialHash(session.id, hashPassword(password));
		return { message: '密码已修改，下次登录请使用新密码' };
	}
};
