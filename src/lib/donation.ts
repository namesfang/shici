/** 赞助功能配置键（configuration.key） */
export const DONATION_DISABLED_KEY = 'disabled_donation';
export const DONATION_ALIPAY_KEY = 'donation_alipay';
export const DONATION_WECHAT_KEY = 'donation_wechat';

/** 单笔捐赠金额上限（分）：100 万元 */
export const DONATION_AMOUNT_MAX_CENTS = 100_000_000;

/** 把「元」输入（最多两位小数）解析为分；非法返回 null */
export function parseYuanToCents(raw: string | number | null | undefined): number | null {
	const text = typeof raw === 'number' ? String(raw) : (raw ?? '').trim();
	if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
	const [yuan, decimal = ''] = text.split('.');
	const cents = Number(yuan) * 100 + Number(decimal.padEnd(2, '0'));
	return Number.isSafeInteger(cents) ? cents : null;
}

/** 分 → 展示金额，如 ¥10.00 */
export function formatYuan(cents: number): string {
	const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
	const sign = safe < 0 ? '-' : '';
	return `${sign}¥${(Math.abs(safe) / 100).toFixed(2)}`;
}

/** 日期输入（YYYY-MM-DD）解析为当天中午的本地 Date，非法返回 null */
export function parseDateInput(raw: string | null | undefined): Date | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((raw ?? '').trim());
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	const date = new Date(year, month - 1, day, 12);
	if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
		return null;
	}
	return date;
}

/** 日期 → YYYY-MM-DD（本地时区），用于日期输入框回填与列表展示 */
export function formatDateOnly(value: string | Date | null | undefined): string {
	if (!value) return '';
	const date = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(date.getTime())) return '';
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}
