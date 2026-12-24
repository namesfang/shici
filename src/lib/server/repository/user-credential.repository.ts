import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';

export class UserCredentialRepository extends BaseRepository<
	'UserCredential',
	typeof db.orm.UserCredential
> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.UserCredential);
	}

	findByUserId(userId: number) {
		return this.query()
			.where((c) => c.userId.eq(userId))
			.first();
	}

	findHashByUserId(userId: number) {
		return this.query()
			.where((c) => c.userId.eq(userId))
			.select('id', 'hash')
			.first();
	}

	findSelectedHashByUserId(userId: number) {
		return this.query()
			.where((c) => c.userId.eq(userId))
			.select('hash')
			.first();
	}

	/** 写入或更新用户的密码哈希（user_credential 与 user 一对一） */
	async upsertHash(userId: number, hash: string): Promise<void> {
		const existing = await this.query()
			.where((c) => c.userId.eq(userId))
			.select('id')
			.first();
		if (existing) {
			await this.updateById(existing.id, { hash });
		} else {
			await this.create({ userId, hash });
		}
	}

	deleteByUserId(userId: number): Promise<void> {
		return this.deleteWhere((c) => c.userId.eq(userId));
	}
}
