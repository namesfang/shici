import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { keywordParam, paging, requireSuperAdmin } from '#lib/server/admin.js';
import { positiveId, int, parseForm, str } from '#lib/server/form.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const keyword = keywordParam(url, 60);
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const rawStatus = url.searchParams.get('status');
	const status = rawStatus === '0' || rawStatus === '1' ? rawStatus : '';

	const { total, items: pageRows } = await repositories.quote.listPage({
		keyword,
		status,
		page,
		size: 20
	});

	const postIds = [...new Set(pageRows.map((q) => q.postId))];
	const [posts, contents, switchRows] = await Promise.all([
		repositories.post.listTitleByIds(postIds),
		postIds.length ? repositories.content.listTextByPostIds(postIds) : Promise.resolve([]),
		repositories.dict.listEnabledByKey('switch_options')
	]);
	const postMap = new Map(posts.map((p) => [p.id, p.title]));
	const contentMap = new Map(contents.map((c) => [c.id, c.content]));

	return {
		keyword,
		status,
		switchOptions: switchRows
			.filter((row) => row.value !== '')
			.map((row) => ({ value: row.value, label: row.label })),
		...paging(page, total, 20),
		items: pageRows.map((q) => {
			const lines: string[] = [];
			for (let id = q.startId; id <= q.endId; id++) {
				const line = contentMap.get(id);
				if (line) lines.push(line);
			}
			return {
				...q,
				text: lines.join('') || '（诗句内容缺失）',
				postTitle: postMap.get(q.postId) ?? `#${q.postId}`
			};
		})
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
					postId: int(),
					startId: int(),
					endId: int(),
					remark: str.transform((v) => v || null),
					weight: int(),
					status: int(1)
				})
				.refine((v) => v.postId >= 1 && v.startId >= 1 && v.endId >= v.startId, {
					message: '请填写有效的诗词 ID 与起止诗句 ID'
				})
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id, ...data } = parsed.data;
		if (id > 0) {
			await repositories.quote.updateById(id, data);
		} else {
			await repositories.quote.create(data);
		}
		return { message: '已保存' };
	},
	delete: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		await repositories.quote.deleteById(id);
		return { message: '已删除' };
	}
};
