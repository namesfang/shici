import { describe, expect, it } from 'vitest';
import {
	SITEMAP_CACHE_CONTROL,
	SITEMAP_NAMESPACE,
	buildSitemapIndex,
	buildUrlSet,
	createSitemapResponse,
	escapeXml,
	formatLastmod,
	parseSitemapPage,
	sitemapPageCount,
	toAbsoluteUrl
} from './sitemap.js';

describe('站点地图 XML 工具', () => {
	it('escapeXml 转义 XML 特殊字符', () => {
		expect(escapeXml(`a & b <c> "d" 'e'`)).toBe('a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;');
	});

	it('toAbsoluteUrl 处理 origin 末尾斜杠与路径前导斜杠', () => {
		expect(toAbsoluteUrl('https://example.com/', '/1/2')).toBe('https://example.com/1/2');
		expect(toAbsoluteUrl('https://example.com///', 'author/3')).toBe(
			'https://example.com/author/3'
		);
	});

	it('formatLastmod 输出 UTC ISO 时间，空值与非法值返回 null', () => {
		expect(formatLastmod(new Date('2026-12-25T08:00:00Z'))).toBe('2026-12-25T08:00:00.000Z');
		expect(formatLastmod('2026-01-02T03:04:05Z')).toBe('2026-01-02T03:04:05.000Z');
		expect(formatLastmod(null)).toBeNull();
		expect(formatLastmod(undefined)).toBeNull();
		expect(formatLastmod('not-a-date')).toBeNull();
	});

	it('buildUrlSet 生成带命名空间、loc 与可选 lastmod 的 urlset', () => {
		const xml = buildUrlSet([
			{ loc: 'https://example.com/', lastmod: new Date('2026-12-25T00:00:00Z') },
			{ loc: 'https://example.com/author?a=1&b=2' },
			{ loc: 'https://example.com/bad', lastmod: 'invalid' }
		]);
		expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n')).toBe(true);
		expect(xml).toContain(`<urlset xmlns="${SITEMAP_NAMESPACE}">`);
		expect(xml).toContain('<loc>https://example.com/</loc>');
		expect(xml).toContain('<lastmod>2026-12-25T00:00:00.000Z</lastmod>');
		expect(xml).toContain('<loc>https://example.com/author?a=1&amp;b=2</loc>');
		expect(xml).not.toContain('invalid');
		expect(xml.trimEnd().endsWith('</urlset>')).toBe(true);
	});

	it('buildSitemapIndex 生成 sitemapindex 并列出子站点地图', () => {
		const xml = buildSitemapIndex([
			{ loc: 'https://example.com/sitemap-pages.xml' },
			{ loc: 'https://example.com/sitemap-posts-1.xml', lastmod: '2026-12-25T00:00:00.000Z' }
		]);
		expect(xml).toContain(`<sitemapindex xmlns="${SITEMAP_NAMESPACE}">`);
		expect(xml.match(/<sitemap>/g)).toHaveLength(2);
		expect(xml).toContain('<loc>https://example.com/sitemap-posts-1.xml</loc>');
		expect(xml).toContain('<lastmod>2026-12-25T00:00:00.000Z</lastmod>');
		expect(xml.trimEnd().endsWith('</sitemapindex>')).toBe(true);
	});

	it('sitemapPageCount 按 50,000 条上限计算分片数', () => {
		expect(sitemapPageCount(0)).toBe(0);
		expect(sitemapPageCount(1)).toBe(1);
		expect(sitemapPageCount(50_000)).toBe(1);
		expect(sitemapPageCount(50_001)).toBe(2);
		expect(sitemapPageCount(53_057)).toBe(2);
		expect(sitemapPageCount(5, 2)).toBe(3);
	});

	it('parseSitemapPage 仅接受从 1 开始的正整数', () => {
		expect(parseSitemapPage('1')).toBe(1);
		expect(parseSitemapPage('12')).toBe(12);
		for (const bad of ['0', '01', '-1', '1.5', 'abc', '', undefined]) {
			expect(parseSitemapPage(bad)).toBeNull();
		}
	});

	it('createSitemapResponse 返回 XML 内容类型与缓存头', async () => {
		const response = createSitemapResponse('<urlset />');
		expect(response.headers.get('content-type')).toBe('application/xml; charset=utf-8');
		expect(response.headers.get('cache-control')).toBe(SITEMAP_CACHE_CONTROL);
		expect(await response.text()).toBe('<urlset />');
	});
});
