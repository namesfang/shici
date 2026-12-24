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

	const [dynasties, postCounts, authorCounts] = await Promise.all([
		keyword ? repositories.dynasty.searchByName(keyword) : repositories.dynasty.listOrdered(),
		repositories.post.countGroupedByDynasty(),
		repositories.author.countGroupedByDynasty()
	]);

	const postMap = new Map(postCounts.map((r) => [r.dynastyId, r.count]));
	const authorMap = new Map(authorCounts.map((r) => [r.dynastyId, r.count]));

	return {
		keyword,
		...paging(page, dynasties.length, 100),
		items: dynasties.map((d) => ({
			...d,
			postCount: postMap.get(d.id) ?? 0,
			authorCount: authorMap.get(d.id) ?? 0
		}))
	};
};

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(
			request,
			z.object({ id: int(), name: requiredStr('请输入朝代名称') })
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, name } = parsed.data;

		if (id > 0) {
			await repositories.dynasty.updateById(id, { name });
		} else {
			await repositories.dynasty.create({ name });
		}
		return { message: '已保存' };
	},
	delete: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;

		const [posts, authors] = await Promise.all([
			repositories.post.countByDynastyId(id),
			repositories.author.countByDynastyId(id)
		]);
		if (posts > 0 || authors > 0) {
			return fail(400, {
				message: `该朝代下仍有 ${posts} 首诗词、${authors} 位诗人，不能删除`
			});
		}
		await repositories.dynasty.deleteById(id);
		return { message: '已删除' };
	}
};
