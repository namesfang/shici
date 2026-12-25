import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';

/** 收藏类型：1 诗人 */
export const COLLECTION_TYPE_AUTHOR = 1;
/** 收藏类型：2 诗词 */
export const COLLECTION_TYPE_POST = 2;

/** 字典 collection_options 的 value 映射为收藏类型（content=诗词，author=作者） */
export function collectionTypeFromOption(value: string): number | null {
	const normalized = value.trim().toLowerCase();
	if (normalized === 'content' || normalized === 'post') return COLLECTION_TYPE_POST;
	if (normalized === 'author') return COLLECTION_TYPE_AUTHOR;
	const numeric = Number(normalized);
	if (numeric === COLLECTION_TYPE_AUTHOR || numeric === COLLECTION_TYPE_POST) return numeric;
	return null;
}

export class UserCollectionRepository extends BaseRepository<
	'UserCollection',
	typeof db.orm.UserCollection
> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.UserCollection);
	}

	countByUserId(userId: number): Promise<number> {
		return this.countWhere((c) => c.userId.eq(userId));
	}

	countByLink(linkId: number, type: number): Promise<number> {
		return this.query()
			.where((c) => c.type.eq(type))
			.where((c) => c.linkId.eq(linkId))
			.aggregate((a) => ({ count: a.count() }))
			.then((r) => r.count);
	}

	countByPostId(postId: number): Promise<number> {
		return this.countByLink(postId, COLLECTION_TYPE_POST);
	}

	countByAuthorId(authorId: number): Promise<number> {
		return this.countByLink(authorId, COLLECTION_TYPE_AUTHOR);
	}

	countGroupedByUserId() {
		return this.query()
			.groupBy('userId')
			.aggregate((a) => ({ count: a.count() }));
	}

	findByUserAndLink(userId: number, type: number, linkId: number) {
		return this.query()
			.where((c) => c.userId.eq(userId))
			.where((c) => c.type.eq(type))
			.where((c) => c.linkId.eq(linkId))
			.first();
	}

	findByUserAndPost(userId: number, postId: number) {
		return this.findByUserAndLink(userId, COLLECTION_TYPE_POST, postId);
	}

	findByUserAndAuthor(userId: number, authorId: number) {
		return this.findByUserAndLink(userId, COLLECTION_TYPE_AUTHOR, authorId);
	}

	async listPageByUserId(
		userId: number,
		{ page, size, type }: { page: number; size: number; type?: number }
	) {
		let base = this.query().where((c) => c.userId.eq(userId));
		if (type !== undefined) base = base.where((c) => c.type.eq(type));
		base = base.orderBy((c) => c.createdAt.desc());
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
			.where((c) => c.userId.eq(userId))
			.orderBy((c) => c.createdAt.desc())
			.limit(limit)
			.all();
	}

	async deleteOwnedById(id: number, userId: number): Promise<void> {
		await this.query()
			.where((c) => c.id.eq(id))
			.where((c) => c.userId.eq(userId))
			.deleteAll();
	}

	async deleteByLink(linkId: number, type: number): Promise<void> {
		await this.query()
			.where((c) => c.type.eq(type))
			.where((c) => c.linkId.eq(linkId))
			.deleteAll();
	}

	deleteByPostId(postId: number): Promise<void> {
		return this.deleteByLink(postId, COLLECTION_TYPE_POST);
	}

	deleteByAuthorId(authorId: number): Promise<void> {
		return this.deleteByLink(authorId, COLLECTION_TYPE_AUTHOR);
	}

	deleteByUserId(userId: number): Promise<void> {
		return this.deleteWhere((c) => c.userId.eq(userId));
	}
}
