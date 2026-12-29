import { describe, expect, it } from 'vitest';
import {
	getPathValue,
	hasPathValue,
	isRequiredEmpty,
	setPathValue,
	validateRule,
	validateRules
} from './form.js';

const context = { model: {}, label: '名称', field: 'name' };

describe('form rule validation', () => {
	it('detects required emptiness for strings, arrays and nullish values', () => {
		expect(isRequiredEmpty(undefined)).toBe(true);
		expect(isRequiredEmpty(null)).toBe(true);
		expect(isRequiredEmpty('   ')).toBe(true);
		expect(isRequiredEmpty('   ', false)).toBe(false);
		expect(isRequiredEmpty([])).toBe(true);
		expect(isRequiredEmpty(0)).toBe(false);
		expect(isRequiredEmpty(false)).toBe(false);
	});

	it('validates required and built-in constraints', async () => {
		expect(await validateRule('', { required: true }, context)).toBe('名称不能为空');
		expect(await validateRule('  ', { required: true, whitespace: false }, context)).toBeNull();
		expect(await validateRule('a', { min: 2 }, context)).toBe('名称长度不能少于 2 个字符');
		expect(await validateRule('abcde', { max: 4 }, context)).toBe('名称长度不能超过 4 个字符');
		expect(await validateRule('ab', { len: 3 }, context)).toBe('名称长度须为 3 个字符');
		expect(await validateRule('abc', { pattern: /^\d+$/ }, context)).toBe('名称格式不正确');
		expect(await validateRule('x', { enum: ['a', 'b'] }, context)).toBe('名称取值不在允许范围内');
	});

	it('skips non-required rules on empty optional values and validates types', async () => {
		expect(await validateRules('', [{ min: 5 }, { type: 'email' }], context)).toEqual([]);
		expect(await validateRule('bad', { type: 'email' }, context)).toBe('名称邮箱格式不正确');
		expect(await validateRule('notaurl', { type: 'url' }, context)).toBe('名称链接格式不正确');
		expect(await validateRule('12.5', { type: 'integer' }, context)).toBe('名称须为整数');
		expect(await validateRule('12', { type: 'integer' }, context)).toBeNull();
		expect(await validateRule('12.5', { type: 'number', min: 20 }, context)).toBe(
			'名称不能小于 20'
		);
	});

	it('supports custom sync and async validators and collects multiple errors', async () => {
		const errors = await validateRules(
			'bad',
			[
				{ validator: () => false, message: '自定义失败' },
				{ validator: async (value) => (value === 'bad' ? Promise.resolve('异步失败') : null) }
			],
			context
		);
		expect(errors).toEqual(['自定义失败', '异步失败']);

		const thrown = await validateRule(
			'x',
			{
				validator: () => {
					throw new Error('校验服务异常');
				}
			},
			context
		);
		expect(thrown).toBe('校验服务异常');
	});

	it('reads, writes and checks nested model paths', () => {
		const model: Record<string, unknown> = { user: { name: '李白' } };
		expect(getPathValue(model, 'user.name')).toBe('李白');
		expect(hasPathValue(model, 'user.name')).toBe(true);
		setPathValue(model, 'user.age', 20);
		setPathValue(model, 'user.tags.0', '唐');
		expect(getPathValue(model, 'user.age')).toBe(20);
		expect(getPathValue(model, 'user.tags.0')).toBe('唐');
	});
});
