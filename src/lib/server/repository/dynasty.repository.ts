import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';
import { likePattern } from './types.js';

export class DynastyRepository extends BaseRepository<'Dynasty', typeof db.orm.Dynasty> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.Dynasty);
	}

	listOrdered() {
		return this.query()
			.orderBy((d) => d.id.asc())
			.all();
	}

	searchByName(keyword: string) {
		return this.query()
			.where((d) => d.name.like(likePattern(keyword)))
			.orderBy((d) => d.id.asc())
			.all();
	}
}
