import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { keywordParam, paging, requireSuperAdmin } from '#lib/server/admin.js';
import { int, parseForm, positiveId, requiredStr, str } from '#lib/server/form.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const keyword = keywordParam(url);
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const dynastyId = Number(url.searchParams.get('dynasty')) || 0;

	const [{ total, items }, dynasties, postCounts] = await Promise.all([
		repositories.author.listPage({ keyword, dynastyId, page, size: 20 }),
		repositories.dynasty.listOrdered(),
		repositories.post.countGroupedByAuthor()
	]);
	const dynastyMap = new Map(dynasties.map((d) => [d.id, d.name]));
	const postMap = new Map(postCounts.map((c) => [c.authorId, c.count]));

	return {
		keyword,
		dynastyId,
		dynasties,
		...paging(page, total, 20),
		items: items.map((a) => ({
			...a,
			dynastyName: dynastyMap.get(a.dynastyId) ?? `#${a.dynastyId}`,
			postCount: postMap.get(a.id) ?? 0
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
				dynastyId: int(),
				fullname: requiredStr('请输入诗人姓名'),
				courtesy: str,
				pseudonym: str,
				birth: str,
				death: str,
				visitCount: int(),
				profiles: str
			})
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, ...data } = parsed.data;

		if (id > 0) {
			await repositories.author.updateById(id, data);
		} else {
			await repositories.author.create(data);
		}
		return { message: '已保存' };
	},
	delete: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		const posts = await repositories.post.countByAuthorId(id);
		if (posts > 0) return fail(400, { message: `该诗人名下仍有 ${posts} 首诗词，不能删除` });
		await repositories.author.deleteById(id);
		return { message: '已删除' };
	}
};
