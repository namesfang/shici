import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';

export class PasswordResetTokenRepository extends BaseRepository<
	'PasswordResetToken',
	typeof db.orm.PasswordResetToken
> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.PasswordResetToken);
	}

	findByTokenHash(tokenHash: string) {
		return this.query()
			.where((t) => t.tokenHash.eq(tokenHash))
			.first();
	}

	/** 用户最近一次签发的重置记录（含已使用），用于发送冷却判断 */
	findLatestByUserId(userId: number) {
		return this.query()
			.where((t) => t.userId.eq(userId))
			.orderBy((t) => t.id.desc())
			.first();
	}

	deleteByUserId(userId: number) {
		return this.deleteWhere((t) => t.userId.eq(userId));
	}

	markUsed(id: number) {
		return this.updateById(id, { used: true, usedAt: new Date() });
	}
}
