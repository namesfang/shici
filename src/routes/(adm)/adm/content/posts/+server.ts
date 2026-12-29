import type { RequestHandler } from './$types';
import { requireSuperAdmin } from '#lib/server/admin.js';
import { repositories } from '#lib/server/repository/index.js';

/**
 * 内容管理表单：按标题、诗人姓名或诗词 ID 搜索诗词，返回 [{ id, title, author }]，
 * 供 AutoComplete 动态展示候选诗词与诗人名称。
 */
export const GET: RequestHandler = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname);
	const headers = { 'cache-control': 'no-store' };
	const keyword = (url.searchParams.get('keyword') ?? '').trim().slice(0, 60);
	if (!keyword) return Response.json([], { headers });

	const rows = [...(await repositories.post.searchTitlesWithAuthor(keyword))];
	if (/^\d+$/.test(keyword)) {
		const id = Number(keyword);
		if (id >= 1 && !rows.some((row) => row.id === id)) {
			const post = await repositories.post.findById(id);
			if (post) rows.unshift({ id: post.id, title: post.title, author: '' });
		}
	}
	return Response.json(rows.slice(0), { headers });
};
