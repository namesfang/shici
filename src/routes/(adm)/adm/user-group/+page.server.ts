import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireSuperAdmin } from '#lib/server/admin.js';
import { parseAdminGroupId } from '#lib/server/auth.js';
import { int, parseForm, positiveId, requiredStr, str } from '#lib/server/form.js';
import { ConfigurationRepository, repositories } from '#lib/server/repository/index.js';

async function getAdminGroupId(): Promise<number | null> {
	const config = await repositories.configuration.findEnabledValueByKey(
		ConfigurationRepository.ADMIN_GROUP_CONFIG_KEY
	);
	return parseAdminGroupId(config?.value);
}

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const [groups, users, adminGroupId] = await Promise.all([
		repositories.userGroup.listOrdered(),
		repositories.user.all(),
		getAdminGroupId()
	]);

	const userCountMap = new Map<number, number>();
	for (const u of users) {
		if (u.groupId) userCountMap.set(u.groupId, (userCountMap.get(u.groupId) ?? 0) + 1);
	}

	return {
		adminGroupId,
		items: groups.map((g) => ({
			...g,
			userCount: userCountMap.get(g.id) ?? 0
		}))
	};
};

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(
			request,
			z.object({ id: int(), name: requiredStr('请输入分组名称'), code: str, remark: str })
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, name, code, remark } = parsed.data;
		if (id > 0) {
			if (id === (await getAdminGroupId())) {
				return fail(400, { message: '管理员组不可编辑' });
			}
			await repositories.userGroup.updateById(id, { name, code, remark });
		} else {
			await repositories.userGroup.create({ name, code, remark });
		}
		return { message: '已保存' };
	},
	delete: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		if (id === (await getAdminGroupId())) {
			return fail(400, { message: '管理员组不可删除' });
		}
		const users = await repositories.user.countByGroupId(id);
		if (users > 0) return fail(400, { message: `分组下仍有 ${users} 名用户，不能删除` });
		await repositories.userGroup.deleteById(id);
		return { message: '已删除' };
	}
};
