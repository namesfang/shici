import type { Handle } from '@sveltejs/kit/hooks';
import { TITLE } from '$app/env/public';

function escapeHtmlAttribute(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}

/** 将 app.html 中的站点名占位符替换为环境变量 TITLE（含 HTML 属性转义） */
export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) => html.replaceAll('%SITE_TITLE%', escapeHtmlAttribute(TITLE))
	});
