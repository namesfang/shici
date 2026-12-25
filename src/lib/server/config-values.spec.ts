import { describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import { parseConfigParam } from '../components/(adm)/config-param.js';
import { encodeConfigInput, readDefaultPasswordHash } from './config-values.js';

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
		const hash = JSON.parse(result.stored) as string;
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

	it('普通字段编码为合法 JSON 且不标记清空', () => {
		const param = parseConfigParam(JSON.stringify({ type: 'input' }));
		const result = encodeConfigInput(param, '中华诗词网');
		expect(result).toEqual({
			skip: false,
			stored: '"中华诗词网"',
			cleared: false
		});
	});
});

describe('readDefaultPasswordHash', () => {
	it('直接读取配置值为哈希，不回退到明文重算', () => {
		expect(readDefaultPasswordHash('"$2b$10$hashed"')).toBe('$2b$10$hashed');
		expect(readDefaultPasswordHash('raw-hash-value')).toBe('raw-hash-value');
		expect(readDefaultPasswordHash('')).toBe('');
	});
});
