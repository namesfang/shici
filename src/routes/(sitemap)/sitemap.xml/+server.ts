import type { RequestHandler } from './$types';
import { repositories } from '#lib/server/repository/index.js';
import { resolveSiteOrigin } from '#lib/server/site.js';
import {
	buildSitemapIndex,
	createSitemapResponse,
	sitemapPageCount,
	toAbsoluteUrl
} from '#lib/server/sitemap.js';

/**
 * 站点地图索引：静态页 / 诗人 / 诗词按 sitemap 协议上限（50,000 条）分片，
 * 避免单个 sitemap 文件过大或超过协议限制。
 */
export const GET: RequestHandler = async ({ url }) => {
	const origin = resolveSiteOrigin(url.origin);
	const [postCount, authorCount] = await Promise.all([
		repositories.post.count(),
		repositories.author.count()
	]);

	const entries = [{ loc: toAbsoluteUrl(origin, '/sitemap-pages.xml') }];
	for (let page = 1; page <= sitemapPageCount(authorCount); page++) {
		entries.push({ loc: toAbsoluteUrl(origin, `/sitemap-authors-${page}.xml`) });
	}
	for (let page = 1; page <= sitemapPageCount(postCount); page++) {
		entries.push({ loc: toAbsoluteUrl(origin, `/sitemap-posts-${page}.xml`) });
	}

	return createSitemapResponse(buildSitemapIndex(entries));
};
