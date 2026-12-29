import { describe, expect, it } from 'vitest';
import { parseAdminGroupId, parseGroupId, resolveDefaultGroupId } from './auth.js';
import { ConfigurationRepository, type Repositories } from './repository/index.js';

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

describe('自主注册默认分组配置', () => {
	const fakeRepos = (value: string | null, groupExists: boolean): Repositories =>
		({
			configuration: {
				findEnabledValueByKey: (key: string) =>
					Promise.resolve(
						key === ConfigurationRepository.DEFAULT_GROUP_CONFIG_KEY && value !== null
							? { value }
							: null
					)
			},
			userGroup: {
				findById: (id: number) => Promise.resolve(groupExists ? { id } : null)
			}
		}) as unknown as Repositories;

	it('配置键为 default_group_id', () => {
		expect(ConfigurationRepository.DEFAULT_GROUP_CONFIG_KEY).toBe('default_group_id');
	});

	it('支持 default_group_id 对象写法', () => {
		expect(parseGroupId('{"data":{"default_group_id":9}}')).toBe(9);
		expect(parseGroupId('{"default_group_id":4}')).toBe(4);
	});

	it('读取启用的 default_group_id 且分组存在时返回分组 ID', async () => {
		expect(await resolveDefaultGroupId(fakeRepos('2', true))).toBe(2);
		expect(await resolveDefaultGroupId(fakeRepos('{"data":{"group_id":3}}', true))).toBe(3);
	});

	it('未配置、非法值或分组不存在时返回 null', async () => {
		expect(await resolveDefaultGroupId(fakeRepos(null, true))).toBeNull();
		expect(await resolveDefaultGroupId(fakeRepos('abc', true))).toBeNull();
		expect(await resolveDefaultGroupId(fakeRepos('2', false))).toBeNull();
	});
});
