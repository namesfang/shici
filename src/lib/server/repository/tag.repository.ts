import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';

export class TagRepository extends BaseRepository<'Tag', typeof db.orm.Tag> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.Tag);
	}

	findByName(name: string) {
		return this.query()
			.where((t) => t.name.eq(name))
			.first();
	}

	findBySlug(slug: string) {
		return this.query()
			.where((t) => t.slug.eq(slug))
			.first();
	}
}
