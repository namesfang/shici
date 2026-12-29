import type { RequestHandler } from './$types';
import { requireSuperAdmin } from '#lib/server/admin.js';
import { repositories } from '#lib/server/repository/index.js';

/**
 * 名句表单：按标题或诗人姓名关键词搜索诗词，返回 [{ id, title, author }]，
 * 供 AutoComplete 动态展示候选标题与诗人名称。
 */
export const GET: RequestHandler = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname);
	const headers = { 'cache-control': 'no-store' };
	const keyword = (url.searchParams.get('keyword') ?? '').trim().slice(0, 60);
	if (!keyword) return Response.json([], { headers });
	const rows = await repositories.post.searchTitlesWithAuthor(keyword, 100);
	return Response.json(rows, { headers });
};
