import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';

export class UserGroupRepository extends BaseRepository<'UserGroup', typeof db.orm.UserGroup> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.UserGroup);
	}

	listOrdered() {
		return this.query()
			.orderBy((g) => g.id.asc())
			.all();
	}

	findByName(name: string) {
		return this.query()
			.where((g) => g.name.eq(name))
			.first();
	}

	findByCode(code: string) {
		return this.query()
			.where((g) => g.code.eq(code))
			.first();
	}

	countUsers(groupId: number): Promise<number> {
		return this.orm.User.where((u) => u.groupId.eq(groupId))
			.aggregate((a) => ({ count: a.count() }))
			.then((r) => r.count);
	}
}
