import type { RequestHandler } from './$types';
import { requireSuperAdmin } from '#lib/server/admin.js';
import { repositories } from '#lib/server/repository/index.js';

/**
 * 用户分组选项，供配置项「管理员分组」（admin_group_id）的 options 接口使用：
 * 返回 [{ value: id, label: name }]，按 id 升序。
 */
export const GET: RequestHandler = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname);
	const groups = await repositories.userGroup.listOrdered();
	return Response.json(
		groups.map((group) => ({ value: String(group.id), label: group.name })),
		{ headers: { 'cache-control': 'no-store' } }
	);
};
