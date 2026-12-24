import { describe, expect, it } from 'vitest';
import { parseAdminGroupId } from './auth.js';
import { ConfigurationRepository } from './repository/index.js';

describe('管理员组配置解析', () => {
	it('配置键为 admin_group_id', () => {
		expect(ConfigurationRepository.ADMIN_GROUP_CONFIG_KEY).toBe('admin_group_id');
	});

	it('支持 JSON 数字、字符串与原始数字文本', () => {
		expect(parseAdminGroupId('1')).toBe(1);
		expect(parseAdminGroupId('"3"')).toBe(3);
		expect(parseAdminGroupId(' 12 ')).toBe(12);
	});

	it('支持对象形式（含 data 包裹）', () => {
		expect(parseAdminGroupId('{"data":{"group_id":2}}')).toBe(2);
		expect(parseAdminGroupId('{"groupId":5}')).toBe(5);
		expect(parseAdminGroupId('{"admin_group_id":7}')).toBe(7);
	});

	it('空值或非法值返回 null', () => {
		for (const raw of ['', null, undefined, '""', '0', '-1', '{}', '{"data":{}}', 'abc']) {
			expect(parseAdminGroupId(raw)).toBeNull();
		}
	});
});
