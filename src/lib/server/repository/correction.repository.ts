import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';
import { likePattern } from './types.js';

export interface CorrectionPageQuery {
	status?: '0' | '1' | '';
	keyword?: string;
	userId?: number;
	page: number;
	size: number;
}

export class CorrectionRepository extends BaseRepository<'Correction', typeof db.orm.Correction> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.Correction);
	}

	countPending(): Promise<number> {
		return this.countWhere((c) => c.processed.eq(false));
	}

	countByUserId(userId: number): Promise<number> {
		return this.countWhere((c) => c.userId.eq(userId));
	}

	countPendingByUserId(userId: number): Promise<number> {
		return this.query()
			.where((c) => c.userId.eq(userId))
			.where((c) => c.processed.eq(false))
			.aggregate((a) => ({ count: a.count() }))
			.then((r) => r.count);
	}

	countByPostId(postId: number): Promise<number> {
		return this.countWhere((c) => c.postId.eq(postId));
	}

	countGroupedByUserId() {
		return this.query()
			.groupBy('userId')
			.aggregate((a) => ({ count: a.count() }));
	}

	recentPending(limit: number) {
		return this.query()
			.where((c) => c.processed.eq(false))
			.orderBy((c) => c.createdAt.desc())
			.limit(limit)
			.all();
	}

	recentByUserId(userId: number, limit: number) {
		return this.query()
			.where((c) => c.userId.eq(userId))
			.orderBy((c) => c.createdAt.desc())
			.limit(limit)
			.all();
	}

	findOwnedById(id: number, userId: number) {
		return this.query()
			.where((c) => c.id.eq(id))
			.where((c) => c.userId.eq(userId))
			.first();
	}

	async listPage({ status, keyword, userId, page, size }: CorrectionPageQuery) {
		let base = this.query().orderBy((c) => c.createdAt.desc());
		if (userId !== undefined) base = base.where((c) => c.userId.eq(userId));
		if (status === '0') base = base.where((c) => c.processed.eq(false));
		if (status === '1') base = base.where((c) => c.processed.eq(true));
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

	markProcessed(id: number, processed: boolean) {
		return this.updateById(id, { processed, processedAt: processed ? new Date() : null });
	}

	async clearUser(userId: number): Promise<void> {
		await this.query()
			.where((c) => c.userId.eq(userId))
			.updateAll({ userId: null });
	}

	deleteByPostId(postId: number): Promise<void> {
		return this.deleteWhere((c) => c.postId.eq(postId));
	}
}
