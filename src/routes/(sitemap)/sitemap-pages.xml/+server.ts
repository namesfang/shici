import type { RequestHandler } from './$types';
import { donationEnabled } from '#lib/server/donation.js';
import { repositories } from '#lib/server/repository/index.js';
import { resolveSiteOrigin } from '#lib/server/site.js';
import { buildUrlSet, createSitemapResponse, toAbsoluteUrl } from '#lib/server/sitemap.js';

/** 站点固定公开入口（不含登录、注册、初始化与后台管理页面） */
const STATIC_PATHS = [
	'/',
	'/author',
	'/contact',
	'/search/title',
	'/search/author',
	'/search/content',
	'/donate'
];

/** 静态页面与朝代列表页的站点地图 */
export const GET: RequestHandler = async ({ url }) => {
	const origin = resolveSiteOrigin(url.origin);
	const [dynasties, canDonate] = await Promise.all([
		repositories.dynasty.listOrdered(),
		donationEnabled()
	]);

	const entries = [
		...STATIC_PATHS.filter((path) => path !== '/donate' || canDonate).map((path) => ({
			loc: toAbsoluteUrl(origin, path)
		})),
		...dynasties.map((dynasty) => ({ loc: toAbsoluteUrl(origin, `/${dynasty.id}`) }))
	];

	return createSitemapResponse(buildUrlSet(entries));
};
