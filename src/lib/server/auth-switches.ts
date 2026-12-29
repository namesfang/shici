import { parseConfigSwitch } from '../components/(adm)/config-param.js';
import { repositories } from './repository/index.js';

function parseFlag(value: string | undefined | null): boolean | null {
	if (!value) return null;
	const text = value.trim();
	if (/^(false|0|no|off)$/i.test(text)) return false;
	if (/^(true|1|yes|on)$/i.test(text)) return true;
	try {
		const parsed = JSON.parse(text) as { data?: Record<string, unknown>; signup_enable?: unknown };
		const flag = parsed.data?.['signup_enable'] ?? parsed.signup_enable;
		if (typeof flag === 'boolean') return flag;
		if (typeof flag === 'string') return parseFlag(flag);
	} catch {
		// 非 JSON 配置值，忽略
	}
	return null;
}

/**
 * 注册开关：优先读取 disabled_signup（1 表示禁用），
 * 兼容 allow_signup / signup_enable / account_control 历史配置写法。
 */
export async function signupEnabled(): Promise<boolean> {
	const [disabled, allow, flag, control] = await Promise.all([
		repositories.configuration.findEnabledByKey('disabled_signup'),
		repositories.configuration.findEnabledByKey('allow_signup'),
		repositories.configuration.findEnabledByKey('signup_enable'),
		repositories.configuration.findEnabledByKey('account_control')
	]);
	if (disabled) return !parseConfigSwitch(disabled.value, false);
	if (allow) return parseConfigSwitch(allow.value, true);
	return parseFlag(flag?.value) ?? parseFlag(control?.value) ?? true;
}

/**
 * 登录开关：优先读取 disabled_login（1 表示禁用），
 * 兼容 allow_login / account_control 历史配置写法。
 */
export async function loginEnabled(): Promise<boolean> {
	const [disabled, allow, legacyConfig] = await Promise.all([
		repositories.configuration.findEnabledByKey('disabled_login'),
		repositories.configuration.findEnabledByKey('allow_login'),
		repositories.configuration.findEnabledByKey('account_control')
	]);
	if (disabled) return !parseConfigSwitch(disabled.value, false);
	if (allow) return parseConfigSwitch(allow.value, true);
	if (legacyConfig?.value) {
		try {
			const parsed = JSON.parse(legacyConfig.value) as {
				data?: { login_enable?: boolean };
			};
			return parsed.data?.login_enable !== false;
		} catch {
			return true;
		}
	}
	return true;
}
