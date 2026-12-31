import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { TITLE } from '$app/env/public';
import { hashPassword, parseAdminGroupId, setSessionCookie } from '#lib/server/auth.js';
import { parseForm, str } from '#lib/server/form.js';
import {
	ConfigurationRepository,
	repositories,
	transaction
} from '#lib/server/repository/index.js';

const USERNAME_PATTERN = /^[\w\u4e00-\u9fa5.-]{2,32}$/;

const initSchema = z
	.object({
		name: str,
		password: str,
		confirmPassword: str,
		nick: str
	})
	.superRefine((v, ctx) => {
		if (!USERNAME_PATTERN.test(v.name)) {
			ctx.addIssue({
				code: 'custom',
				message: '账号需为 2–32 位中英文、数字、下划线、点或连字符',
				path: ['name']
			});
		}
		if (!v.password) {
			ctx.addIssue({ code: 'custom', message: '请输入密码', path: ['password'] });
		}
		if (v.password !== v.confirmPassword) {
			ctx.addIssue({
				code: 'custom',
				message: '两次输入的密码不一致',
				path: ['confirmPassword']
			});
		}
		if (!v.nick || v.nick.length > 32) {
			ctx.addIssue({ code: 'custom', message: '昵称需为 1–32 位字符', path: ['nick'] });
		}
	});

export const load: PageServerLoad = async () => {
	if ((await repositories.user.count()) > 0) redirect(303, '/');
	return { description: `初始化${TITLE}：创建首位超级管理员账号后即可进入后管端。` };
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		if ((await repositories.user.count()) > 0) redirect(303, '/');

		const parsed = await parseForm(request, initSchema);
		if (!parsed.ok) {
			const name = typeof parsed.raw.name === 'string' ? parsed.raw.name.trim() : '';
			const nick = typeof parsed.raw.nick === 'string' ? parsed.raw.nick.trim() : '';
			return fail(400, { name, nick, message: parsed.message });
		}
		const { name, password, nick } = parsed.data;
		const hash = hashPassword(password);

		const userId = await transaction(async (tx) => {
			// 事务内再次确认用户表为空，避免并发请求重复创建管理员
			if ((await tx.user.count()) > 0) return null;

			const config = await tx.configuration
				.query()
				.where((c) => c.key.eq(ConfigurationRepository.ADMIN_GROUP_CONFIG_KEY))
				.select('id', 'value', 'disabled')
				.first();

			const configuredId = config && !config.disabled ? parseAdminGroupId(config.value) : null;
			let adminGroupId: number | null = null;
			if (configuredId !== null) {
				const group = await tx.userGroup
					.query()
					.where((g) => g.id.eq(configuredId))
					.select('id')
					.first();
				if (group) adminGroupId = configuredId;
			}
			if (adminGroupId === null) {
				const existing =
					(await tx.userGroup
						.query()
						.where((g) => g.name.eq('管理员'))
						.select('id')
						.first()) ??
					(await tx.userGroup
						.query()
						.where((g) => g.code.eq('admin'))
						.select('id')
						.first());
				if (existing) {
					adminGroupId = existing.id;
				} else {
					const group = await tx.userGroup.create({
						name: '管理员',
						code: 'admin',
						remark: '系统超级管理员组'
					});
					adminGroupId = group.id;
				}
			}

			const expectedValue = JSON.stringify({ data: { group_id: adminGroupId } });
			if (config) {
				if (config.value !== expectedValue || config.disabled) {
					await tx.configuration.updateById(config.id, {
						value: expectedValue,
						disabled: false
					});
				}
			} else {
				await tx.configuration.create({
					key: ConfigurationRepository.ADMIN_GROUP_CONFIG_KEY,
					label: '管理员组ID',
					value: expectedValue,
					isClassified: true,
					desc: '初始化时创建的管理员组，组内成员为超级管理员'
				});
			}

			const user = await tx.user.create({ name, nick, groupId: adminGroupId });
			await tx.userCredential.create({ userId: user.id, hash });
			return user.id;
		});

		if (userId === null) redirect(303, '/');
		setSessionCookie(cookies, userId);
		redirect(303, '/adm');
	}
};
