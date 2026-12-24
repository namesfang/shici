export function highlightParts(text: string, keyword: string): { text: string; hit: boolean }[] {
	if (!keyword || !text) return [{ text, hit: false }];
	const lower = text.toLowerCase();
	const needle = keyword.toLowerCase();
	const parts: { text: string; hit: boolean }[] = [];
	let cursor = 0;
	let index = lower.indexOf(needle, cursor);
	while (index !== -1) {
		if (index > cursor) parts.push({ text: text.slice(cursor, index), hit: false });
		parts.push({ text: text.slice(index, index + needle.length), hit: true });
		cursor = index + needle.length;
		index = lower.indexOf(needle, cursor);
	}
	if (cursor < text.length) parts.push({ text: text.slice(cursor), hit: false });
	return parts.length ? parts : [{ text, hit: false }];
}
