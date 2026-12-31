import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getSessionUser } from '#lib/server/auth.js';
import { COLLECTION_TYPE_AUTHOR, repositories } from '#lib/server/repository/index.js';

const PAGE_SIZE = 50;

async function getAuthorDetail(authorId: number, page: number) {
	const [author, total, favCount] = await Promise.all([
		repositories.author.findWithDynasty(authorId),
		repositories.post.countByAuthorId(authorId),
		repositories.userCollection.countByAuthorId(authorId)
	]);

	if (!author) return null;

	const { items: posts } = await repositories.post.listPageByAuthor(authorId, {
		page,
		size: PAGE_SIZE
	});

	return {
		author,
		total,
		favCount,
		page,
		totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
		posts
	};
}

export const load: PageServerLoad = async ({ params, url, cookies }) => {
	const authorId = Number(params.id);
	if (!Number.isInteger(authorId) || authorId < 1) error(404, '诗人不存在');

	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const [data, user] = await Promise.all([
		getAuthorDetail(authorId, page),
		getSessionUser(cookies)
	]);
	if (!data) error(404, '诗人不存在');

	const favorited = user
		? (await repositories.userCollection.findByUserAndAuthor(user.id, authorId)) !== null
		: false;

	return {
		...data,
		favorited,
		title: data.author.fullname,
		description: `${data.author.fullname}：${data.author.profiles || '诗人小传'}`
	};
};

export const actions: Actions = {
	favorite: async ({ cookies, params }) => {
		const user = await getSessionUser(cookies);
		if (!user) return fail(401, { success: false, message: '请先登录后再收藏' });

		const authorId = Number(params.id);
		if (!Number.isInteger(authorId) || authorId < 1) {
			return fail(404, { success: false, message: '诗人不存在' });
		}

		const author = await repositories.author.findById(authorId);
		if (!author) return fail(404, { success: false, message: '诗人不存在' });

		const existing = await repositories.userCollection.findByUserAndAuthor(user.id, authorId);
		let favorited: boolean;
		if (existing) {
			await repositories.userCollection.deleteOwnedById(existing.id, user.id);
			favorited = false;
		} else {
			await repositories.userCollection.create({
				userId: user.id,
				linkId: authorId,
				type: COLLECTION_TYPE_AUTHOR
			});
			favorited = true;
		}
		const favCount = await repositories.userCollection.countByAuthorId(authorId);
		return {
			success: true,
			favorited,
			favCount,
			message: favorited ? '已收藏' : '已取消收藏'
		};
	}
};
