import type { PageServerLoad } from './$types';
import { TITLE } from '$app/env/public';
import { repositories } from '#lib/server/repository/index.js';

const AUTHOR_PAGE_SIZE = 30;

async function getAuthors(dynastyId: number | null, keyword: string, page: number) {
	const { total, items: authors } = await repositories.author.listPage({
		dynastyId: dynastyId ?? 0,
		keyword,
		page,
		size: AUTHOR_PAGE_SIZE
	});

	return {
		total,
		page,
		totalPages: Math.max(1, Math.ceil(total / AUTHOR_PAGE_SIZE)),
		keyword,
		dynastyId,
		authors
	};
}

export const load: PageServerLoad = async ({ url, parent }) => {
	const layout = await parent();
	const rawDynasty = url.searchParams.get('dynasty');
	const dynastyId = rawDynasty ? Number(rawDynasty) : null;
	const validDynasty =
		dynastyId && layout.dynasties.some((d) => d.id === dynastyId) ? dynastyId : null;
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const keyword = (url.searchParams.get('keyword') ?? '').trim().slice(0, 80);

	const data = await getAuthors(validDynasty, keyword, page);
	const dynastyName = layout.dynasties.find((d) => d.id === validDynasty)?.name ?? '';

	return {
		...data,
		dynasties: layout.dynasties,
		title: '诗人名录',
		description: keyword
			? `在${TITLE}诗人名录中搜索“${keyword}”，共找到 ${data.total} 位相关诗人。`
			: `${TITLE}${dynastyName}诗人名录：收录 ${data.total} 位诗人，附小传与代表作品，可按朝代筛选。`
	};
};
