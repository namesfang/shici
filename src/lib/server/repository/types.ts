import type { FieldInputTypes, FieldOutputTypes } from '../prisma/contract.d.js';
import type { db } from '../prisma/db.js';

/** Prisma 8 ORM 实例类型（db.orm 与事务 tx.orm 类型一致） */
export type Orm = typeof db.orm;

/** 契约中定义的模型名 */
export type ModelName = keyof FieldOutputTypes['unbound'];

/** 模型标量字段行类型（不含关联字段） */
export type Row<N extends ModelName> = FieldOutputTypes['unbound'][N] & {};

/** 模型写入数据；默认值由数据库契约补全 */
export type CreateData<N extends ModelName> = Partial<FieldInputTypes['unbound'][N] & {}>;
export type UpdateData<N extends ModelName> = CreateData<N>;

/** where 回调里的字段表达式 */
export interface FieldExpr<V> {
	eq(value: V): unknown;
	neq(value: V): unknown;
	lt(value: V): unknown;
	lte(value: V): unknown;
	gt(value: V): unknown;
	gte(value: V): unknown;
	like(value: string): unknown;
	in(values: readonly V[]): unknown;
	isNull(): unknown;
	isNotNull(): unknown;
}

export type WherePredicate<N extends ModelName> = (
	row: { id: FieldExpr<number> } & { [K in keyof Row<N>]: FieldExpr<Row<N>[K]> }
) => unknown;

/** 基础仓储使用的最小查询构建器契约，具体实现由 Prisma 8 提供 */
export interface ModelQuery<N extends ModelName> {
	where(predicate: WherePredicate<N>): ModelQuery<N>;
	orderBy(order: unknown): ModelQuery<N>;
	limit(n: number): ModelQuery<N>;
	offset(n: number): ModelQuery<N>;
	all(): Promise<Row<N>[]>;
	first(): Promise<Row<N> | null>;
	create(data: CreateData<N>): Promise<Row<N>>;
	updateFirst(data: UpdateData<N>): Promise<Row<N> | null>;
	updateAll(data: UpdateData<N>): Promise<unknown>;
	deleteFirst(): Promise<Row<N> | null>;
	deleteAll(): Promise<unknown>;
	aggregate(fn: (a: { count(): number }) => { count: number }): Promise<{ count: number }>;
}

/** 将用户关键词转换为 LIKE 模式 */
export function likePattern(keyword: string): string {
	return `%${keyword}%`;
}
