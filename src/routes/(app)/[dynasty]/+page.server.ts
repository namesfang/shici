import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { TITLE } from '$app/env/public';
import { repositories } from '#lib/server/repository/index.js';

const PAGE_SIZE = 50;

async function getDynastyPosts(
	dynasty: { id: number; name: string },
	page: number,
	keyword: string
) {
	const [{ total, items: rows }, authorCount] = await Promise.all([
		repositories.post.listPageByDynasty(dynasty.id, { keyword, page, size: PAGE_SIZE }),
		repositories.author.countByDynastyId(dynasty.id)
	]);

	const authorIds = [...new Set(rows.map((r) => r.authorId))];
	const authors = authorIds.length ? await repositories.author.listNameByIds(authorIds) : [];
	const authorMap = new Map(authors.map((a) => [a.id, a.fullname]));

	return {
		dynasty,
		authorCount,
		total,
		page,
		totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
		keyword,
		posts: rows.map((row) => ({ ...row, authorName: authorMap.get(row.authorId) ?? '' }))
	};
}

export const load: PageServerLoad = async ({ params, url, parent }) => {
	const dynastyId = Number(params.dynasty);
	if (!Number.isInteger(dynastyId) || dynastyId < 1) {
		error(404, '朝代不存在');
	}

	const layout = await parent();
	const dynasty = layout.dynasties.find((d) => d.id === dynastyId);
	if (!dynasty) error(404, '朝代不存在');

	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const keyword = (url.searchParams.get('keyword') ?? '').trim().slice(0, 80);

	const data = await getDynastyPosts(dynasty, page, keyword);

	return {
		...data,
		title: dynasty.name,
		description: keyword
			? `在${TITLE}${dynasty.name}诗词中搜索“${keyword}”，共找到 ${data.total} 首相关作品。`
			: `${TITLE}${dynasty.name}诗词：收录 ${data.total} 首作品、${data.authorCount} 位诗人，免费在线阅读。`
	};
};
