import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';

export class UserFavoriteRepository extends BaseRepository<
	'UserFavorite',
	typeof db.orm.UserFavorite
> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.UserFavorite);
	}

	countByUserId(userId: number): Promise<number> {
		return this.countWhere((f) => f.userId.eq(userId));
	}

	countByPostId(postId: number): Promise<number> {
		return this.countWhere((f) => f.postId.eq(postId));
	}

	countGroupedByUserId() {
		return this.query()
			.groupBy('userId')
			.aggregate((a) => ({ count: a.count() }));
	}

	findByUserAndPost(userId: number, postId: number) {
		return this.query()
			.where((f) => f.userId.eq(userId))
			.where((f) => f.postId.eq(postId))
			.first();
	}

	async listPageByUserId(userId: number, { page, size }: { page: number; size: number }) {
		const base = this.query()
			.where((f) => f.userId.eq(userId))
			.orderBy((f) => f.createdAt.desc());
		const [total, items] = await Promise.all([
			base.aggregate((a) => ({ count: a.count() })),
			base
				.limit(size)
				.offset((page - 1) * size)
				.all()
		]);
		return { total: total.count, items };
	}

	recentByUserId(userId: number, limit: number) {
		return this.query()
			.where((f) => f.userId.eq(userId))
			.orderBy((f) => f.createdAt.desc())
			.limit(limit)
			.all();
	}

	async deleteOwnedById(id: number, userId: number): Promise<void> {
		await this.query()
			.where((f) => f.id.eq(id))
			.where((f) => f.userId.eq(userId))
			.deleteAll();
	}

	deleteByPostId(postId: number): Promise<void> {
		return this.deleteWhere((f) => f.postId.eq(postId));
	}

	deleteByUserId(userId: number): Promise<void> {
		return this.deleteWhere((f) => f.userId.eq(userId));
	}
}
