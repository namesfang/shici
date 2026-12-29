import { describe, expect, it } from 'vitest';
import { formatDateOnly, formatYuan, parseDateInput, parseYuanToCents } from './donation.js';

describe('赞助工具函数', () => {
	it('parseYuanToCents 解析元转分并拒绝非法输入', () => {
		expect(parseYuanToCents('10')).toBe(1000);
		expect(parseYuanToCents(' 10.5 ')).toBe(1050);
		expect(parseYuanToCents('0.01')).toBe(1);
		expect(parseYuanToCents(8.88)).toBe(888);
		expect(parseYuanToCents('1.234')).toBeNull();
		expect(parseYuanToCents('-1')).toBeNull();
		expect(parseYuanToCents('abc')).toBeNull();
		expect(parseYuanToCents('')).toBeNull();
		expect(parseYuanToCents(null)).toBeNull();
	});

	it('formatYuan 以两位小数展示金额', () => {
		expect(formatYuan(1000)).toBe('¥10.00');
		expect(formatYuan(1050)).toBe('¥10.50');
		expect(formatYuan(1)).toBe('¥0.01');
		expect(formatYuan(0)).toBe('¥0.00');
	});

	it('日期输入与 YYYY-MM-DD 互转', () => {
		const date = parseDateInput('2026-02-01');
		expect(date).not.toBeNull();
		expect(formatDateOnly(date)).toBe('2026-02-01');
		expect(formatDateOnly(parseDateInput('2024-02-29'))).toBe('2024-02-29');
		expect(parseDateInput('2023-02-29')).toBeNull();
		expect(parseDateInput('2026-13-01')).toBeNull();
		expect(parseDateInput('2026/02/01')).toBeNull();
		expect(parseDateInput('')).toBeNull();
		expect(formatDateOnly('')).toBe('');
	});
});
