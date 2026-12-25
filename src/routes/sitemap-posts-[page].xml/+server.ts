import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { repositories } from '#lib/server/repository/index.js';
import { resolveSiteOrigin } from '#lib/server/site.js';
import {
	SITEMAP_URL_LIMIT,
	buildUrlSet,
	createSitemapResponse,
	parseSitemapPage,
	sitemapPageCount,
	toAbsoluteUrl
} from '#lib/server/sitemap.js';

/** 诗词详情页站点地图分片：/sitemap-posts-{page}.xml */
export const GET: RequestHandler = async ({ params, url }) => {
	const page = parseSitemapPage(params.page);
	if (page === null) error(404, '站点地图不存在');

	const total = await repositories.post.count();
	if (page > sitemapPageCount(total)) error(404, '站点地图不存在');

	const rows = await repositories.post.listSitemapEntries(
		(page - 1) * SITEMAP_URL_LIMIT,
		SITEMAP_URL_LIMIT
	);
	const origin = resolveSiteOrigin(url.origin);

	const entries = rows.map((row) => ({
		loc: toAbsoluteUrl(origin, `/${row.dynastyId}/${row.id}`),
		lastmod: row.updatedAt ?? row.createdAt
	}));

	return createSitemapResponse(buildUrlSet(entries));
};
