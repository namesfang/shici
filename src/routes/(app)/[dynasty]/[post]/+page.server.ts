import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { repositories } from '#lib/server/repository/index.js';

async function getPostDetail(dynastyId: number, postId: number) {
	const [detail, contents, favCount] = await Promise.all([
		repositories.post.findDetail(dynastyId, postId),
		repositories.content.listByPostId(postId),
		repositories.userFavorite.countByPostId(postId)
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

export const load: PageServerLoad = async ({ params }) => {
	const dynastyId = Number(params.dynasty);
	const postId = Number(params.post);
	if (!Number.isInteger(dynastyId) || !Number.isInteger(postId) || postId < 1) {
		error(404, '诗词不存在');
	}

	const detail = await getPostDetail(dynastyId, postId);
	if (!detail) error(404, '诗词不存在');

	return { ...detail, title: detail.detail.title };
};
