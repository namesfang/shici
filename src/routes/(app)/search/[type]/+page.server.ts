import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { repositories } from '#lib/server/repository/index.js';

type SearchType = 'title' | 'author' | 'content';

const PAGE_SIZE = 50;
const types: SearchType[] = ['title', 'author', 'content'];

async function searchPosts(type: SearchType, keyword: string, page: number) {
	if (!keyword) {
		return {
			type,
			keyword,
			total: 0,
			page,
			totalPages: 1,
			posts: [] as {
				id: number;
				dynastyId: number;
				title: string;
				authorName: string;
				matched: string;
			}[]
		};
	}

	const pattern = `%${keyword.trim()}%`;

	if (type === 'author') {
		const authors = await repositories.author.searchNames(pattern);
		if (!authors.length) {
			return { type, keyword, total: 0, page, totalPages: 1, posts: [] };
		}
		const nameMap = new Map(authors.map((a) => [a.id, a.fullname]));
		const { total, items: rows } = await repositories.post.searchPageByAuthorIds(
			authors.map((a) => a.id),
			page,
			PAGE_SIZE
		);
		return {
			type,
			keyword,
			total,
			page,
			totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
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
			return { type, keyword, total: 0, page, totalPages: 1, posts: [] };
		}
		const { total, items: rows } = await repositories.post.searchPageByIds(ids, page, PAGE_SIZE);
		const authorIds = [...new Set(rows.map((r) => r.authorId))];
		const authors = authorIds.length ? await repositories.author.listNameByIds(authorIds) : [];
		const authorMap = new Map(authors.map((a) => [a.id, a.fullname]));
		return {
			type,
			keyword,
			total,
			page,
			totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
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
		page,
		PAGE_SIZE
	);
	const authorIds = [...new Set(rows.map((r) => r.authorId))];
	const authors = authorIds.length ? await repositories.author.listNameByIds(authorIds) : [];
	const authorMap = new Map(authors.map((a) => [a.id, a.fullname]));

	return {
		type,
		keyword,
		total,
		page,
		totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
		posts: rows.map((r) => ({
			id: r.id,
			dynastyId: r.dynastyId,
			title: r.title,
			authorName: authorMap.get(r.authorId) ?? '',
			matched: r.title
		}))
	};
}

export const load: PageServerLoad = async ({ params, url }) => {
	if (!types.includes(params.type as SearchType)) error(404, '搜索类型不存在');
	const type = params.type as SearchType;
	const keyword = (url.searchParams.get('keyword') ?? '').trim().slice(0, 80);
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

	return {
		...(await searchPosts(type, keyword, page)),
		title: keyword ? `“${keyword}”搜索` : '搜索'
	};
};
