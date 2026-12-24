import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { keywordParam, paging, requireSuperAdmin } from '#lib/server/admin.js';
import { positiveId, int, parseForm, requiredStr } from '#lib/server/form.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const keyword = keywordParam(url, 60);
	const postId = Number(url.searchParams.get('postId')) || 0;
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

	const [{ total, items }, contentTotal] = await Promise.all([
		repositories.content.listPage({ keyword, postId, page, size: 20 }),
		repositories.content.count()
	]);

	const postIds = [...new Set(items.map((r) => r.postId))];
	const posts = postIds.length ? await repositories.post.listTitleByIds(postIds) : [];
	const postMap = new Map(posts.map((p) => [p.id, p.title]));

	return {
		keyword,
		postId,
		contentTotal,
		...paging(page, total, 20),
		items: items.map((c) => ({ ...c, postTitle: postMap.get(c.postId) ?? `#${c.postId}` }))
	};
};

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(
			request,
			z.object({
				id: int(),
				postId: int().refine((n) => n >= 1, '请填写诗词 ID 与诗句内容'),
				content: requiredStr('请填写诗词 ID 与诗句内容')
			})
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, postId, content } = parsed.data;

		if (id > 0) {
			await repositories.content.updateById(id, { postId, content });
		} else {
			await repositories.content.create({ postId, content });
		}
		return { message: '已保存' };
	},
	delete: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		if (await repositories.quote.isReferencedByContent(id)) {
			return fail(400, { message: '该句被名句引用，请先调整名句范围' });
		}
		await repositories.content.deleteById(id);
		return { message: '已删除' };
	}
};
