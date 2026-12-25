import type { RequestHandler } from './$types';
import { resolveSiteOrigin } from '#lib/server/site.js';
import { SITEMAP_CACHE_CONTROL } from '#lib/server/sitemap.js';

/** 动态输出 robots.txt：禁用后台抓取，并声明站点地图索引地址 */
export const GET: RequestHandler = ({ url }) => {
	const origin = resolveSiteOrigin(url.origin);
	const body = [
		'# allow crawling everything by default',
		'User-agent: *',
		'Disallow: /adm',
		'',
		`Sitemap: ${origin}/sitemap.xml`,
		''
	].join('\n');

	return new Response(body, {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': SITEMAP_CACHE_CONTROL
		}
	});
};
