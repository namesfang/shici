import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';
import { ConfigurationRepository, repositories, type Repositories } from './repository/index.js';

export const SESSION_COOKIE = 'shici_session';
const SESSION_TTL = 60 * 60 * 24 * 7; // 7 天

export interface SessionUser {
	id: number;
	name: string;
	nick: string;
	disabled: boolean;
	groupId: number | null;
	isSuperAdmin: boolean;
}

function secret(): string {
	return process.env['SESSION_SECRET'] || `shici-session::${process.env['DATABASE_URL'] ?? 'dev'}`;
}

/** 站点级 HMAC，供会话签名、验证码挑战、注册失败状态共用 */
export function hmac(data: string): string {
	return createHmac('sha256', secret()).update(data).digest('base64url');
}

function sign(payload: string): string {
	return hmac(payload);
}

export function hashPassword(password: string): string {
	return bcrypt.hashSync(password, 10);
}

/** 写入或更新用户的密码哈希（user_credential 与 user 一对一） */
export async function setCredentialHash(userId: number, hash: string): Promise<void> {
	await repositories.userCredential.upsertHash(userId, hash);
}

function createSessionToken(userId: number): string {
	const payload = Buffer.from(
		JSON.stringify({ uid: userId, exp: Math.floor(Date.now() / 1000) + SESSION_TTL }),
		'utf8'
	).toString('base64url');
	return `${payload}.${sign(payload)}`;
}

function parseSessionToken(token: string | undefined): number | null {
	if (!token) return null;
	const [payload, signature] = token.split('.');
	if (!payload || !signature) return null;

	const expected = Buffer.from(sign(payload));
	const actual = Buffer.from(signature);
	if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

	try {
		const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
			uid?: unknown;
			exp?: unknown;
		};
		if (typeof data.uid !== 'number' || typeof data.exp !== 'number') return null;
		if (data.exp < Math.floor(Date.now() / 1000)) return null;
		return data.uid;
	} catch {
		return null;
	}
}

export function setSessionCookie(cookies: Cookies, userId: number): void {
	cookies.set(SESSION_COOKIE, createSessionToken(userId), {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env['NODE_ENV'] === 'production',
		maxAge: SESSION_TTL
	});
}

function positiveInt(value: unknown): number | null {
	if (typeof value === 'number') return Number.isInteger(value) && value > 0 ? value : null;
	if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
		const n = Number(value.trim());
		return n > 0 ? n : null;
	}
	return null;
}

/** 解析 configuration.value 中的分组 ID（兼容 JSON 数字/字符串及对象写法） */
export function parseGroupId(raw: string | null | undefined): number | null {
	if (!raw) return null;
	try {
		const parsed: unknown = JSON.parse(raw);
		const direct = positiveInt(parsed);
		if (direct !== null) return direct;
		if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
			const obj = parsed as Record<string, unknown>;
			const data = obj['data'];
			const candidates: unknown[] = [];
			if (data && typeof data === 'object' && !Array.isArray(data)) {
				const d = data as Record<string, unknown>;
				candidates.push(d['group_id'], d['groupId'], d['admin_group_id'], d['default_group_id']);
			}
			candidates.push(
				obj['group_id'],
				obj['groupId'],
				obj['admin_group_id'],
				obj['default_group_id'],
				obj['value']
			);
			for (const candidate of candidates) {
				const id = positiveInt(candidate);
				if (id !== null) return id;
			}
		}
	} catch {
		return positiveInt(raw);
	}
	return null;
}

/** 解析 configuration.value 中的管理员组 ID */
export function parseAdminGroupId(raw: string | null | undefined): number | null {
	return parseGroupId(raw);
}

/**
 * 用户自主注册时的默认分组：读取启用的配置项 default_group_id。
 * 未配置、已禁用或对应分组不存在时返回 null（注册用户不归属任何分组）。
 */
export async function resolveDefaultGroupId(
	repos: Repositories = repositories
): Promise<number | null> {
	const config = await repos.configuration.findEnabledValueByKey(
		ConfigurationRepository.DEFAULT_GROUP_CONFIG_KEY
	);
	const groupId = parseGroupId(config?.value);
	if (groupId === null) return null;
	const group = await repos.userGroup.findById(groupId);
	return group ? groupId : null;
}

export async function getSessionUser(cookies: Cookies): Promise<SessionUser | null> {
	const userId = parseSessionToken(cookies.get(SESSION_COOKIE));
	if (!userId) return null;

	const user = await repositories.user.findSessionUserById(userId);
	if (!user || user.disabled) return null;

	let isSuperAdmin = false;
	if (user.groupId !== null) {
		const config = await repositories.configuration.findEnabledValueByKey(
			ConfigurationRepository.ADMIN_GROUP_CONFIG_KEY
		);
		const adminGroupId = parseAdminGroupId(config?.value);
		isSuperAdmin = adminGroupId !== null && user.groupId === adminGroupId;
	}

	return {
		id: user.id,
		name: user.name,
		nick: user.nick ?? '',
		disabled: user.disabled,
		groupId: user.groupId,
		isSuperAdmin
	};
}
