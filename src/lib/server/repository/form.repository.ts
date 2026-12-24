import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';
import { likePattern } from './types.js';

export class FormRepository extends BaseRepository<'Form', typeof db.orm.Form> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.Form);
	}

	listOrdered() {
		return this.query()
			.orderBy((f) => f.id.asc())
			.all();
	}

	searchByName(keyword: string) {
		return this.query()
			.where((f) => f.name.like(likePattern(keyword)))
			.orderBy((f) => f.id.asc())
			.all();
	}
}
