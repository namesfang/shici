import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { TITLE } from '$app/env/public';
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

	const data = await searchPosts(params.type, keyword, page, SEARCH_PAGE_SIZE);
	const typeLabel = { title: '标题', author: '作者', content: '诗句内容' }[params.type];

	return {
		...data,
		title: keyword ? `“${keyword}”搜索` : '搜索',
		description: keyword
			? `在${TITLE}中按${typeLabel}搜索“${keyword}”，共找到 ${data.total} 首相关诗词。`
			: `按标题、作者或诗句内容检索${TITLE}收录的诗词。`
	};
};
