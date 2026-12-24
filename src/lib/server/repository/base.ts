import type {
	CreateData,
	ModelName,
	ModelQuery,
	Orm,
	Row,
	UpdateData,
	WherePredicate
} from './types.js';

/**
 * 所有模型仓储的基类：统一封装通用 CRUD 与计数，
 * 并保留 query() 暴露完整类型的 Prisma 8 查询构建器以支撑复杂查询。
 */
export class BaseRepository<N extends ModelName, TModel extends Orm[N] = Orm[N]> {
	constructor(
		protected readonly orm: Orm,
		protected readonly model: TModel
	) {}

	/** 原始查询入口，仅供 repository 内部或复杂关联查询使用 */
	query(): TModel {
		return this.model;
	}

	protected q(): ModelQuery<N> {
		return this.model as unknown as ModelQuery<N>;
	}

	findById(id: number): Promise<Row<N> | null> {
		return this.q()
			.where((row) => row.id.eq(id))
			.first();
	}

	existsById(id: number): Promise<boolean> {
		return this.findById(id).then((row) => row !== null);
	}

	all(): Promise<Row<N>[]> {
		return this.q().all();
	}

	count(): Promise<number> {
		return this.q()
			.aggregate((a) => ({ count: a.count() }))
			.then((r) => r.count);
	}

	countWhere(predicate: WherePredicate<N>): Promise<number> {
		return this.q()
			.where(predicate)
			.aggregate((a) => ({ count: a.count() }))
			.then((r) => r.count);
	}

	create(data: CreateData<N>): Promise<Row<N>> {
		return this.q().create(data);
	}

	updateById(id: number, data: UpdateData<N>): Promise<Row<N> | null> {
		return this.q()
			.where((row) => row.id.eq(id))
			.updateFirst(data);
	}

	deleteById(id: number): Promise<Row<N> | null> {
		return this.q()
			.where((row) => row.id.eq(id))
			.deleteFirst();
	}

	async deleteWhere(predicate: WherePredicate<N>): Promise<void> {
		await this.q().where(predicate).deleteAll();
	}
}
