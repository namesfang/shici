import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { keywordParam, paging, requireSuperAdmin } from '#lib/server/admin.js';
import { positiveId, int, parseForm, requiredStr } from '#lib/server/form.js';
import { repositories, transaction } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const keyword = keywordParam(url, 60);
	const postId = Number(url.searchParams.get('postId')) || 0;
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

	const [{ total, items }, contentTotal, filterPost] = await Promise.all([
		repositories.content.listPage({ keyword, postId, page, size: 20 }),
		repositories.content.count(),
		postId > 0 ? repositories.post.findById(postId) : Promise.resolve(null)
	]);

	const postIds = [...new Set(items.map((r) => r.postId))];
	const posts = postIds.length ? await repositories.post.listTitleByIds(postIds) : [];
	const postMap = new Map(posts.map((p) => [p.id, p.title]));

	return {
		keyword,
		postId,
		contentTotal,
		filterPostTitle: filterPost?.title ?? '',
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
				postId: int().refine((n) => n >= 1, '请选择诗词'),
				content: requiredStr('请填写诗句内容')
			})
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, postId, content } = parsed.data;

		if (id > 0) {
			const line = content.trim();
			if (/[\r\n]/.test(line)) {
				return fail(400, { message: '编辑时仅支持修改单条诗句' });
			}
			await repositories.content.updateById(id, { postId, content: line });
			return { message: '已保存' };
		}

		const lines = content
			.split(/\r?\n/)
			.map((line) => line.trim())
			.filter((line) => line.length > 0);
		if (lines.length === 0) return fail(400, { message: '请至少填写一行诗句' });
		if (lines.length > 500) return fail(400, { message: '一次最多添加 500 条诗句' });
		const post = await repositories.post.findById(postId);
		if (!post) return fail(400, { message: '所选诗词不存在' });

		await transaction(async (repos) => {
			await repos.content.createMany(postId, lines);
		});
		return { message: `已添加 ${lines.length} 条诗句` };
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
