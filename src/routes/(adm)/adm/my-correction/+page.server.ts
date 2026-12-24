import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { paging, requireLogin } from '#lib/server/admin.js';
import { int, parseForm, requiredStr } from '#lib/server/form.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	const user = await requireLogin(cookies, url.pathname + url.search);
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const { total, items: rows } = await repositories.correction.listPage({
		userId: user.id,
		page,
		size: 20
	});
	const posts = await repositories.post.listTitleByIds([...new Set(rows.map((r) => r.postId))]);
	const postMap = new Map(posts.map((p) => [p.id, p.title]));

	return {
		...paging(page, total, 20),
		items: rows.map((c) => ({ ...c, postTitle: postMap.get(c.postId) ?? `#${c.postId}` }))
	};
};

export const actions: Actions = {
	create: async ({ request, cookies, url }) => {
		const user = await requireLogin(cookies, url.pathname);
		const parsed = await parseForm(
			request,
			z.object({
				postId: int().refine((n) => n >= 1, '请填写诗词 ID 与纠错内容'),
				type: int(2),
				content: requiredStr('请填写诗词 ID 与纠错内容')
			})
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { postId, type, content } = parsed.data;
		const post = await repositories.post.findById(postId);
		if (!post) return fail(404, { message: '诗词不存在' });
		await repositories.correction.create({
			postId,
			type,
			content,
			userId: user.id,
			processed: false
		});
		return { message: '纠错已提交，等待管理员处理' };
	},
	delete: async ({ request, cookies, url }) => {
		const user = await requireLogin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: int() }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		const item = await repositories.correction.findOwnedById(id, user.id);
		if (!item) return fail(404, { message: '记录不存在' });
		if (item.processed) return fail(400, { message: '已处理的纠错不可撤回' });
		await repositories.correction.deleteById(id);
		return { message: '已撤回' };
	}
};
