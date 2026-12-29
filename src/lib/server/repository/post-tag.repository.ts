import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';

export class PostTagRepository extends BaseRepository<'PostTag', typeof db.orm.PostTag> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.PostTag);
	}

	deleteByPostId(postId: number): Promise<void> {
		return this.deleteWhere((pt) => pt.postId.eq(postId));
	}

	deleteByTagId(tagId: number): Promise<void> {
		return this.deleteWhere((pt) => pt.tagId.eq(tagId));
	}

	listByPostId(postId: number) {
		return this.query()
			.where((pt) => pt.postId.eq(postId))
			.all();
	}
}
