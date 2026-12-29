import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';

export class ConfigurationRepository extends BaseRepository<
	'Configuration',
	typeof db.orm.Configuration
> {
	/**
	 * 管理员组配置键：configuration.value 存管理员 user_group.id。
	 * 支持 JSON 数字/字符串（如 1 或 "1"），也兼容 {"data":{"group_id":1}} 等对象写法。
	 * 建议该配置项勾选「涉密」，避免随前台 control 下发。
	 */
	static readonly ADMIN_GROUP_CONFIG_KEY = 'admin_group_id';

	/**
	 * 自主注册默认分组配置键：configuration.value 存 user_group.id。
	 * 解析规则与 admin_group_id 相同；建议勾选「涉密」。
	 */
	static readonly DEFAULT_GROUP_CONFIG_KEY = 'default_group_id';

	constructor(orm: Orm = db.orm) {
		super(orm, orm.Configuration);
	}

	listOrdered() {
		return this.query()
			.orderBy([(c) => c.orderNumber.asc(), (c) => c.id.asc()])
			.all();
	}

	/** 前台可见配置项（未禁用、非涉密） */
	listPublic() {
		return this.query()
			.where((c) => c.disabled.eq(false))
			.where((c) => c.isClassified.eq(false))
			.orderBy([(c) => c.orderNumber.asc(), (c) => c.id.asc()])
			.all();
	}

	listEnabled() {
		return this.query()
			.where((c) => c.disabled.eq(false))
			.all();
	}

	findByKey(key: string) {
		return this.query()
			.where((c) => c.key.eq(key))
			.first();
	}

	findEnabledByKey(key: string) {
		return this.query()
			.where((c) => c.key.eq(key))
			.where((c) => c.disabled.eq(false))
			.first();
	}

	findEnabledValueByKey(key: string) {
		return this.query()
			.where((c) => c.key.eq(key))
			.where((c) => c.disabled.eq(false))
			.select('value')
			.first();
	}

	countByParentId(parentId: number): Promise<number> {
		return this.countWhere((c) => c.parentId.eq(parentId));
	}

	updateValueById(id: number, value: string) {
		return this.updateById(id, { value });
	}
}
