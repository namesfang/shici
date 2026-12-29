/** 站点公开访问地址：优先 SITE_ORIGIN，其次请求来源，去掉末尾斜杠 */
export function resolveSiteOrigin(fallback = ''): string {
	const configured = (process.env['SITE_ORIGIN'] ?? '').trim();
	const origin = configured || fallback || 'http://localhost:5173';
	return origin.replace(/\/+$/, '');
}
