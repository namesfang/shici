import { describe, expect, it } from 'vitest';
import {
	DEFAULT_RESET_TTL_HOURS,
	RESET_CODE_LENGTH,
	RESET_TTL_CONFIG_KEY,
	generateResetSecrets,
	hashResetSecret,
	parseResetTtlHours
} from './password-reset.js';

describe('重置有效期配置解析', () => {
	it('配置键为 password_reset_ttl_hours', () => {
		expect(RESET_TTL_CONFIG_KEY).toBe('password_reset_ttl_hours');
		expect(DEFAULT_RESET_TTL_HOURS).toBe(24);
	});

	it('支持数字、字符串与常见对象写法', () => {
		expect(parseResetTtlHours('24')).toBe(24);
		expect(parseResetTtlHours('"12"')).toBe(12);
		expect(parseResetTtlHours('{"data":48}')).toBe(48);
		expect(parseResetTtlHours('{"data":{"hours":6}}')).toBe(6);
		expect(parseResetTtlHours('{"hours":2}')).toBe(2);
		expect(parseResetTtlHours('{"ttl_hours":3}')).toBe(3);
	});

	it('空值、非法值、零与负数回退默认 24 小时', () => {
		for (const raw of [null, undefined, '', 'abc', '0', '"-1"', '{"data":{}}', '[]']) {
			expect(parseResetTtlHours(raw)).toBe(DEFAULT_RESET_TTL_HOURS);
		}
	});

	it('超大值被限制在 30 天内', () => {
		expect(parseResetTtlHours('99999')).toBe(24 * 30);
	});
});

describe('重置凭据生成', () => {
	it('生成 6 位数字验证码与足够长度的随机令牌', () => {
		const secrets = generateResetSecrets();
		expect(secrets.code).toMatch(/^\d{6}$/);
		expect(secrets.code).toHaveLength(RESET_CODE_LENGTH);
		expect(secrets.token.length).toBeGreaterThanOrEqual(40);
		expect(secrets.tokenHash).toBe(hashResetSecret(secrets.token));
		expect(secrets.codeHash).toBe(hashResetSecret(secrets.code));
		expect(secrets.tokenHash).toMatch(/^[0-9a-f]{64}$/);
		expect(secrets.codeHash).toMatch(/^[0-9a-f]{64}$/);
	});

	it('每次生成的结果不同', () => {
		const a = generateResetSecrets();
		const b = generateResetSecrets();
		expect(a.token).not.toBe(b.token);
		expect(a.tokenHash).not.toBe(b.tokenHash);
	});
});
