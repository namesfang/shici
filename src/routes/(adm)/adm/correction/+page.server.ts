import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { keywordParam, paging, requireSuperAdmin } from '#lib/server/admin.js';
import { bool, positiveId, parseForm } from '#lib/server/form.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const keyword = keywordParam(url, 60);
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const status = (url.searchParams.get('status') ?? '') as '0' | '1' | '';

	const [{ total, items }, pending] = await Promise.all([
		repositories.correction.listPage({ status, keyword, page, size: 20 }),
		repositories.correction.countPending()
	]);

	const [users, posts] = await Promise.all([
		repositories.user.listNameByIds([
			...new Set(items.map((r) => r.userId).filter((x): x is number => x !== null))
		]),
		repositories.post.listTitleByIds([...new Set(items.map((r) => r.postId))])
	]);
	const userMap = new Map(users.map((u) => [u.id, u.name]));
	const postMap = new Map(posts.map((p) => [p.id, p.title]));

	return {
		keyword,
		status,
		pendingCount: pending,
		...paging(page, total, 20),
		items: items.map((c) => ({
			...c,
			userName: c.userId ? (userMap.get(c.userId) ?? `#${c.userId}`) : '匿名',
			postTitle: postMap.get(c.postId) ?? `#${c.postId}`
		}))
	};
};

export const actions: Actions = {
	process: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId, processed: bool }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, processed } = parsed.data;
		await repositories.correction.markProcessed(id, processed);
		return { message: processed ? '已标记为处理完成' : '已重新打开' };
	},
	delete: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		await repositories.correction.deleteById(id);
		return { message: '已删除' };
	}
};
