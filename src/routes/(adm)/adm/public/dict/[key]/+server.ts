import type { RequestHandler } from './$types';
import { repositories } from '#lib/server/repository/index.js';

/**
 * 公开字典选项：按 key 返回启用且非涉密的字典叶子项 [{ value, label }]，
 * 按 orderNumber、id 升序；value 为空的分组节点不作为可选项返回，
 * 供 Dict 组件等前端下拉选择使用。
 */
export const GET: RequestHandler = async ({ params }) => {
	const key = params.key.trim();
	const headers = { 'cache-control': 'no-store' };
	if (!key) return Response.json([], { headers });
	const rows = await repositories.dict.listEnabledByKey(key);
	return Response.json(
		rows.filter((row) => row.value !== '').map((row) => ({ value: row.value, label: row.label })),
		{ headers }
	);
};
