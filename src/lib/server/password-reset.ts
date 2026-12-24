import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { hashPassword } from './auth.js';
import { isValidEmail, normalizeEmail } from './mail.js';
import { repositories, transaction } from './repository/index.js';

/** 重置凭据有效期配置键（单位：小时），未配置或非法时回退 24 小时 */
export const RESET_TTL_CONFIG_KEY = 'password_reset_ttl_hours';
export const DEFAULT_RESET_TTL_HOURS = 24;
export const RESET_CODE_LENGTH = 6;
/** 同一账号两次发送重置邮件的冷却时间 */
export const RESET_RESEND_COOLDOWN_MS = 60 * 1000;
/** 6 位验证码允许的最大错误次数，超过后凭据作废 */
export const RESET_MAX_ATTEMPTS = 5;

export const INVALID_RESET_LINK_MESSAGE = '重置链接无效或已过期，请重新申请';
export const INVALID_RESET_CODE_MESSAGE = '验证码不正确或已过期，请重新获取';

export interface ResetSecrets {
	token: string;
	code: string;
	tokenHash: string;
	codeHash: string;
}

export type IssueResetResult =
	| { ok: true; token: string; code: string; ttlHours: number }
	| { ok: false; reason: 'disabled' | 'no-email' | 'throttled' };

export type ResetResult = { ok: true } | { ok: false; message: string };

function toPositiveNumber(value: unknown): number | null {
	if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
	if (typeof value === 'string' && value.trim() !== '') {
		const n = Number(value.trim());
		return Number.isFinite(n) && n > 0 ? n : null;
	}
	return null;
}

/**
 * 解析配置项 password_reset_ttl_hours 的值（configuration.value 为 JSON 字符串）。
 * 兼容 24 / "24" / {"data":24} / {"data":{"hours":24}} / {"hours":24} / {"ttl_hours":24} 等写法。
 */
export function parseResetTtlHours(raw: string | null | undefined): number {
	if (!raw) return DEFAULT_RESET_TTL_HOURS;
	let parsed: unknown = raw;
	try {
		parsed = JSON.parse(raw);
	} catch {
		// 非 JSON 时按原始文本继续尝试
	}
	const candidates: unknown[] = [parsed];
	if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
		const obj = parsed as Record<string, unknown>;
		candidates.push(obj['hours'], obj['ttl_hours'], obj['ttl'], obj['value']);
		const data = obj['data'];
		if (data && typeof data === 'object' && !Array.isArray(data)) {
			const d = data as Record<string, unknown>;
			candidates.push(d['hours'], d['ttl_hours'], d['ttl'], d['value']);
		} else {
			candidates.push(data);
		}
	}
	for (const candidate of candidates) {
		const hours = toPositiveNumber(candidate);
		if (hours !== null) return Math.min(hours, 24 * 30);
	}
	return DEFAULT_RESET_TTL_HOURS;
}

export async function getResetTtlHours(): Promise<number> {
	const config = await repositories.configuration.findEnabledByKey(RESET_TTL_CONFIG_KEY);
	return parseResetTtlHours(config?.value);
}

export function hashResetSecret(secret: string): string {
	return createHash('sha256').update(secret).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
	const x = Buffer.from(a);
	const y = Buffer.from(b);
	return x.length === y.length && timingSafeEqual(x, y);
}

/** 生成一次性重置链接令牌与 6 位数字验证码（只返回哈希入库） */
export function generateResetSecrets(): ResetSecrets {
	const token = randomBytes(32).toString('base64url');
	const code = String(randomInt(0, 10 ** RESET_CODE_LENGTH)).padStart(RESET_CODE_LENGTH, '0');
	return {
		token,
		code,
		tokenHash: hashResetSecret(token),
		codeHash: hashResetSecret(code)
	};
}

/** 为账号签发重置凭据；同账号 60 秒内重复申请会被节流，旧凭据全部作废 */
export async function issuePasswordReset(user: {
	id: number;
	name: string;
	email: string;
	disabled: boolean;
}): Promise<IssueResetResult> {
	if (user.disabled) return { ok: false, reason: 'disabled' };
	if (!isValidEmail(user.email)) return { ok: false, reason: 'no-email' };

	const latest = await repositories.passwordResetToken.findLatestByUserId(user.id);
	if (latest && Date.now() - new Date(latest.createdAt).getTime() < RESET_RESEND_COOLDOWN_MS) {
		return { ok: false, reason: 'throttled' };
	}

	const ttlHours = await getResetTtlHours();
	const { token, code, tokenHash, codeHash } = generateResetSecrets();
	await repositories.passwordResetToken.deleteByUserId(user.id);
	await repositories.passwordResetToken.create({
		userId: user.id,
		tokenHash,
		codeHash,
		expiresAt: new Date(Date.now() + ttlHours * 60 * 60 * 1000)
	});
	return { ok: true, token, code, ttlHours };
}

/** 通过邮件里的一次性链接重置密码 */
export async function resetPasswordByToken(
	token: string,
	newPassword: string
): Promise<ResetResult> {
	if (!token || token.length > 200) return { ok: false, message: INVALID_RESET_LINK_MESSAGE };
	const row = await repositories.passwordResetToken.findByTokenHash(hashResetSecret(token));
	if (!row || row.used || new Date(row.expiresAt).getTime() <= Date.now()) {
		return { ok: false, message: INVALID_RESET_LINK_MESSAGE };
	}

	const passwordHash = hashPassword(newPassword);
	const ok = await transaction(async (tx) => {
		const user = await tx.user
			.query()
			.where((u) => u.id.eq(row.userId))
			.select('id', 'disabled')
			.first();
		if (!user || user.disabled) return false;
		await tx.userCredential.upsertHash(row.userId, passwordHash);
		await tx.passwordResetToken.markUsed(row.id);
		return true;
	});
	if (!ok) return { ok: false, message: INVALID_RESET_LINK_MESSAGE };
	return { ok: true };
}

/** 通过 6 位验证码直接重置密码 */
export async function resetPasswordByCode(
	emailInput: string,
	codeInput: string,
	newPassword: string
): Promise<ResetResult> {
	const email = normalizeEmail(emailInput);
	const code = codeInput.trim();
	if (!isValidEmail(email) || !new RegExp(`^\\d{${RESET_CODE_LENGTH}}$`).test(code)) {
		return { ok: false, message: INVALID_RESET_CODE_MESSAGE };
	}
	const user = await repositories.user.findAuthByEmail(email);
	if (!user || user.disabled) return { ok: false, message: INVALID_RESET_CODE_MESSAGE };

	const row = await repositories.passwordResetToken.findLatestUnusedByUserId(user.id);
	if (
		!row ||
		new Date(row.expiresAt).getTime() <= Date.now() ||
		row.attempts >= RESET_MAX_ATTEMPTS
	) {
		return { ok: false, message: INVALID_RESET_CODE_MESSAGE };
	}
	if (!safeEqual(hashResetSecret(code), row.codeHash)) {
		await repositories.passwordResetToken.incrementAttempts(row.id);
		return { ok: false, message: INVALID_RESET_CODE_MESSAGE };
	}

	const passwordHash = hashPassword(newPassword);
	await transaction(async (tx) => {
		await tx.userCredential.upsertHash(user.id, passwordHash);
		await tx.passwordResetToken.markUsed(row.id);
	});
	return { ok: true };
}
