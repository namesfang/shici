import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';
import { likePattern } from './types.js';

export interface QuotePageQuery {
	keyword?: string;
	status?: '' | '0' | '1';
	page: number;
	size: number;
}

export class QuoteRepository extends BaseRepository<'Quote', typeof db.orm.Quote> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.Quote);
	}

	listOrdered() {
		return this.query()
			.orderBy([(q) => q.weight.desc(), (q) => q.id.asc()])
			.all();
	}

	async listPage({ keyword, status = '', page, size }: QuotePageQuery) {
		let base = this.query().orderBy([(q) => q.weight.desc(), (q) => q.id.asc()]);
		if (status === '0' || status === '1') base = base.where((q) => q.status.eq(Number(status)));
		if (keyword) base = base.where((q) => q.remark.like(likePattern(keyword)));

		const [total, items] = await Promise.all([
			base.aggregate((a) => ({ count: a.count() })),
			base
				.limit(size)
				.offset((page - 1) * size)
				.all()
		]);
		return { total: total.count, items };
	}

	/** 已上架名句，按权重倒序取前 limit 条 */
	listActive(limit: number) {
		return this.query()
			.where((q) => q.status.eq(1))
			.orderBy([(q) => q.weight.desc(), (q) => q.id.asc()])
			.limit(limit)
			.all();
	}

	countByStartId(id: number): Promise<number> {
		return this.countWhere((q) => q.startId.eq(id));
	}

	countByEndId(id: number): Promise<number> {
		return this.countWhere((q) => q.endId.eq(id));
	}

	/** 名句引用的诗句 ID 区间是否被引用 */
	async isReferencedByContent(id: number): Promise<boolean> {
		const [starts, ends] = await Promise.all([this.countByStartId(id), this.countByEndId(id)]);
		return starts + ends > 0;
	}
}
