import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';
import { likePattern } from './types.js';

export interface ContentPageQuery {
	keyword?: string;
	postId?: number;
	page: number;
	size: number;
}

export class ContentRepository extends BaseRepository<'Content', typeof db.orm.Content> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.Content);
	}

	listByPostId(postId: number) {
		return this.query()
			.where((c) => c.postId.eq(postId))
			.orderBy((c) => c.id.asc())
			.all();
	}

	listByPostIds(postIds: number[]) {
		return this.query()
			.where((c) => c.postId.in(postIds))
			.orderBy((c) => c.id.asc())
			.all();
	}

	listByIds(ids: number[]) {
		return this.query()
			.where((c) => c.id.in(ids))
			.orderBy((c) => c.id.asc())
			.all();
	}

	listByRange(minId: number, maxId: number) {
		return this.query()
			.where((c) => c.id.gte(minId))
			.where((c) => c.id.lte(maxId))
			.all();
	}

	countByPostId(postId: number): Promise<number> {
		return this.countWhere((c) => c.postId.eq(postId));
	}

	countGroupedByPostId() {
		return this.query()
			.groupBy('postId')
			.aggregate((a) => ({ count: a.count() }));
	}

	searchByContent(pattern: string, limit = 5000) {
		return this.query()
			.where((c) => c.content.like(pattern))
			.select('postId', 'content')
			.limit(limit)
			.all();
	}

	async listPage({ keyword, postId = 0, page, size }: ContentPageQuery) {
		let base = this.query().orderBy((c) => c.id.asc());
		if (postId > 0) base = base.where((c) => c.postId.eq(postId));
		if (keyword) base = base.where((c) => c.content.like(likePattern(keyword)));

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
