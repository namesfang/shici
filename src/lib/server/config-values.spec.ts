import { describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import { parseConfigParam } from '../components/(adm)/config-param.js';
import { dictRowsToOptions, encodeConfigInput, readDefaultPasswordHash } from './config-values.js';

describe('encodeConfigInput', () => {
	it('password_hash 将明文编码为 bcrypt 哈希并标记清空', () => {
		const param = parseConfigParam(
			JSON.stringify({
				type: 'input',
				extra: { encoder: 'password_hash', filled: false }
			})
		);
		const result = encodeConfigInput(param, '123456');
		expect(result.skip).toBe(false);
		expect(result.cleared).toBe(true);
		const hash = result.stored;
		expect(hash).not.toBe('123456');
		expect(bcrypt.compareSync('123456', hash)).toBe(true);
	});

	it('不可回显字段空提交时跳过，避免覆盖已存哈希', () => {
		const param = parseConfigParam(
			JSON.stringify({
				type: 'input',
				extra: { encoder: 'password_hash', filled: false }
			})
		);
		expect(encodeConfigInput(param, '')).toEqual({
			skip: true,
			stored: '',
			cleared: true
		});
		expect(encodeConfigInput(param, '   ').skip).toBe(true);
	});

	it('普通字段直接保存字符串且不标记清空', () => {
		const param = parseConfigParam(JSON.stringify({ type: 'input' }));
		const result = encodeConfigInput(param, '中华诗词网');
		expect(result).toEqual({
			skip: false,
			stored: '中华诗词网',
			cleared: false
		});
	});
});

describe('dictRowsToOptions', () => {
	it('排除 parentId 为 null 的分组节点，按原顺序返回子项', () => {
		const options = dictRowsToOptions([
			{ label: '禁用状态', value: '', parentId: null },
			{ label: '禁用', value: '1', parentId: 4 },
			{ label: '启用', value: '0', parentId: 4 }
		]);
		expect(options).toEqual([
			{ label: '禁用', value: '1' },
			{ label: '启用', value: '0' }
		]);
	});

	it('子项超过两个时保留全部，由开关控件取前两项', () => {
		const options = dictRowsToOptions([
			{ label: '分组', value: '', parentId: null },
			{ label: 'A', value: '1', parentId: 1 },
			{ label: 'B', value: '0', parentId: 1 },
			{ label: 'C', value: '2', parentId: 1 }
		]);
		expect(options).toHaveLength(3);
		expect(options.slice(0, 2)).toEqual([
			{ label: 'A', value: '1' },
			{ label: 'B', value: '0' }
		]);
	});
});

describe('readDefaultPasswordHash', () => {
	it('直接读取配置值为哈希，不回退到明文重算', () => {
		expect(readDefaultPasswordHash('"$2b$10$hashed"')).toBe('$2b$10$hashed');
		expect(readDefaultPasswordHash('raw-hash-value')).toBe('raw-hash-value');
		expect(readDefaultPasswordHash('')).toBe('');
	});
});
