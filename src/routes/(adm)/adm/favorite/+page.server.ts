import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { paging, requireLogin } from '#lib/server/admin.js';
import { int, parseForm } from '#lib/server/form.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	const user = await requireLogin(cookies, url.pathname + url.search);
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const { total, items: rows } = await repositories.userFavorite.listPageByUserId(user.id, {
		page,
		size: 20
	});
	const postIds = rows.map((r) => r.postId);
	const posts = postIds.length ? await repositories.post.listBasicByIds(postIds) : [];
	const postMap = new Map(posts.map((p) => [p.id, p]));
	const authorIds = [...new Set(posts.map((p) => p.authorId))];
	const authorRows = authorIds.length ? await repositories.author.listNameByIds(authorIds) : [];
	const authorMap = new Map(authorRows.map((a) => [a.id, a.fullname]));

	return {
		...paging(page, total, 20),
		items: rows.map((f) => {
			const post = postMap.get(f.postId);
			return {
				...f,
				title: post?.title ?? `#${f.postId}`,
				authorName: post ? (authorMap.get(post.authorId) ?? '') : '',
				dynastyId: post?.dynastyId ?? 0
			};
		})
	};
};

export const actions: Actions = {
	add: async ({ request, cookies, url }) => {
		const user = await requireLogin(cookies, url.pathname);
		const parsed = await parseForm(
			request,
			z.object({ postId: int().refine((n) => n >= 1, '请输入诗词 ID') })
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { postId } = parsed.data;
		const post = await repositories.post.findById(postId);
		if (!post) return fail(404, { message: '诗词不存在' });
		const exists = await repositories.userFavorite.findByUserAndPost(user.id, postId);
		if (exists) return fail(400, { message: '该诗词已在收藏夹中' });
		await repositories.userFavorite.create({ userId: user.id, postId });
		return { message: '已加入收藏' };
	},
	remove: async ({ request, cookies, url }) => {
		const user = await requireLogin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: int() }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		await repositories.userFavorite.deleteOwnedById(id, user.id);
		return { message: '已取消收藏' };
	}
};
