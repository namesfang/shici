import type { RequestHandler } from './$types';
import { requireSuperAdmin } from '#lib/server/admin.js';
import { repositories } from '#lib/server/repository/index.js';

/**
 * 诗词管理表单：按诗人姓名或诗人 ID 搜索诗人，返回 [{ id, fullname, dynasty }]，
 * 供 AutoComplete 动态展示候选诗人与所属朝代。
 */
export const GET: RequestHandler = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname);
	const headers = { 'cache-control': 'no-store' };
	const keyword = (url.searchParams.get('keyword') ?? '').trim().slice(0, 60);
	if (!keyword) return Response.json([], { headers });

	const { items } = await repositories.author.listPage({ keyword, page: 1, size: 20 });
	const rows: { id: number; fullname: string; dynastyId: number }[] = items.map((a) => ({
		id: a.id,
		fullname: a.fullname,
		dynastyId: a.dynastyId
	}));
	if (/^\d+$/.test(keyword)) {
		const id = Number(keyword);
		if (id >= 1 && !rows.some((row) => row.id === id)) {
			const author = await repositories.author.findById(id);
			if (author) {
				rows.unshift({ id: author.id, fullname: author.fullname, dynastyId: author.dynastyId });
			}
		}
	}

	const dynasties = await repositories.dynasty.listOrdered();
	const dynastyMap = new Map(dynasties.map((d) => [d.id, d.name]));
	return Response.json(
		rows.slice(0, 20).map((row) => ({
			id: row.id,
			fullname: row.fullname,
			dynasty: dynastyMap.get(row.dynastyId) ?? ''
		})),
		{ headers }
	);
};
