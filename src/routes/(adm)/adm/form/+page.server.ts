import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { keywordParam, paging, requireSuperAdmin } from '#lib/server/admin.js';
import { positiveId, int, parseForm, requiredStr } from '#lib/server/form.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const keyword = keywordParam(url);
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const items = keyword
		? await repositories.form.searchByName(keyword)
		: await repositories.form.listOrdered();
	const counts = await repositories.post.countGroupedByForm();
	const map = new Map(counts.map((r) => [r.formId, r.count]));

	return {
		keyword,
		...paging(page, items.length, 100),
		items: items.map((f) => ({ ...f, postCount: map.get(f.id) ?? 0 }))
	};
};

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(
			request,
			z.object({ id: int(), name: requiredStr('请输入诗体名称'), visited: int() })
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, name, visited } = parsed.data;

		if (id > 0) {
			await repositories.form.updateById(id, { name, visited });
		} else {
			await repositories.form.create({ name, visited });
		}
		return { message: '已保存' };
	},
	delete: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		const posts = await repositories.post.countByFormId(id);
		if (posts > 0) return fail(400, { message: `该诗体下仍有 ${posts} 首诗词，不能删除` });
		await repositories.form.deleteById(id);
		return { message: '已删除' };
	}
};
