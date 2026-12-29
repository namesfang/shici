import type { RequestHandler } from './$types';
import { requireSuperAdmin } from '#lib/server/admin.js';
import { repositories } from '#lib/server/repository/index.js';

/**
 * 名句表单：按诗词 ID 返回标题与全部诗句（按 id 升序），
 * 供勾选起止诗句（start_id / end_id）使用。
 */
export const GET: RequestHandler = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname);
	const headers = { 'cache-control': 'no-store' };
	const postId = Number(url.searchParams.get('postId'));
	if (!Number.isInteger(postId) || postId < 1) {
		return Response.json({ message: '诗词 ID 无效' }, { status: 400, headers });
	}
	const [posts, contents] = await Promise.all([
		repositories.post.listTitleByIds([postId]),
		repositories.content.listByPostId(postId)
	]);
	const post = posts[0];
	if (!post) {
		return Response.json({ message: '诗词不存在' }, { status: 404, headers });
	}
	return Response.json(
		{
			post: { id: post.id, title: post.title },
			items: contents.map((item) => ({ id: item.id, content: item.content }))
		},
		{ headers }
	);
};
