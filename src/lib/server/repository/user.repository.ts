import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';
import { likePattern } from './types.js';

export interface UserPageQuery {
	keyword?: string;
	page: number;
	size: number;
}

export class UserRepository extends BaseRepository<'User', typeof db.orm.User> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.User);
	}

	findByName(name: string) {
		return this.query()
			.where((u) => u.name.eq(name))
			.first();
	}

	findLoginByName(name: string) {
		return this.query()
			.where((u) => u.name.eq(name))
			.select('id', 'name', 'disabled', 'groupId')
			.first();
	}

	findSessionUserById(userId: number) {
		return this.query()
			.where((u) => u.id.eq(userId))
			.select('id', 'name', 'nick', 'disabled', 'groupId')
			.first();
	}

	/** 仅取个人资料所需字段，避免读取历史库中无法解码的 created_at */
	findProfileById(userId: number) {
		return this.query()
			.where((u) => u.id.eq(userId))
			.select('name', 'nick', 'email')
			.first();
	}

	/**
	 * 更新个人资料；只取受影响行数而非更新后的整行，
	 * 避免 Prisma 回读历史库中文本格式的 created_at 时解码失败。
	 */
	async updateProfileById(userId: number, data: { nick: string; email: string }): Promise<void> {
		await this.query()
			.where((u) => u.id.eq(userId))
			.updateAndCount(data);
	}

	findIdByName(name: string) {
		return this.query()
			.where((u) => u.name.eq(name))
			.select('id')
			.first();
	}

	/** 仅取密码找回所需字段，避免读取历史库中无法解码的 created_at */
	findAuthByEmail(email: string) {
		return this.query()
			.where((u) => u.email.eq(email))
			.select('id', 'name', 'email', 'disabled')
			.first();
	}

	findIdByEmail(email: string) {
		return this.query()
			.where((u) => u.email.eq(email))
			.select('id')
			.first();
	}

	listNameByIds(ids: number[]) {
		return this.query()
			.where((u) => u.id.in(ids))
			.select('id', 'name')
			.all();
	}

	countByGroupId(groupId: number): Promise<number> {
		return this.countWhere((u) => u.groupId.eq(groupId));
	}

	async listPage({ keyword, page, size }: UserPageQuery) {
		let base = this.query().orderBy((u) => u.id.asc());
		if (keyword) base = base.where((u) => u.name.like(likePattern(keyword)));

		const [total, items] = await Promise.all([
			base.aggregate((a) => ({ count: a.count() })),
			base
				.limit(size)
				.offset((page - 1) * size)
				.all()
		]);
		return { total: total.count, items };
	}

	/** 删除用户及其收藏、凭据，并解除纠错归属 */
	async deleteWithRelations(id: number): Promise<void> {
		await this.orm.UserCollection.where((c) => c.userId.eq(id)).deleteAll();
		await this.orm.UserCredential.where((c) => c.userId.eq(id)).deleteAll();
		await this.orm.Correction.where((c) => c.userId.eq(id)).updateAll({ userId: null });
		await this.deleteById(id);
	}
}
