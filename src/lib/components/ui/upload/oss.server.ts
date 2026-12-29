import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import OSS from 'ali-oss';
import {
	SUPPORTED_EXTENSIONS,
	getFileExtension,
	mimeTypeForExtension,
	resolveAccept
} from './upload.js';

export const DEFAULT_MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
export const SERVER_MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB 服务端硬上限（OSS_MAX_SIZE 默认值）

type EnvLike = Record<string, string | undefined>;

export class UploadValidationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'UploadValidationError';
	}
}

export interface OssConfig {
	bucket: string;
	region: string;
	accessKeyId: string;
	accessKeySecret: string;
	endpoint?: string;
	publicDomain?: string;
}

export function normalizeOssRegion(region: string): string {
	const cleaned = region
		.trim()
		.replace(/^https?:\/\//i, '')
		.replace(/\/+$/, '');
	if (!cleaned) return '';
	if (cleaned.startsWith('oss-') || cleaned.startsWith('vpc100-oss-')) return cleaned;
	return `oss-${cleaned}`;
}

/**
 * 读取 OSS 配置：优先使用 OSS_* 变量，同时兼容 BUCKET / REGION / ACCESS_KEY_ID / ACCESS_KEY_SECRET。
 */
export function resolveOssConfig(source: EnvLike = process.env): OssConfig {
	const bucket = (source['OSS_BUCKET'] || source['BUCKET'] || '').trim();
	const rawRegion = (source['OSS_REGION'] || source['REGION'] || '').trim();
	const accessKeyId = (source['OSS_ACCESS_KEY_ID'] || source['ACCESS_KEY_ID'] || '').trim();
	const accessKeySecret = (
		source['OSS_ACCESS_KEY_SECRET'] ||
		source['ACCESS_KEY_SECRET'] ||
		''
	).trim();

	const missing: string[] = [];
	if (!bucket) missing.push('OSS_BUCKET');
	if (!rawRegion) missing.push('OSS_REGION');
	if (!accessKeyId) missing.push('OSS_ACCESS_KEY_ID');
	if (!accessKeySecret) missing.push('OSS_ACCESS_KEY_SECRET');
	if (missing.length > 0) {
		throw new Error(`缺少阿里云 OSS 配置：${missing.join('、')}`);
	}

	const region = normalizeOssRegion(rawRegion);
	const endpoint = (source['OSS_ENDPOINT'] || '').trim() || undefined;
	const publicDomain = (source['OSS_DOMAIN'] || '').trim().replace(/\/+$/, '') || undefined;

	return {
		bucket,
		region,
		accessKeyId,
		accessKeySecret,
		...(endpoint ? { endpoint } : {}),
		...(publicDomain ? { publicDomain } : {})
	};
}

export function normalizeFolder(folder?: string): string {
	const cleaned = (folder ?? 'uploads').trim().replace(/^\/+|\/+$/g, '');
	if (!cleaned) return 'uploads';
	if (cleaned.length > 120 || !/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/.test(cleaned)) {
		throw new UploadValidationError('folder 仅支持字母、数字、下划线、中划线及单个 / 分层');
	}
	return cleaned;
}

export function buildObjectKey(
	folder: string | undefined,
	filename: string,
	now: Date = new Date(),
	uuid: string = randomUUID()
): string {
	const ext = getFileExtension(filename) || 'dat';
	const datePath = now.toISOString().slice(0, 10).replace(/-/g, '/');
	return `${normalizeFolder(folder)}/${datePath}/${uuid}.${ext}`;
}

export function validateUploadMeta(
	file: { name: string; size: number },
	options: { accept?: string[]; maxSize?: number } = {}
): string {
	if (file.size <= 0) {
		throw new UploadValidationError('不能上传空文件');
	}

	const serverCap = Number(sourceMaxSize(process.env));
	const hardCap = Number.isFinite(serverCap) && serverCap > 0 ? serverCap : SERVER_MAX_FILE_SIZE;
	const limit = Math.min(
		options.maxSize && options.maxSize > 0 ? options.maxSize : DEFAULT_MAX_FILE_SIZE,
		hardCap
	);
	if (file.size > limit) {
		throw new UploadValidationError(
			`文件大小超过限制（最大 ${Math.round(limit / 1024 / 1024)} MB）`
		);
	}

	const ext = getFileExtension(file.name);
	if (!ext || !SUPPORTED_EXTENSIONS.includes(ext)) {
		throw new UploadValidationError(`不支持的文件格式：.${ext || '未知'}`);
	}
	if (!resolveAccept(options.accept).includes(ext)) {
		throw new UploadValidationError(`当前 accept 规则不允许上传 .${ext} 文件`);
	}
	return ext;
}

function sourceMaxSize(source: EnvLike): string {
	return (source['OSS_MAX_SIZE'] || '').trim();
}

function buildPublicUrl(config: OssConfig, key: string): string {
	const base =
		config.publicDomain ??
		(config.endpoint
			? `${config.endpoint.replace(/^https?:\/\//i, 'https://')}`
			: `https://${config.region}.aliyuncs.com`);
	// endpoint 若已是 https://oss-xxx.aliyuncs.com，需要补上 bucket 子域
	try {
		const url = new URL(base);
		if (!url.hostname.startsWith(`${config.bucket}.`)) {
			url.hostname = `${config.bucket}.${url.hostname}`;
		}
		const encodedKey = key.split('/').map(encodeURIComponent).join('/');
		return `${url.origin}${url.pathname.replace(/\/$/, '')}/${encodedKey}`;
	} catch {
		return `https://${config.bucket}.${config.region}.aliyuncs.com/${key}`;
	}
}

let cachedClient: { signature: string; client: OSS } | null = null;

function getClient(config: OssConfig): OSS {
	const signature = JSON.stringify([
		config.bucket,
		config.region,
		config.endpoint,
		config.accessKeyId,
		config.accessKeySecret
	]);
	if (cachedClient?.signature === signature) return cachedClient.client;

	const client = new OSS({
		bucket: config.bucket,
		region: config.region,
		...(config.endpoint ? { endpoint: config.endpoint } : {}),
		accessKeyId: config.accessKeyId,
		accessKeySecret: config.accessKeySecret,
		secure: true,
		timeout: 120_000,
		authorizationV4: true
	});
	cachedClient = { signature, client };
	return client;
}

export interface OssUploadOptions {
	accept?: string[];
	folder?: string;
	maxSize?: number;
}

export async function uploadToOss(
	file: File,
	options: OssUploadOptions = {}
): Promise<{ key: string; url: string; name: string; size: number; type: string }> {
	const ext = validateUploadMeta(file, options);
	const key = buildObjectKey(options.folder, file.name);
	const config = resolveOssConfig();
	const client = getClient(config);
	const mime = mimeTypeForExtension(ext, file.type || 'application/octet-stream');

	try {
		const buffer = Buffer.from(await file.arrayBuffer());
		await client.put(key, buffer, { mime });
	} catch (err) {
		const detail =
			err instanceof Error ? err.message.replace(/\s+/g, ' ').slice(0, 200) : String(err);
		throw new Error(`阿里云 OSS 上传失败：${detail}`, { cause: err });
	}

	const type = mimeTypeForExtension(ext, file.type || 'application/octet-stream');
	return {
		key,
		url: buildPublicUrl(config, key),
		name: file.name,
		size: file.size,
		type
	};
}

export function parseAcceptField(raw: FormDataEntryValue | null): string[] | undefined {
	if (typeof raw !== 'string' || !raw.trim()) return undefined;
	const text = raw.trim();
	if (text.startsWith('[')) {
		try {
			const parsed: unknown = JSON.parse(text);
			if (Array.isArray(parsed)) {
				return parsed.filter((item): item is string => typeof item === 'string');
			}
		} catch {
			throw new UploadValidationError('accept 参数格式不正确');
		}
		throw new UploadValidationError('accept 参数必须是字符串数组');
	}
	return text
		.split(',')
		.map((item) => item.trim())
		.filter(Boolean);
}
