import { describe, expect, it, vi } from 'vitest';
import {
	UploadValidationError,
	buildObjectKey,
	normalizeFolder,
	normalizeOssRegion,
	parseAcceptField,
	resolveOssConfig,
	validateUploadMeta
} from './oss.server.js';

describe('resolveOssConfig', () => {
	it('优先读取 OSS_* 并兼容 BUCKET / REGION / ACCESS_KEY_* 变量', () => {
		const fromPrefixed = resolveOssConfig({
			OSS_BUCKET: 'bucket-a',
			OSS_REGION: 'cn-shanghai',
			OSS_ACCESS_KEY_ID: 'id-a',
			OSS_ACCESS_KEY_SECRET: 'secret-a'
		});
		expect(fromPrefixed.bucket).toBe('bucket-a');
		expect(fromPrefixed.region).toBe('oss-cn-shanghai');

		const fromPlain = resolveOssConfig({
			BUCKET: 'bucket-b',
			REGION: 'oss-cn-beijing',
			ACCESS_KEY_ID: 'id-b',
			ACCESS_KEY_SECRET: 'secret-b'
		});
		expect(fromPlain).toMatchObject({
			bucket: 'bucket-b',
			region: 'oss-cn-beijing',
			accessKeyId: 'id-b',
			accessKeySecret: 'secret-b'
		});
	});

	it('缺失配置时抛出明确错误，且规范化 region 前缀', () => {
		expect(normalizeOssRegion('oss-cn-hangzhou')).toBe('oss-cn-hangzhou');
		expect(normalizeOssRegion('cn-hangzhou')).toBe('oss-cn-hangzhou');
		expect(() => resolveOssConfig({})).toThrow(/OSS_BUCKET/);
	});
});

describe('folder / key', () => {
	it('规范化目录并拒绝路径穿越', () => {
		expect(normalizeFolder('/poems/2026/')).toBe('poems/2026');
		expect(normalizeFolder('')).toBe('uploads');
		expect(() => normalizeFolder('../secret')).toThrow(UploadValidationError);
	});

	it('生成按日期分目录的唯一 key', () => {
		const key = buildObjectKey(
			'avatars',
			'头像.PNG',
			new Date('2026-12-24T02:00:00.000Z'),
			'fixed-uuid'
		);
		expect(key).toBe('avatars/2026/12/24/fixed-uuid.png');
	});
});

describe('validateUploadMeta', () => {
	it('在全局允许范围内按 accept 校验扩展名与大小', () => {
		expect(validateUploadMeta({ name: '诗稿.pdf', size: 1024 }, { accept: ['office'] })).toBe(
			'pdf'
		);
		expect(() =>
			validateUploadMeta({ name: 'icon.png', size: 1024 }, { accept: ['image!png'] })
		).toThrow(/accept/);
		expect(() => validateUploadMeta({ name: 'run.exe', size: 1024 }, { accept: ['exe'] })).toThrow(
			/不支持的文件格式/
		);
		expect(() =>
			validateUploadMeta({ name: 'big.jpg', size: 2 * 1024 * 1024 }, { maxSize: 1024 })
		).toThrow(/文件大小超过限制/);
		expect(() => validateUploadMeta({ name: 'empty.txt', size: 0 })).toThrow(/空文件/);
	});

	it('OSS_MAX_SIZE 未配置时默认上限 2MB，配置后可覆盖', () => {
		vi.stubEnv('OSS_MAX_SIZE', '');
		expect(() =>
			validateUploadMeta({ name: 'big.jpg', size: 2 * 1024 * 1024 + 1 }, { accept: ['image'] })
		).toThrow(/文件大小超过限制/);

		vi.stubEnv('OSS_MAX_SIZE', String(5 * 1024 * 1024));
		expect(
			validateUploadMeta({ name: 'big.jpg', size: 3 * 1024 * 1024 }, { accept: ['image'] })
		).toBe('jpg');
		vi.unstubAllEnvs();
	});
});

describe('parseAcceptField', () => {
	it('解析 JSON 数组字符串或逗号分隔字符串', () => {
		expect(parseAcceptField('["image!svg,png"]')).toEqual(['image!svg,png']);
		expect(parseAcceptField('image, pdf')).toEqual(['image', 'pdf']);
		expect(parseAcceptField(null)).toBeUndefined();
		expect(() => parseAcceptField('[bad')).toThrow(UploadValidationError);
	});
});
