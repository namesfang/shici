import { repositories } from './repository/index.js';

export type SearchType = 'title' | 'author' | 'content';

export const SEARCH_TYPES: readonly SearchType[] = ['title', 'author', 'content'];
export const SEARCH_PAGE_SIZE = 50;
export const SEARCH_MAX_KEYWORD_LENGTH = 80;

export interface SearchPost {
	id: number;
	dynastyId: number;
	title: string;
	authorName: string;
	matched: string;
}

export interface SearchResult {
	type: SearchType;
	keyword: string;
	total: number;
	page: number;
	totalPages: number;
	posts: SearchPost[];
}

export function isSearchType(value: string): value is SearchType {
	return (SEARCH_TYPES as readonly string[]).includes(value);
}

export function normalizeSearchKeyword(raw: string | null | undefined): string {
	return (raw ?? '').trim().slice(0, SEARCH_MAX_KEYWORD_LENGTH);
}

function clampSize(size: number): number {
	if (!Number.isFinite(size) || size < 1) return SEARCH_PAGE_SIZE;
	return Math.min(SEARCH_PAGE_SIZE, Math.floor(size));
}

/**
 * 按标题 / 作者 / 内容检索诗词并分页。
 * 供搜索页服务端渲染与 /api/search/[type] 实时搜索接口共用。
 */
export async function searchPosts(
	type: SearchType,
	keyword: string,
	page = 1,
	size = SEARCH_PAGE_SIZE
): Promise<SearchResult> {
	const currentPage = Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1);
	const pageSize = clampSize(size);

	if (!keyword) {
		return {
			type,
			keyword,
			total: 0,
			page: currentPage,
			totalPages: 1,
			posts: []
		};
	}

	const pattern = `%${keyword}%`;

	if (type === 'author') {
		const authors = await repositories.author.searchNames(pattern);
		if (!authors.length) {
			return { type, keyword, total: 0, page: currentPage, totalPages: 1, posts: [] };
		}
		const nameMap = new Map(authors.map((a) => [a.id, a.fullname]));
		const { total, items: rows } = await repositories.post.searchPageByAuthorIds(
			authors.map((a) => a.id),
			currentPage,
			pageSize
		);
		return {
			type,
			keyword,
			total,
			page: currentPage,
			totalPages: Math.max(1, Math.ceil(total / pageSize)),
			posts: rows.map((r) => ({
				id: r.id,
				dynastyId: r.dynastyId,
				title: r.title,
				authorName: nameMap.get(r.authorId) ?? '',
				matched: nameMap.get(r.authorId) ?? ''
			}))
		};
	}

	if (type === 'content') {
		// 先用 content 表定位命中诗词，再分页取主表（待 FTS5 索引启用后改走虚拟表）
		const hits = await repositories.content.searchByContent(pattern);
		const contentMap = new Map<number, string>();
		for (const hit of hits) {
			if (!contentMap.has(hit.postId)) contentMap.set(hit.postId, hit.content);
		}
		const ids = [...contentMap.keys()];
		if (!ids.length) {
			return { type, keyword, total: 0, page: currentPage, totalPages: 1, posts: [] };
		}
		const { total, items: rows } = await repositories.post.searchPageByIds(
			ids,
			currentPage,
			pageSize
		);
		const authorIds = [...new Set(rows.map((r) => r.authorId))];
		const authors = authorIds.length ? await repositories.author.listNameByIds(authorIds) : [];
		const authorMap = new Map(authors.map((a) => [a.id, a.fullname]));
		return {
			type,
			keyword,
			total,
			page: currentPage,
			totalPages: Math.max(1, Math.ceil(total / pageSize)),
			posts: rows.map((r) => ({
				id: r.id,
				dynastyId: r.dynastyId,
				title: r.title,
				authorName: authorMap.get(r.authorId) ?? '',
				matched: contentMap.get(r.id) ?? ''
			}))
		};
	}

	const { total, items: rows } = await repositories.post.searchPageByTitle(
		pattern,
		currentPage,
		pageSize
	);
	const authorIds = [...new Set(rows.map((r) => r.authorId))];
	const authors = authorIds.length ? await repositories.author.listNameByIds(authorIds) : [];
	const authorMap = new Map(authors.map((a) => [a.id, a.fullname]));

	return {
		type,
		keyword,
		total,
		page: currentPage,
		totalPages: Math.max(1, Math.ceil(total / pageSize)),
		posts: rows.map((r) => ({
			id: r.id,
			dynastyId: r.dynastyId,
			title: r.title,
			authorName: authorMap.get(r.authorId) ?? '',
			matched: r.title
		}))
	};
}
