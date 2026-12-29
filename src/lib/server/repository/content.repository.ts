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

	/** 批量获取多首诗词的诗句 ID 与文本（仅返回 id/content） */
	listTextByPostIds(postIds: number[]) {
		return this.query()
			.where((c) => c.postId.in(postIds))
			.select('id', 'content')
			.all();
	}

	/** 按给定顺序批量创建同一诗词下的诗句，每条文本对应一条记录 */
	async createMany(postId: number, contents: string[]) {
		const created = [];
		for (const content of contents) {
			created.push(await this.query().create({ postId, content }));
		}
		return created;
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
