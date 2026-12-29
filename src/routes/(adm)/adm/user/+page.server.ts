import { randomBytes } from 'node:crypto';
import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { keywordParam, paging, requireSuperAdmin } from '#lib/server/admin.js';
import { hashPassword, setCredentialHash } from '#lib/server/auth.js';
import { isValidEmail, normalizeEmail } from '#lib/server/mail.js';
import {
	bool,
	positiveId,
	int,
	nullableInt,
	parseForm,
	requiredStr,
	str
} from '#lib/server/form.js';
import { getDefaultPasswordHash } from '#lib/server/config-values.js';
import { repositories, transaction } from '#lib/server/repository/index.js';

function randomHex(bytes = 24): string {
	return randomBytes(bytes).toString('hex');
}

export const load: PageServerLoad = async ({ cookies, url }) => {
	const user = await requireSuperAdmin(cookies, url.pathname + url.search);
	const keyword = keywordParam(url);
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

	const [{ total, items: rows }, groups, favCounts, corCounts] = await Promise.all([
		repositories.user.listPage({ keyword, page, size: 20 }),
		repositories.userGroup.all(),
		repositories.userCollection.countGroupedByUserId(),
		repositories.correction.countGroupedByUserId()
	]);

	const groupMap = new Map(groups.map((g) => [g.id, g.name]));
	const favMap = new Map(favCounts.map((c) => [c.userId, c.count]));
	const corMap = new Map(corCounts.map((c) => [c.userId, c.count]));

	return {
		keyword,
		groups,
		...paging(page, total, 20),
		items: rows.map((u) => ({
			id: u.id,
			name: u.name,
			nick: u.nick,
			email: u.email,
			disabled: u.disabled,
			groupId: u.groupId,
			createdAt: u.createdAt,
			groupName: u.groupId ? (groupMap.get(u.groupId) ?? `#${u.groupId}`) : '—',
			favoriteCount: favMap.get(u.id) ?? 0,
			correctionCount: corMap.get(u.id) ?? 0
		})),
		currentUserId: user.id
	};
};

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(
			request,
			z.object({
				id: int(),
				name: requiredStr('请输入账号名称'),
				email: str,
				password: str,
				disabled: bool,
				groupId: nullableInt
			})
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, name, password, disabled, groupId } = parsed.data;
		const email = normalizeEmail(parsed.data.email);
		if (email && !isValidEmail(email)) return fail(400, { message: '邮箱格式不正确' });
		if (email) {
			const owner = await repositories.user.findIdByEmail(email);
			if (owner && owner.id !== id) return fail(400, { message: '该邮箱已被其他账号使用' });
		}

		const data: {
			name: string;
			email: string;
			disabled: boolean;
			groupId: number | null;
		} = { name, email, disabled, groupId };

		if (id > 0) {
			await repositories.user.updateById(id, data);
			if (password) await setCredentialHash(id, hashPassword(password));
		} else {
			// 新增账号未填写密码时直接使用系统配置 default_password 中已编码的哈希
			const passwordHash = password ? hashPassword(password) : await getDefaultPasswordHash();
			if (!passwordHash) {
				return fail(400, { message: '请输入密码或先在系统设置中配置默认密码' });
			}
			await transaction(async (tx) => {
				const created = await tx.user.create(data);
				await tx.userCredential.create({ userId: created.id, hash: passwordHash });
			});
		}
		return { message: '已保存' };
	},
	resetPassword: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		const hash = await getDefaultPasswordHash();
		if (hash) {
			// 配置值已通过 extra.encoder 编码为哈希，直接作为凭据哈希写入
			await setCredentialHash(id, hash);
			return { message: '密码已重置为默认密码' };
		}
		const password = randomHex(4);
		await setCredentialHash(id, hashPassword(password));
		return { message: `密码已重置为：${password}（请妥善保存）` };
	},
	delete: async ({ request, cookies, url }) => {
		const current = await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		if (id === current.id) return fail(400, { message: '不能删除当前登录账号' });
		await repositories.user.deleteWithRelations(id);
		return { message: '已删除' };
	}
};
