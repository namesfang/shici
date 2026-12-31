import fs from 'node:fs';
import path from 'node:path';
import type { Handle } from '@sveltejs/kit/hooks';
import { dev } from '$app/env';
import { TITLE } from '$app/env/public';
import { resolveSiteOrigin } from '#lib/server/site.js';

/**
 * 生产环境从部署仓库根目录读取的页头扩展片段（如统计代码），文件由部署仓库维护；
 * 本地开发不读取也不注入；文件缺失时跳过，后续可按需追加其他片段。
 */
const ANALYTICS_FILES = ['baidu_analytics.html'];

function loadAnalyticsHtml(): string {
	if (dev) return '';
	return ANALYTICS_FILES.flatMap((file) => {
		try {
			return [fs.readFileSync(path.resolve(file), 'utf8').trim()];
		} catch {
			return [];
		}
	}).join('\n');
}

const analyticsHtml = loadAnalyticsHtml();

function escapeHtmlAttribute(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

/**
 * 替换 app.html 中的站点占位符（含 HTML 属性转义）：
 * - %SITE_TITLE%：环境变量 TITLE
 * - %SITE_ORIGIN%：站点公开地址（SITE_ORIGIN 优先，未配置时取请求来源）
 * - %SITE_URL%：当前页面规范化地址（去掉查询串与末尾斜杠，用于 og:url）
 * - %ANALYTICS_HTML%：生产环境页头扩展片段
 */
export const handle: Handle = ({ event, resolve }) => {
	const origin = resolveSiteOrigin(event.url.origin);
	const { pathname } = event.url;
	const canonicalPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
	const pageUrl = `${origin}${canonicalPath}`;

	return resolve(event, {
		transformPageChunk: ({ html }) =>
			html
				.replaceAll('%SITE_TITLE%', () => escapeHtmlAttribute(TITLE))
				.replaceAll('%SITE_ORIGIN%', () => escapeHtmlAttribute(origin))
				.replaceAll('%SITE_URL%', () => escapeHtmlAttribute(pageUrl))
				.replaceAll('%ANALYTICS_HTML%', () => analyticsHtml)
	});
};
