import {
	BookOpen,
	Coffee,
	FileText,
	Flag,
	Group,
	House,
	Layers,
	LayoutGrid,
	List,
	ListTree,
	Quote,
	Settings,
	Shield,
	SquarePen,
	Star,
	UserRound,
	UsersRound,
	type LucideIcon
} from '@lucide/svelte';

/**
 * 后管图标单一来源：组件映射、下拉选项与管理端白名单校验都从这份定义派生。
 * 新增图标只需在此登记。
 */
export const ADMIN_ICONS = {
	BookOpen,
	Coffee,
	FileText,
	Flag,
	Group,
	House,
	Layers,
	LayoutGrid,
	List,
	ListTree,
	Quote,
	Settings,
	Shield,
	SquarePen,
	Star,
	UserRound,
	UsersRound
} satisfies Record<string, LucideIcon>;

export type AdminIconName = keyof typeof ADMIN_ICONS;

/** 图标名为空或不在白名单时的兜底图标 */
export const DEFAULT_ADMIN_ICON = 'FileText' satisfies AdminIconName;

/** 供菜单管理页下拉选项与校验使用 */
export const ADMIN_ICON_NAMES = Object.keys(ADMIN_ICONS) as AdminIconName[];

export function isAdminIconName(value: string): value is AdminIconName {
	return Object.hasOwn(ADMIN_ICONS, value);
}
