import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';
import { likePattern } from './types.js';

export class DictRepository extends BaseRepository<'Dict', typeof db.orm.Dict> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.Dict);
	}

	listOrdered(keyword?: string) {
		let base = this.query().orderBy([
			(d) => d.key.asc(),
			(d) => d.orderNumber.asc(),
			(d) => d.id.asc()
		]);
		if (keyword) base = base.where((d) => d.key.like(likePattern(keyword)));
		return base.all();
	}

	/** 前台可见字典项（未禁用、非涉密） */
	listPublic() {
		return this.query()
			.where((d) => d.disabled.eq(false))
			.where((d) => d.isClassified.eq(false))
			.orderBy([(d) => d.key.asc(), (d) => d.orderNumber.asc()])
			.all();
	}

	listEnabledByKey(key: string) {
		return this.query()
			.where((d) => d.key.eq(key))
			.where((d) => d.disabled.eq(false))
			.where((d) => d.isClassified.eq(false))
			.orderBy([(d) => d.orderNumber.asc(), (d) => d.id.asc()])
			.all();
	}

	countByParentId(parentId: number): Promise<number> {
		return this.countWhere((d) => d.parentId.eq(parentId));
	}
}
