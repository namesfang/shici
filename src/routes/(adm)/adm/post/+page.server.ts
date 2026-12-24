import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { keywordParam, paging, requireSuperAdmin } from '#lib/server/admin.js';
import { positiveId, int, parseForm, requiredStr, str } from '#lib/server/form.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const keyword = keywordParam(url);
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const dynastyId = Number(url.searchParams.get('dynasty')) || 0;
	const formId = Number(url.searchParams.get('form')) || 0;

	const [{ total, items: rows }, dynasties, forms, contentCounts] = await Promise.all([
		repositories.post.listPageAdmin({ keyword, dynastyId, formId, page, size: 20 }),
		repositories.dynasty.listOrdered(),
		repositories.form.listOrdered(),
		repositories.content.countGroupedByPostId()
	]);

	const authorIds = [...new Set(rows.map((r) => r.authorId))];
	const authors = authorIds.length ? await repositories.author.listNameByIds(authorIds) : [];
	const contentMap = new Map(contentCounts.map((c) => [c.postId, c.count]));

	const authorMap = new Map(authors.map((a) => [a.id, a.fullname]));
	const dynastyMap = new Map(dynasties.map((d) => [d.id, d.name]));
	const formMap = new Map(forms.map((f) => [f.id, f.name]));

	return {
		keyword,
		dynastyId,
		formId,
		dynasties,
		forms,
		...paging(page, total, 20),
		items: rows.map((p) => ({
			...p,
			authorName: authorMap.get(p.authorId) ?? `#${p.authorId}`,
			dynastyName: dynastyMap.get(p.dynastyId) ?? `#${p.dynastyId}`,
			formName: formMap.get(p.formId) ?? `#${p.formId}`,
			contentCount: contentMap.get(p.id) ?? 0
		}))
	};
};

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(
			request,
			z
				.object({
					id: int(),
					dynastyId: int(),
					authorId: int(),
					formId: int(),
					title: requiredStr('请填写标题并选择有效的朝代、诗人与诗体'),
					tags: str,
					visited: int()
				})
				.refine((v) => v.authorId >= 1 && v.dynastyId >= 1 && v.formId >= 1, {
					message: '请填写标题并选择有效的朝代、诗人与诗体'
				})
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, ...data } = parsed.data;
		if (id > 0) {
			await repositories.post.updateById(id, data);
		} else {
			await repositories.post.create(data);
		}
		return { message: '已保存' };
	},
	delete: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		const contents = await repositories.content.countByPostId(id);
		if (contents > 0) {
			return fail(400, {
				message: `该诗词有 ${contents} 行诗句，请先在「内容管理」删除诗句`
			});
		}
		await repositories.post.deleteWithRelations(id);
		return { message: '已删除' };
	}
};
