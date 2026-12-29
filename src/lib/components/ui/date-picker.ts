export type DatePickerSize = 'small' | 'middle' | 'large';
export type DatePickerStatus = 'error' | 'warning';
/** 自定义禁用日期判断，返回 true 表示该日期不可选 */
export type DatePickerDisabledDate = (date: Date) => boolean;

export type CalendarCell = {
	date: Date;
	/** 格式化后的 YYYY-MM-DD，用作 key 与比较 */
	key: string;
	day: number;
	/** 是否属于当前展示的月份（否则为补齐 6×7 矩阵的上下月日期） */
	inView: boolean;
};

/** 周一为一周第一天 */
export const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'] as const;

const SEPARATED_DATE_RE = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/;
const COMPACT_DATE_RE = /^(\d{4})(\d{2})(\d{2})$/;

export function pad2(value: number): string {
	return String(value).padStart(2, '0');
}

/** 按本地时区格式化为 YYYY-MM-DD */
export function formatDate(date: Date): string {
	return `${String(date.getFullYear()).padStart(4, '0')}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** 构造本地日期（固定中午 12 点，避免夏令时切换导致日期偏移） */
export function createDate(year: number, month: number, day: number): Date {
	return new Date(year, month, day, 12);
}

/** 解析 YYYY-MM-DD / YYYY/M/D / YYYY.M.D / YYYYMMDD，非法日期返回 null */
export function parseDate(input: string): Date | null {
	const text = input.trim();
	const match = SEPARATED_DATE_RE.exec(text) ?? COMPACT_DATE_RE.exec(text);
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return null;
	const date = createDate(year, month - 1, day);
	if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
		return null;
	}
	return date;
}

export function daysInMonth(year: number, month: number): number {
	return new Date(year, month + 1, 0, 12).getDate();
}

/** 生成某年某月的 6×7 日历矩阵（周一起始） */
export function getMonthMatrix(year: number, month: number): CalendarCell[] {
	const firstWeekday = (new Date(year, month, 1, 12).getDay() + 6) % 7;
	const cells: CalendarCell[] = [];
	for (let i = 0; i < 42; i++) {
		const date = createDate(year, month, 1 - firstWeekday + i);
		cells.push({
			date,
			key: formatDate(date),
			day: date.getDate(),
			inView: date.getFullYear() === year && date.getMonth() === month
		});
	}
	return cells;
}
