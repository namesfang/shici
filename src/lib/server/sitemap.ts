/** sitemap 协议命名空间 */
export const SITEMAP_NAMESPACE = 'http://www.sitemaps.org/schemas/sitemap/0.9';

/** 单个站点地图最多包含的 URL 数（sitemap 协议上限为 50,000） */
export const SITEMAP_URL_LIMIT = 50_000;

/** 站点地图响应缓存时间：内容更新频率低，允许浏览器与 CDN 缓存 1 小时 */
export const SITEMAP_CACHE_CONTROL = 'public, max-age=3600';

export interface SitemapEntry {
	loc: string;
	lastmod?: Date | string | null;
}

/** 转义 XML 文本节点中的特殊字符 */
export function escapeXml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

/** 将日期格式化为 W3C 时间格式（UTC ISO 8601）；空值或非法日期返回 null */
export function formatLastmod(value: Date | string | null | undefined): string | null {
	if (value === null || value === undefined || value === '') return null;
	const date = value instanceof Date ? value : new Date(value);
	return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** 拼接站内路径为绝对地址，并去掉 origin 末尾多余斜杠 */
export function toAbsoluteUrl(origin: string, path: string): string {
	const base = origin.replace(/\/+$/, '');
	const suffix = path.startsWith('/') ? path : `/${path}`;
	return `${base}${suffix}`;
}

/** 按每页上限计算分片数量；没有数据时返回 0（不生成空 sitemap） */
export function sitemapPageCount(total: number, limit = SITEMAP_URL_LIMIT): number {
	if (!Number.isFinite(total) || total <= 0) return 0;
	return Math.ceil(total / limit);
}

/** 解析分片页码（仅接受从 1 开始的正整数），非法时返回 null */
export function parseSitemapPage(raw: string | undefined): number | null {
	if (!raw || !/^[1-9]\d*$/.test(raw)) return null;
	const page = Number(raw);
	return Number.isSafeInteger(page) ? page : null;
}

/** 构建 `<urlset>` 站点地图文档 */
export function buildUrlSet(entries: readonly SitemapEntry[]): string {
	const lines = ['<?xml version="1.0" encoding="UTF-8"?>', `<urlset xmlns="${SITEMAP_NAMESPACE}">`];

	for (const entry of entries) {
		lines.push('\t<url>');
		lines.push(`\t\t<loc>${escapeXml(entry.loc)}</loc>`);
		const lastmod = formatLastmod(entry.lastmod);
		if (lastmod) lines.push(`\t\t<lastmod>${lastmod}</lastmod>`);
		lines.push('\t</url>');
	}

	lines.push('</urlset>');
	return `${lines.join('\n')}\n`;
}

/** 构建 `<sitemapindex>` 站点地图索引文档 */
export function buildSitemapIndex(entries: readonly SitemapEntry[]): string {
	const lines = [
		'<?xml version="1.0" encoding="UTF-8"?>',
		`<sitemapindex xmlns="${SITEMAP_NAMESPACE}">`
	];

	for (const entry of entries) {
		lines.push('\t<sitemap>');
		lines.push(`\t\t<loc>${escapeXml(entry.loc)}</loc>`);
		const lastmod = formatLastmod(entry.lastmod);
		if (lastmod) lines.push(`\t\t<lastmod>${lastmod}</lastmod>`);
		lines.push('\t</sitemap>');
	}

	lines.push('</sitemapindex>');
	return `${lines.join('\n')}\n`;
}

/** 统一的站点地图 XML 响应（含缓存头） */
export function createSitemapResponse(xml: string): Response {
	return new Response(xml, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': SITEMAP_CACHE_CONTROL
		}
	});
}
