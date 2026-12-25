import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';

export class MenuRepository extends BaseRepository<'Menu', typeof db.orm.Menu> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.Menu);
	}

	listOrdered() {
		return this.query()
			.orderBy([(m) => m.orderNumber.asc(), (m) => m.id.asc()])
			.all();
	}

	countByParentId(parentId: number): Promise<number> {
		return this.countWhere((m) => m.parentId.eq(parentId));
	}
}
