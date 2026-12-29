import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireSuperAdmin } from '#lib/server/admin.js';
import {
	bool,
	int,
	nullableInt,
	parseForm,
	positiveId,
	requiredStr,
	str
} from '#lib/server/form.js';
import { DEFAULT_ADMIN_ICON, isAdminIconName } from '#lib/components/(adm)/admin-icons.js';
import { repositories, type Row } from '#lib/server/repository/index.js';

function isSafeMenuHref(href: string): boolean {
	return href.startsWith('/') && !href.startsWith('//');
}

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const rows = await repositories.menu.listOrdered();
	const labelMap = new Map(rows.map((row) => [row.id, row.label]));
	const groups = rows.filter((row) => row.parentId === null);
	const groupIds = new Set(groups.map((row) => row.id));

	// 按「分组 → 分组下菜单项」顺序展示，父级不存在的孤立项排在最后
	const ordered: Row<'Menu'>[] = [];
	for (const group of groups) {
		ordered.push(group);
		ordered.push(...rows.filter((row) => row.parentId === group.id));
	}
	ordered.push(...rows.filter((row) => row.parentId !== null && !groupIds.has(row.parentId)));

	return {
		items: ordered.map((row) => ({
			...row,
			isGroup: row.parentId === null,
			parentLabel:
				row.parentId === null ? '（顶级分组）' : (labelMap.get(row.parentId) ?? `#${row.parentId}`)
		}))
	};
};

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(
			request,
			z.object({
				id: int(),
				parentId: nullableInt,
				label: requiredStr('请填写名称'),
				href: str,
				icon: str,
				hint: str,
				orderNumber: int(99),
				isCommon: bool,
				disabled: bool
			})
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, ...data } = parsed.data;

		if (data.parentId !== null) {
			if (id > 0 && data.parentId === id) {
				return fail(400, { message: '父级分组不能是自己' });
			}
			const parent = await repositories.menu.findById(data.parentId);
			if (!parent) return fail(400, { message: '父级分组不存在' });
			if (parent.parentId !== null) {
				return fail(400, { message: '仅支持二级菜单：父级必须是顶级分组' });
			}
			if (id > 0 && (await repositories.menu.countByParentId(id)) > 0) {
				return fail(400, { message: '存在下级的菜单项不能设定为下级菜单' });
			}
			if (!isSafeMenuHref(data.href)) {
				return fail(400, { message: '菜单项链接需为以 / 开头的站内路径' });
			}
			if (!data.icon) {
				data.icon = DEFAULT_ADMIN_ICON;
			} else if (!isAdminIconName(data.icon)) {
				return fail(400, { message: '图标不在可选范围内' });
			}
		} else {
			// 顶级节点仅作分组，清空菜单项专属字段
			data.href = '';
			data.icon = '';
			data.isCommon = false;
		}

		if (id > 0) {
			await repositories.menu.updateById(id, data);
		} else {
			await repositories.menu.create(data);
		}
		return { message: '已保存' };
	},
	delete: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		const children = await repositories.menu.countByParentId(id);
		if (children > 0) return fail(400, { message: '分组下仍有菜单项，请先删除下级' });
		await repositories.menu.deleteById(id);
		return { message: '已删除' };
	}
};
