import { describe, expect, it } from 'vitest';
import {
	decodeConfigValue,
	encodeConfigValue,
	isConfigValueHidden,
	isSafeInternalPath,
	optionSource,
	parseConfigParam,
	parseConfigSwitch,
	parseDefaultPasswordHash
} from './config-param.js';

describe('parseConfigParam', () => {
	it('解析 types、options、tips、placeholder、value 与 attrs', () => {
		const param = parseConfigParam(
			JSON.stringify({
				type: 'select',
				options: [
					{ label: '选项一', value: '1' },
					{ label: '选项二', value: '2' }
				],
				tips: '请选择',
				placeholder: '请输入',
				value: '1',
				attrs: { required: true, rows: 4, evil: 'x' }
			})
		);
		expect(param.type).toBe('select');
		expect(param.options).toEqual([
			{ label: '选项一', value: '1' },
			{ label: '选项二', value: '2' }
		]);
		expect(param.tips).toBe('请选择');
		expect(param.placeholder).toBe('请输入');
		expect(param.value).toBe('1');
		expect(param.attrs).toEqual({ required: true, rows: 4 });
	});

	it('非法 JSON 或未知类型按空配置处理', () => {
		expect(parseConfigParam('not-json')).toEqual({});
		expect(parseConfigParam('null')).toEqual({});
		expect(parseConfigParam('[]')).toEqual({});
		expect(parseConfigParam('{"type":"unknown"}')).toEqual({});
	});

	it('解析 email/upload 类型与 extra.encoder/filled', () => {
		const email = parseConfigParam(
			JSON.stringify({ type: 'email', tips: '联系邮箱', placeholder: 'name@example.com' })
		);
		expect(email.type).toBe('email');
		expect(email.placeholder).toBe('name@example.com');
		expect(parseConfigParam(JSON.stringify({ type: 'upload' })).type).toBe('upload');

		const secret = parseConfigParam(
			JSON.stringify({
				type: 'input',
				extra: { encoder: 'password_hash', filled: false, ignored: 'x' }
			})
		);
		expect(secret.extra).toEqual({ encoder: 'password_hash', filled: false });
		expect(isConfigValueHidden(secret)).toBe(true);
		expect(isConfigValueHidden({ extra: { filled: true } })).toBe(false);
	});
});

describe('parseConfigSwitch', () => {
	it('支持 1/0、true/false 与 JSON 文本，非法值回退默认', () => {
		expect(parseConfigSwitch('1')).toBe(true);
		expect(parseConfigSwitch('0')).toBe(false);
		expect(parseConfigSwitch('"true"')).toBe(true);
		expect(parseConfigSwitch('"false"')).toBe(false);
		expect(parseConfigSwitch('unknown', false)).toBe(false);
		expect(parseConfigSwitch(null, true)).toBe(true);
	});
});

describe('parseDefaultPasswordHash', () => {
	it('解析 JSON 字符串、原始文本与历史对象包装', () => {
		expect(parseDefaultPasswordHash('"$2b$10$abc"')).toBe('$2b$10$abc');
		expect(parseDefaultPasswordHash('$2b$10$abc')).toBe('$2b$10$abc');
		expect(parseDefaultPasswordHash('{"data":{"default_password":"legacy-hash"}}')).toBe(
			'legacy-hash'
		);
		expect(parseDefaultPasswordHash('')).toBe('');
	});
});

describe('optionSource', () => {
	it('识别数组、dict:// 与站内路径三种来源', () => {
		expect(optionSource([{ label: 'A', value: 'a' }])).toEqual({
			kind: 'inline',
			options: [{ label: 'A', value: 'a' }]
		});
		expect(optionSource('dict://correction_type')).toEqual({
			kind: 'dict',
			key: 'correction_type'
		});
		expect(optionSource('/api/options')).toEqual({ kind: 'api', path: '/api/options' });
		expect(optionSource('https://example.com')).toEqual({ kind: 'none' });
	});

	it('拦截外部地址与危险路径', () => {
		expect(isSafeInternalPath('/api/options')).toBe(true);
		expect(isSafeInternalPath('//example.com')).toBe(false);
		expect(isSafeInternalPath('/api/../secret')).toBe(false);
		expect(isSafeInternalPath('https://example.com')).toBe(false);
	});
});

describe('配置值编解码', () => {
	it('标量 JSON 解为文本', () => {
		expect(decodeConfigValue('"hello"')).toBe('hello');
		expect(decodeConfigValue('42')).toBe('42');
		expect(decodeConfigValue('true')).toBe('true');
		expect(decodeConfigValue('""')).toBe('');
	});

	it('对象 JSON 保留原文', () => {
		expect(decodeConfigValue('{"data":{}}')).toBe('{"data":{}}');
	});

	it('保存文本直接落库，不再额外包裹引号', () => {
		expect(encodeConfigValue('abc')).toBe('abc');
		expect(encodeConfigValue('  中华诗词网  ')).toBe('中华诗词网');
		expect(encodeConfigValue('')).toBe('');
		expect(encodeConfigValue('{"data":{}}')).toBe('{"data":{}}');
		expect(decodeConfigValue(encodeConfigValue('任意文本'))).toBe('任意文本');
	});
});
