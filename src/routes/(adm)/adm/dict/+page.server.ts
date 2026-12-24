import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { keywordParam, requireSuperAdmin } from '#lib/server/admin.js';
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
	const items = await repositories.dict.listOrdered(keyword);
	const labelMap = new Map(items.map((d) => [d.id, d.label]));
	return {
		keyword,
		items: items.map((d) => ({
			...d,
			parentLabel: d.parentId ? (labelMap.get(d.parentId) ?? `#${d.parentId}`) : '（顶级）'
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
