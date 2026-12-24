export function formatDate(value: string | Date | null | undefined): string {
	if (!value) return '—';
	const text = String(value);
	if (/^\d{10,13}$/.test(text)) {
		const ms = text.length === 10 ? Number(text) * 1000 : Number(text);
		return new Date(ms).toLocaleString('zh-CN', { hour12: false });
	}
	const date = new Date(text);
	return Number.isNaN(date.getTime()) ? text : date.toLocaleString('zh-CN', { hour12: false });
}
