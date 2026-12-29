import { z } from 'zod';

/** 把 FormData 转为 Zod 可直接解析的普通对象；重复字段保留为数组 */
export function formDataToObject(form: FormData): Record<string, unknown> {
	const result: Record<string, unknown> = {};
	for (const key of new Set(form.keys())) {
		const values = form.getAll(key);
		result[key] = values.length > 1 ? values : values[0];
	}
	return result;
}

type Parsed<T> =
	| { ok: true; data: T; message: ''; raw: Record<string, unknown> }
	| { ok: false; data: null; message: string; raw: Record<string, unknown> };

/** 用 Zod schema 解析表单；校验不通过时返回首条错误文案 */
export async function parseForm<S extends z.ZodType>(
	request: Request,
	schema: S
): Promise<Parsed<z.output<S>>> {
	const raw = formDataToObject(await request.formData());
	const result = schema.safeParse(raw);
	if (result.success) return { ok: true, data: result.data, message: '', raw };
	return {
		ok: false,
		data: null,
		message: result.error.issues[0]?.message ?? '表单参数无效',
		raw
	};
}

/** 去首尾空白的字符串，缺字段时为空串 */
export const str = z.preprocess((v) => (typeof v === 'string' ? v.trim() : (v ?? '')), z.string());

/** 必填字符串（去首尾空白） */
export const requiredStr = (message: string) =>
	z.preprocess(
		(v) => (typeof v === 'string' ? v.trim() : v === undefined || v === null ? '' : v),
		z.string().min(1, message)
	);

/** 整数：空串/缺字段时用 fallback；非法值报错而非静默兜底 */
export function int(fallback = 0) {
	return z.preprocess(
		(v) =>
			v === '' || v === undefined || v === null
				? fallback
				: typeof v === 'string'
					? Number(v.trim())
					: v,
		z.number({ error: '须为整数' }).int()
	);
}

/** 可空整数：空串/缺字段 → null */
export const nullableInt = z.preprocess(
	(v) =>
		v === '' || v === undefined || v === null ? null : typeof v === 'string' ? Number(v.trim()) : v,
	z.number({ error: '须为整数' }).int().nullable()
);

/** 必填正整数 ID */
export const positiveId = z.preprocess(
	(v) => (typeof v === 'string' && v.trim() !== '' ? Number(v.trim()) : NaN),
	z.number({ error: '参数无效' }).int().positive()
);

/** 复选框：'1' / 'true' / 'on' → true，其余 → false */
export const bool = z.preprocess(
	(v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
	z
		.enum(['1', 'true', 'on', ''])
		.catch('')
		.transform((v) => v !== '')
);

/** 多选正整数列表（FormData 重复字段），缺字段时为空数组 */
export const intList = z.preprocess(
	(v: unknown): unknown[] =>
		v === undefined || v === null || v === '' ? [] : Array.isArray(v) ? (v as unknown[]) : [v],
	z.array(z.coerce.number().int().positive())
);
