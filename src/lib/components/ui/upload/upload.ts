/**
 * 上传类型预设与 accept 解析工具（客户端、服务端共用，纯函数无副作用）。
 *
 * 支持的预设分组：
 * - image：常见图片
 * - office（别名 document）：常见办公文档
 * - tarball（兼容别名 tallball、archive）：常见压缩包
 *
 * 语法示例：
 * - ['image', 'office', 'tallball']：选择多个分组
 * - ['image!svg,png']：图片分组中排除 svg、png
 * - ['pdf', '.docx']：直接指定扩展名
 * - ['image', '!svg']：在累加结果上全局排除 svg
 */

export const UPLOAD_GROUPS = {
	image: [
		'jpg',
		'jpeg',
		'png',
		'gif',
		'webp',
		'bmp',
		'svg',
		'ico',
		'avif',
		'heic',
		'heif',
		'tif',
		'tiff'
	],
	office: [
		'pdf',
		'doc',
		'docx',
		'xls',
		'xlsx',
		'ppt',
		'pptx',
		'txt',
		'md',
		'csv',
		'rtf',
		'odt',
		'ods',
		'odp'
	],
	tarball: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz']
} as const;

export type UploadGroup = keyof typeof UPLOAD_GROUPS;

const GROUP_ALIASES: Record<string, UploadGroup> = {
	image: 'image',
	'image/*': 'image',
	office: 'office',
	document: 'office',
	tarball: 'tarball',
	tallball: 'tarball',
	archive: 'tarball'
};

export const SUPPORTED_EXTENSIONS: readonly string[] = Array.from(
	new Set(Object.values(UPLOAD_GROUPS).flat())
);

/** Upload 组件与上传接口的默认类型规则：仅图片 */
export const DEFAULT_UPLOAD_ACCEPT: readonly string[] = ['image'];

const MIME_BY_EXT: Record<string, string> = {
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	png: 'image/png',
	gif: 'image/gif',
	webp: 'image/webp',
	bmp: 'image/bmp',
	svg: 'image/svg+xml',
	ico: 'image/x-icon',
	avif: 'image/avif',
	heic: 'image/heic',
	heif: 'image/heif',
	tif: 'image/tiff',
	tiff: 'image/tiff',
	pdf: 'application/pdf',
	doc: 'application/msword',
	docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
	xls: 'application/vnd.ms-excel',
	xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
	ppt: 'application/vnd.ms-powerpoint',
	pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
	txt: 'text/plain',
	md: 'text/markdown',
	csv: 'text/csv',
	rtf: 'application/rtf',
	odt: 'application/vnd.oasis.opendocument.text',
	ods: 'application/vnd.oasis.opendocument.spreadsheet',
	odp: 'application/vnd.oasis.opendocument.presentation',
	zip: 'application/zip',
	rar: 'application/vnd.rar',
	'7z': 'application/x-7z-compressed',
	tar: 'application/x-tar',
	gz: 'application/gzip',
	tgz: 'application/gzip',
	bz2: 'application/x-bzip2',
	xz: 'application/x-xz'
};

const EXT_PATTERN = /^[a-z0-9]{1,10}$/;

function normalizeToken(token: string): string {
	return token.trim().toLowerCase().replace(/^\*\./, '').replace(/^\./, '');
}

function splitTokens(value: string): string[] {
	return value
		.split(/[,，\s]+/)
		.map(normalizeToken)
		.filter(Boolean);
}

function expandToken(token: string): string[] | null {
	const group = GROUP_ALIASES[token];
	if (group) return [...UPLOAD_GROUPS[group]];
	if (EXT_PATTERN.test(token)) return [token];
	return null;
}

/**
 * 将 accept 表达式解析为去重后的扩展名列表（不含点，小写）。
 * 传入 undefined 或空数组时返回全部内置支持类型。
 */
export function resolveAccept(accept?: string[]): string[] {
	if (!accept || accept.length === 0) return [...SUPPORTED_EXTENSIONS];

	const included = new Set<string>();
	const globalExcluded = new Set<string>();

	for (const rawItem of accept) {
		if (typeof rawItem !== 'string') continue;
		const item = rawItem.trim();
		if (!item) continue;

		if (item.startsWith('!')) {
			for (const token of splitTokens(item.slice(1))) {
				const exts = expandToken(token);
				if (exts) for (const ext of exts) globalExcluded.add(ext);
			}
			continue;
		}

		const bangIndex = item.indexOf('!');
		const positivePart = bangIndex >= 0 ? item.slice(0, bangIndex) : item;
		const negativePart = bangIndex >= 0 ? item.slice(bangIndex + 1) : '';
		const localExcluded = new Set<string>();

		if (negativePart.trim()) {
			for (const token of splitTokens(negativePart)) {
				const exts = expandToken(token);
				if (exts) for (const ext of exts) localExcluded.add(ext);
			}
		}

		for (const token of splitTokens(positivePart)) {
			const exts = expandToken(token);
			if (!exts) continue;
			for (const ext of exts) {
				if (!localExcluded.has(ext)) included.add(ext);
			}
		}
	}

	for (const ext of globalExcluded) included.delete(ext);
	return Array.from(included);
}

/** 生成原生 <input type="file"> 的 accept 属性值 */
export function getAcceptAttribute(accept?: string[]): string {
	return resolveAccept(accept)
		.map((ext) => `.${ext}`)
		.join(',');
}

export function getFileExtension(filename: string): string {
	const base = filename.split(/[/\\]/).pop() ?? '';
	const dot = base.lastIndexOf('.');
	if (dot <= 0 || dot === base.length - 1) return '';
	return base.slice(dot + 1).toLowerCase();
}

export function isExtensionAccepted(filename: string, accept?: string[]): boolean {
	const ext = getFileExtension(filename);
	return ext !== '' && resolveAccept(accept).includes(ext);
}

export function isImageExtension(ext: string): boolean {
	return (UPLOAD_GROUPS.image as readonly string[]).includes(ext.toLowerCase());
}

export function isImageFilename(filename: string): boolean {
	return isImageExtension(getFileExtension(filename));
}

export function mimeTypeForExtension(ext: string, fallback = 'application/octet-stream'): string {
	return MIME_BY_EXT[ext.toLowerCase()] ?? fallback;
}

export function formatFileSize(bytes: number): string {
	if (!Number.isFinite(bytes) || bytes < 0) return '';
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface UploadResult {
	key: string;
	url: string;
	name: string;
	size: number;
	type: string;
}
