import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';

export class DonationRepository extends BaseRepository<'Donation', typeof db.orm.Donation> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.Donation);
	}

	/** 全部捐赠记录：按 id 倒序（最新登记在前） */
	listLatest() {
		return this.query()
			.orderBy((d) => d.id.desc())
			.all();
	}
}
