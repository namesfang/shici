/** 配置项前端展示元数据（configuration.param） */

export const CONFIG_FIELD_TYPES = [
	'input',
	'password',
	'email',
	'upload',
	'select',
	'switch',
	'textarea',
	'number'
] as const;

export type ConfigFieldType = (typeof CONFIG_FIELD_TYPES)[number];

export interface ConfigOption {
	label: string;
	value: string;
}

export interface ConfigExtra {
	/** 保存前对输入值做的转换器，如 password_hash */
	encoder?: string;
	/** false 表示值不回显（如密钥哈希），提交后清空输入框 */
	filled?: boolean;
}

export interface ConfigParam {
	type?: ConfigFieldType;
	/** 选项数组 | dict://字典key | /站内接口路径 */
	options?: ConfigOption[] | string;
	tips?: string;
	placeholder?: string;
	value?: string;
	/** 控件附加属性（白名单） */
	attrs?: Record<string, string | number | boolean>;
	/** 扩展行为：编码器与回显策略 */
	extra?: ConfigExtra;
}

/** 是否使用 extra.filled=false 隐藏字段值（不回显、提交后清空） */
export function isConfigValueHidden(param: ConfigParam): boolean {
	return param.extra?.filled === false;
}

export type OptionSource =
	| { kind: 'inline'; options: ConfigOption[] }
	| { kind: 'dict'; key: string }
	| { kind: 'api'; path: string }
	| { kind: 'none' };

const ALLOWED_ATTRS = new Set(['min', 'max', 'step', 'rows', 'disabled', 'readonly', 'required']);

const toText = (v: unknown): string =>
	typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? String(v) : '';

/** 仅允许站内绝对路径（单个 / 开头，不含 //、\、空白或 ..） */
export function isSafeInternalPath(path: string): boolean {
	return (
		path.startsWith('/') &&
		!path.startsWith('//') &&
		!path.includes('\\') &&
		!/\s/.test(path) &&
		!path.includes('..')
	);
}

/** 容错解析 param JSON，非法内容按无展示配置处理 */
export function parseConfigParam(raw: string | null | undefined): ConfigParam {
	if (!raw) return {};
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return {};
	}
	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
	const obj = parsed as Record<string, unknown>;
	const result: ConfigParam = {};

	if (
		typeof obj.type === 'string' &&
		(CONFIG_FIELD_TYPES as readonly string[]).includes(obj.type)
	) {
		result.type = obj.type as ConfigFieldType;
	}
	if (Array.isArray(obj.options)) {
		result.options = obj.options
			.filter((o): o is Record<string, unknown> => Boolean(o) && typeof o === 'object')
			.map((o) => ({ label: toText(o.label), value: toText(o.value) }))
			.filter((o) => o.value !== '');
	} else if (typeof obj.options === 'string') {
		result.options = obj.options.trim();
	}
	for (const key of ['tips', 'placeholder', 'value'] as const) {
		if (typeof obj[key] === 'string') result[key] = obj[key];
	}
	if (obj.attrs && typeof obj.attrs === 'object' && !Array.isArray(obj.attrs)) {
		const attrs: Record<string, string | number | boolean> = {};
		for (const [k, v] of Object.entries(obj.attrs as Record<string, unknown>)) {
			if (!ALLOWED_ATTRS.has(k)) continue;
			if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') attrs[k] = v;
		}
		result.attrs = attrs;
	}
	if (obj.extra && typeof obj.extra === 'object' && !Array.isArray(obj.extra)) {
		const source = obj.extra as Record<string, unknown>;
		const extra: ConfigExtra = {};
		if (typeof source.encoder === 'string' && source.encoder.trim()) {
			extra.encoder = source.encoder.trim();
		}
		if (typeof source.filled === 'boolean') extra.filled = source.filled;
		if (extra.encoder !== undefined || extra.filled !== undefined) result.extra = extra;
	}
	return result;
}

/** 识别 options 的三种来源 */
export function optionSource(options: ConfigParam['options']): OptionSource {
	if (Array.isArray(options)) return { kind: 'inline', options };
	if (typeof options !== 'string') return { kind: 'none' };
	const value = options.trim();
	if (value.startsWith('dict://')) {
		const key = value.slice(7).trim();
		return key ? { kind: 'dict', key } : { kind: 'none' };
	}
	if (isSafeInternalPath(value)) return { kind: 'api', path: value };
	return { kind: 'none' };
}

/** 把 configuration.value 解成表单可显示文本（兼容历史 JSON 引号写法与原始文本） */
export function decodeConfigValue(raw: string | null | undefined): string {
	if (!raw) return '';
	try {
		const parsed: unknown = JSON.parse(raw);
		if (typeof parsed === 'string') return parsed;
		if (typeof parsed === 'number' || typeof parsed === 'boolean') return String(parsed);
		if (parsed === null) return '';
	} catch {
		// 非 JSON 保留原文
	}
	return raw;
}

/** 落库文本：字符串值直接保存原文（去除首尾空白），不再额外包裹 JSON 双引号 */
export function encodeConfigValue(text: string): string {
	return text.trim();
}

/** 解析开关值：兼容 1/0、true/false、on/off 与 JSON 标量文本 */
export function parseConfigSwitch(raw: string | null | undefined, fallback = true): boolean {
	if (raw === null || raw === undefined) return fallback;
	const text = decodeConfigValue(raw).trim().toLowerCase();
	if (!text) return fallback;
	if (['1', 'true', 'on', 'yes', 'enable', 'enabled', 'open'].includes(text)) return true;
	if (['0', 'false', 'off', 'no', 'disable', 'disabled', 'close'].includes(text)) return false;
	return fallback;
}

/** 解析默认密码配置中的哈希值，兼容历史 {"data":{"default_password":"..."}} 包装 */
export function parseDefaultPasswordHash(raw: string | null | undefined): string {
	if (!raw) return '';
	const text = decodeConfigValue(raw).trim();
	if (!text) return '';
	if (text.startsWith('{')) {
		try {
			const parsed: unknown = JSON.parse(text);
			if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
				const obj = parsed as Record<string, unknown>;
				const data = obj.data;
				if (data && typeof data === 'object' && !Array.isArray(data)) {
					const nested = (data as Record<string, unknown>)['default_password'];
					if (typeof nested === 'string' && nested) return nested;
				}
				for (const key of ['default_password', 'hash', 'value']) {
					const value = obj[key];
					if (typeof value === 'string' && value) return value;
				}
			}
		} catch {
			// 非对象 JSON 时直接按原文返回
		}
	}
	return text;
}
