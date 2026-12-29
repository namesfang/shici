import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import {
	SEARCH_PAGE_SIZE,
	isSearchType,
	normalizeSearchKeyword,
	searchPosts
} from '#lib/server/search.js';

export const load: PageServerLoad = async ({ params, url }) => {
	if (!isSearchType(params.type)) error(404, '搜索类型不存在');
	const keyword = normalizeSearchKeyword(url.searchParams.get('keyword'));
	const page = Math.max(1, Math.trunc(Number(url.searchParams.get('page'))) || 1);

	return {
		...(await searchPosts(params.type, keyword, page, SEARCH_PAGE_SIZE)),
		title: keyword ? `“${keyword}”搜索` : '搜索'
	};
};
