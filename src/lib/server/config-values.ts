import {
	decodeConfigValue,
	encodeConfigValue,
	isConfigValueHidden,
	isSafeInternalPath,
	optionSource,
	parseDefaultPasswordHash,
	type ConfigOption,
	type ConfigParam
} from '../components/(adm)/config-param.js';
import { hashPassword } from './auth.js';
import { repositories } from './repository/index.js';

export const DEFAULT_PASSWORD_CONFIG_KEY = 'default_password';

export interface EncodedConfigInput {
	/** 空值且字段不可回显/需要编码时跳过保存，避免误清空已存储值 */
	skip: boolean;
	stored: string;
	/** 保存成功后是否清空输入框 */
	cleared: boolean;
}

/** 按 param.extra.encoder 转换输入值并去除首尾空白，字符串原样落库不加引号 */
export function encodeConfigInput(param: ConfigParam, raw: string): EncodedConfigInput {
	const hidden = isConfigValueHidden(param);
	const encoder = param.extra?.encoder;
	if (encoder === 'password_hash') {
		if (raw.trim() === '') return { skip: true, stored: '', cleared: true };
		return { skip: false, stored: encodeConfigValue(hashPassword(raw)), cleared: true };
	}
	if (hidden && raw.trim() === '') return { skip: true, stored: '', cleared: true };
	return { skip: false, stored: encodeConfigValue(raw), cleared: hidden };
}

/** 读取默认密码哈希：配置值已由 encoder 转成哈希，直接作为 user_credential.hash 使用 */
export function readDefaultPasswordHash(raw: string | null | undefined): string {
	return parseDefaultPasswordHash(raw);
}

export async function getDefaultPasswordHash(): Promise<string> {
	const config = await repositories.configuration.findEnabledByKey(DEFAULT_PASSWORD_CONFIG_KEY);
	return readDefaultPasswordHash(config?.value);
}

const toText = (v: unknown): string =>
	typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? String(v) : '';

/** 站内接口代理：仅 GET、仅站内路径、返回 [{label,value}] 或 {data:[...]} */
async function fetchApiOptions(path: string, fetchFn: typeof fetch): Promise<ConfigOption[]> {
	if (!isSafeInternalPath(path)) return [];
	try {
		const res = await fetchFn(path, {
			headers: { accept: 'application/json' },
			redirect: 'manual'
		});
		if (!res.ok) return [];
		const body: unknown = await res.json();
		const list = Array.isArray(body)
			? body
			: body && typeof body === 'object' && Array.isArray((body as { data?: unknown }).data)
				? (body as { data: unknown[] }).data
				: [];
		return list
			.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
			.map((item) => ({ label: toText(item.label), value: toText(item.value) }))
			.filter((item) => item.value !== '');
	} catch {
		return [];
	}
}

/**
 * 字典行转配置选项：排除 parent_id 为 null 的顶级分组节点，
 * 仅保留真正的选项项，顺序沿用仓储排序（orderNumber、id 升序）。
 */
export function dictRowsToOptions(rows: readonly DictOptionRow[]): ConfigOption[] {
	return rows
		.filter((row) => row.parentId !== null)
		.map((row) => ({ label: row.label, value: row.value }));
}

export interface DictOptionRow {
	label: string;
	value: string;
	parentId: number | null;
}

export async function resolveConfigOptions(
	param: ConfigParam,
	fetchFn: typeof fetch
): Promise<ConfigOption[]> {
	const source = optionSource(param.options);
	if (source.kind === 'inline') return source.options;
	if (source.kind === 'dict') {
		const rows = await repositories.dict.listEnabledByKey(source.key);
		return dictRowsToOptions(rows);
	}
	if (source.kind === 'api') return fetchApiOptions(source.path, fetchFn);
	return [];
}

/** 展示用文本：不可回显字段始终返回空串，且不把原值下发到页面数据 */
export function resolveDisplayConfigValue(raw: string, param: ConfigParam): string {
	if (isConfigValueHidden(param)) return '';
	return decodeConfigValue(raw) || param.value || '';
}
