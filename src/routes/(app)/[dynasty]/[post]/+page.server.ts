import { error, fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { getSessionUser } from '#lib/server/auth.js';
import { int, parseForm, requiredStr } from '#lib/server/form.js';
import { COLLECTION_TYPE_POST, repositories } from '#lib/server/repository/index.js';

async function getPostDetail(dynastyId: number, postId: number) {
	const [detail, contents, favCount] = await Promise.all([
		repositories.post.findDetail(dynastyId, postId),
		repositories.content.listByPostId(postId),
		repositories.userCollection.countByPostId(postId)
	]);

	if (!detail) return null;

	// 按两句一联组织诗句，兼容 content 表一行一句或一行一联的数据
	const lines: string[] = [];
	for (const row of contents) {
		for (const part of row.content.split(/[\r\n]+/)) {
			const trimmed = part.trim();
			if (trimmed) lines.push(trimmed);
		}
	}
	const couplets: string[][] = [];
	for (let i = 0; i < lines.length; i += 2) {
		couplets.push(lines.slice(i, i + 2));
	}

	const [prev, next, authorPosts] = await Promise.all([
		repositories.post.findPrevInDynasty(dynastyId, postId),
		repositories.post.findNextInDynasty(dynastyId, postId),
		repositories.post.listOtherByAuthor(detail.authorId, postId)
	]);

	return { detail, couplets, favCount, prev, next, authorPosts };
}

export const load: PageServerLoad = async ({ params, cookies }) => {
	const dynastyId = Number(params.dynasty);
	const postId = Number(params.post);
	if (!Number.isInteger(dynastyId) || !Number.isInteger(postId) || postId < 1) {
		error(404, '诗词不存在');
	}

	const [detail, user] = await Promise.all([
		getPostDetail(dynastyId, postId),
		getSessionUser(cookies)
	]);
	if (!detail) error(404, '诗词不存在');

	const favorited = user
		? (await repositories.userCollection.findByUserAndPost(user.id, postId)) !== null
		: false;

	return {
		...detail,
		favorited,
		title: detail.detail.title,
		description: `${detail.detail.title}，${detail.detail.dynasty?.name ?? ''}·${detail.detail.author?.fullname ?? ''}：${detail.couplets.flat().join('')}`
	};
};

export const actions: Actions = {
	favorite: async ({ cookies, params }) => {
		const user = await getSessionUser(cookies);
		if (!user) return fail(401, { success: false, message: '请先登录后再收藏' });

		const postId = Number(params.post);
		if (!Number.isInteger(postId) || postId < 1) {
			return fail(404, { success: false, message: '诗词不存在' });
		}

		const post = await repositories.post.findById(postId);
		if (!post) return fail(404, { success: false, message: '诗词不存在' });

		const existing = await repositories.userCollection.findByUserAndPost(user.id, postId);
		let favorited: boolean;
		if (existing) {
			await repositories.userCollection.deleteOwnedById(existing.id, user.id);
			favorited = false;
		} else {
			await repositories.userCollection.create({
				userId: user.id,
				linkId: postId,
				type: COLLECTION_TYPE_POST
			});
			favorited = true;
		}
		const favCount = await repositories.userCollection.countByPostId(postId);
		return {
			success: true,
			favorited,
			favCount,
			message: favorited ? '已收藏' : '已取消收藏'
		};
	},
	correction: async ({ request, cookies, params }) => {
		const user = await getSessionUser(cookies);
		if (!user) return fail(401, { success: false, message: '请先登录后再提交纠错' });

		const postId = Number(params.post);
		if (!Number.isInteger(postId) || postId < 1) {
			return fail(404, { success: false, message: '诗词不存在' });
		}

		const parsed = await parseForm(
			request,
			z.object({
				type: int(2),
				content: requiredStr('请填写问题描述')
			})
		);
		if (!parsed.ok) return fail(400, { success: false, message: parsed.message });
		const { type, content } = parsed.data;
		if (type !== 1 && type !== 2) {
			return fail(400, { success: false, message: '纠错类型无效' });
		}
		if (content.length > 2000) {
			return fail(400, { success: false, message: '问题描述不能超过 2000 字' });
		}

		const post = await repositories.post.findById(postId);
		if (!post) return fail(404, { success: false, message: '诗词不存在' });

		await repositories.correction.create({
			postId,
			type,
			content,
			userId: user.id,
			processed: false
		});
		return { success: true, message: '纠错已提交，等待管理员处理' };
	}
};
