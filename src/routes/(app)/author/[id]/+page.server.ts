import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { repositories } from '#lib/server/repository/index.js';

const PAGE_SIZE = 50;

async function getAuthorDetail(authorId: number, page: number) {
	const [author, total] = await Promise.all([
		repositories.author.findWithDynasty(authorId),
		repositories.post.countByAuthorId(authorId)
	]);

	if (!author) return null;

	const { items: posts } = await repositories.post.listPageByAuthor(authorId, {
		page,
		size: PAGE_SIZE
	});

	return {
		author,
		total,
		page,
		totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
		posts
	};
}

export const load: PageServerLoad = async ({ params, url }) => {
	const authorId = Number(params.id);
	if (!Number.isInteger(authorId) || authorId < 1) error(404, '诗人不存在');

	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const data = await getAuthorDetail(authorId, page);
	if (!data) error(404, '诗人不存在');

	return { ...data, title: data.author.fullname };
};
