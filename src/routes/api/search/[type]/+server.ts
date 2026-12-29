import type { RequestHandler } from './$types';
import {
	SEARCH_PAGE_SIZE,
	isSearchType,
	normalizeSearchKeyword,
	searchPosts
} from '#lib/server/search.js';

/**
 * 动态搜索接口：GET /api/search/[type]?keyword=&page=&limit=
 * 返回与搜索页一致的结果结构 { type, keyword, total, page, totalPages, posts }。
 * limit 仅用于输入联想等小批量场景，最大不超过一页的条数。
 */
export const GET: RequestHandler = async ({ params, url }) => {
	const headers = { 'cache-control': 'no-store' };
	if (!isSearchType(params.type)) {
		return Response.json({ message: '搜索类型不存在' }, { status: 404, headers });
	}

	const keyword = normalizeSearchKeyword(url.searchParams.get('keyword'));
	const page = Math.max(1, Math.trunc(Number(url.searchParams.get('page'))) || 1);
	const rawLimit = Number(url.searchParams.get('limit'));
	const limit =
		Number.isFinite(rawLimit) && rawLimit > 0
			? Math.min(SEARCH_PAGE_SIZE, Math.trunc(rawLimit))
			: SEARCH_PAGE_SIZE;

	const result = await searchPosts(params.type, keyword, page, limit);
	return Response.json(result, { headers });
};
