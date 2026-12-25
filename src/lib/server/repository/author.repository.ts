import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';
import { likePattern } from './types.js';

export interface AuthorPageQuery {
	keyword?: string;
	dynastyId?: number;
	page: number;
	size: number;
}

export class AuthorRepository extends BaseRepository<'Author', typeof db.orm.Author> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.Author);
	}

	listOrdered() {
		return this.query()
			.orderBy((a) => a.id.asc())
			.all();
	}

	findWithDynasty(authorId: number) {
		return this.query()
			.where((a) => a.id.eq(authorId))
			.include('dynasty', (d) => d)
			.first();
	}

	searchByName(keyword: string) {
		return this.query()
			.where((a) => a.fullname.like(likePattern(keyword)))
			.orderBy((a) => a.id.asc())
			.all();
	}

	listByIds(ids: number[]) {
		return this.query()
			.where((a) => a.id.in(ids))
			.all();
	}

	listNameByIds(ids: number[]) {
		return this.query()
			.where((a) => a.id.in(ids))
			.select('id', 'fullname')
			.all();
	}

	/** 站点地图分片：按 id 升序分页返回生成 URL 与 lastmod 所需字段 */
	listSitemapEntries(offset: number, limit: number) {
		return this.query()
			.orderBy((a) => a.id.asc())
			.select('id', 'createdAt', 'updatedAt')
			.limit(limit)
			.offset(offset)
			.all();
	}

	searchNames(pattern: string, limit = 300) {
		return this.query()
			.where((a) => a.fullname.like(pattern))
			.select('id', 'fullname')
			.limit(limit)
			.all();
	}

	countByDynastyId(dynastyId: number): Promise<number> {
		return this.countWhere((a) => a.dynastyId.eq(dynastyId));
	}

	countGroupedByDynasty() {
		return this.query()
			.groupBy('dynastyId')
			.aggregate((a) => ({ count: a.count() }));
	}

	async listPage({ keyword, dynastyId = 0, page, size }: AuthorPageQuery) {
		let base = this.query().orderBy((a) => a.id.asc());
		if (keyword) base = base.where((a) => a.fullname.like(likePattern(keyword)));
		if (dynastyId > 0) base = base.where((a) => a.dynastyId.eq(dynastyId));

		const [total, items] = await Promise.all([
			base.aggregate((a) => ({ count: a.count() })),
			base
				.limit(size)
				.offset((page - 1) * size)
				.all()
		]);
		return { total: total.count, items };
	}
}
