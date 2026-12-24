import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
	bool,
	int,
	intList,
	nullableInt,
	parseForm,
	positiveId,
	requiredStr,
	str
} from './form.js';

function requestOf(entries: [string, string][]): Request {
	const form = new FormData();
	for (const [key, value] of entries) form.append(key, value);
	return new Request('http://localhost/', { method: 'POST', body: form });
}

describe('Zod 表单字段', () => {
	it('字符串去空白，缺省为空串', () => {
		const schema = z.object({ name: str });
		expect(schema.parse({ name: '  李白  ' })).toEqual({ name: '李白' });
		expect(schema.parse({})).toEqual({ name: '' });
	});

	it('必填字符串使用自定义提示', () => {
		const schema = z.object({ name: requiredStr('请输入名称') });
		expect(schema.parse({ name: ' 杜甫 ' })).toEqual({ name: '杜甫' });
		expect(schema.safeParse({ name: '   ' }).error?.issues[0]?.message).toBe('请输入名称');
		expect(schema.safeParse({}).error?.issues[0]?.message).toBe('请输入名称');
	});

	it('整数支持默认值，非法值报错', () => {
		const schema = z.object({ visited: int(99), score: int() });
		expect(schema.parse({ visited: ' 42 ', score: '' })).toEqual({ visited: 42, score: 0 });
		expect(schema.parse({})).toEqual({ visited: 99, score: 0 });
		expect(schema.safeParse({ score: 'abc' }).error?.issues[0]?.message).toBe('须为整数');
		expect(schema.safeParse({ score: '1.5' }).error?.issues[0]?.message).toBe('须为整数');
	});

	it('可空整数空串转 null', () => {
		const schema = z.object({ parentId: nullableInt });
		expect(schema.parse({ parentId: '' })).toEqual({ parentId: null });
		expect(schema.parse({})).toEqual({ parentId: null });
		expect(schema.parse({ parentId: ' 7 ' })).toEqual({ parentId: 7 });
		expect(schema.safeParse({ parentId: 'x' }).error?.issues[0]?.message).toBe('须为整数');
	});

	it('正整数 ID 缺失或非法时报参数无效', () => {
		const schema = z.object({ id: positiveId });
		expect(schema.parse({ id: ' 5 ' })).toEqual({ id: 5 });
		for (const bad of [{}, { id: '' }, { id: '0' }, { id: '-1' }, { id: '1.5' }, { id: 'abc' }]) {
			expect(schema.safeParse(bad).error?.issues[0]?.message).toBe('参数无效');
		}
	});

	it('复选框只认 1/true/on', () => {
		const schema = z.object({ enabled: bool });
		for (const yes of ['1', 'true', 'on', ' ON ']) {
			expect(schema.parse({ enabled: yes })).toEqual({ enabled: true });
		}
		for (const no of ['', '0', 'false', 'off', undefined]) {
			expect(schema.parse({ enabled: no })).toEqual({ enabled: false });
		}
	});

	it('多选整数列表支持重复字段', () => {
		const schema = z.object({ permission: intList });
		expect(schema.parse({ permission: ['1', '2', '3'] })).toEqual({ permission: [1, 2, 3] });
		expect(schema.parse({ permission: '4' })).toEqual({ permission: [4] });
		expect(schema.parse({})).toEqual({ permission: [] });
	});
});

describe('parseForm', () => {
	it('解析 FormData 并返回类型化结果', async () => {
		const schema = z.object({
			id: positiveId,
			name: requiredStr('请输入名称'),
			orderNumber: int(99),
			parentId: nullableInt,
			enabled: bool,
			permission: intList
		});
		const parsed = await parseForm(
			requestOf([
				['id', '3'],
				['name', ' 唐诗 '],
				['orderNumber', ''],
				['parentId', ''],
				['enabled', 'on'],
				['permission', '1'],
				['permission', '2']
			]),
			schema
		);
		expect(parsed.ok).toBe(true);
		expect(parsed.data).toEqual({
			id: 3,
			name: '唐诗',
			orderNumber: 99,
			parentId: null,
			enabled: true,
			permission: [1, 2]
		});
	});

	it('校验失败返回首条错误文案与原始字段', async () => {
		const schema = z.object({ id: positiveId, name: requiredStr('请输入名称') });
		const parsed = await parseForm(requestOf([['name', '  ']]), schema);
		expect(parsed.ok).toBe(false);
		expect(parsed.message).toBe('参数无效');
		expect(parsed.raw.name).toBe('  ');
	});

	it('支持条件校验（新增用户必须设置密码）', async () => {
		const schema = z
			.object({ id: int(), name: requiredStr('请输入账号名称'), password: str })
			.superRefine((v, ctx) => {
				if (v.id === 0 && !v.password) {
					ctx.addIssue({ code: 'custom', message: '新增用户必须设置密码', path: ['password'] });
				}
			});
		const fail = await parseForm(requestOf([['name', 'alice']]), schema);
		const ok = await parseForm(
			requestOf([
				['name', 'alice'],
				['password', 'secret']
			]),
			schema
		);
		expect(fail.ok).toBe(false);
		if (!fail.ok) expect(fail.message).toBe('新增用户必须设置密码');
		expect(ok.ok).toBe(true);
	});
});
