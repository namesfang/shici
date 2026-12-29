import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { keywordParam, requireSuperAdmin } from '#lib/server/admin.js';
import { buildDictTree } from '#lib/server/dict-tree.js';
import {
	bool,
	positiveId,
	int,
	nullableInt,
	parseForm,
	requiredStr,
	str
} from '#lib/server/form.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const keyword = keywordParam(url);
	const rows = await repositories.dict.listOrdered();
	return {
		keyword,
		items: buildDictTree(rows, keyword)
	};
};

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(
			request,
			z.object({
				id: int(),
				key: requiredStr('请填写 key 与名称'),
				label: requiredStr('请填写 key 与名称'),
				value: str,
				value2: str,
				orderNumber: int(99),
				disabled: bool,
				isClassified: bool,
				parentId: nullableInt
			})
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, ...data } = parsed.data;

		if (data.parentId !== null) {
			if (id > 0 && data.parentId === id) {
				return fail(400, { message: '父级不能是自己' });
			}
			const rows = await repositories.dict.listOrdered();
			const parentById = new Map(rows.map((row) => [row.id, row.parentId]));
			if (!parentById.has(data.parentId)) {
				return fail(400, { message: '父级分组不存在' });
			}
			// 父级不能是自己的下级，避免形成环
			if (id > 0) {
				let cursor: number | null | undefined = data.parentId;
				const seen = new Set<number>();
				while (cursor !== null && cursor !== undefined && !seen.has(cursor)) {
					if (cursor === id) {
						return fail(400, { message: '父级不能是自己的下级' });
					}
					seen.add(cursor);
					cursor = parentById.get(cursor);
				}
			}
		}

		if (id > 0) {
			await repositories.dict.updateById(id, data);
		} else {
			await repositories.dict.create(data);
		}
		return { message: '已保存' };
	},
	delete: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		const children = await repositories.dict.countByParentId(id);
		if (children > 0) return fail(400, { message: '存在子项，请先删除子项' });
		await repositories.dict.deleteById(id);
		return { message: '已删除' };
	}
};
