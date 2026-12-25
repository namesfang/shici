import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { getSessionUser } from '#lib/server/auth.js';
import { repositories } from '#lib/server/repository/index.js';
import {
	DEFAULT_ADMIN_ICON,
	isAdminIconName,
	type AdminIconName
} from '#lib/components/(adm)/admin-icons.js';

interface AdminMenuRow {
	id: number;
	parentId: number | null;
	label: string;
	href: string;
	icon: string;
	hint: string;
	orderNumber: number;
	isCommon: boolean;
	disabled: boolean;
}

interface AdminNavItem {
	id: number;
	href: string;
	label: string;
	/** 所有登录者可见；false 仅超管可见 */
	common: boolean;
	icon: AdminIconName;
}

interface AdminNavGroup {
	id: number;
	title: string;
	hint: string;
	items: AdminNavItem[];
}

/**
 * 把 menu 表记录组装成侧栏导航：
 * parentId 为空的记录是分组，parentId 指向分组的是菜单项；禁用项不展示，
 * 仅超管可见的菜单项（isCommon=false）对普通登录用户过滤。
 */
function buildAdminNav(rows: AdminMenuRow[], isSuperAdmin: boolean): AdminNavGroup[] {
	const enabled = rows
		.filter((row) => !row.disabled)
		.slice()
		.sort((a, b) => a.orderNumber - b.orderNumber || a.id - b.id);
	const groups = enabled.filter((row) => row.parentId === null);
	const nav: AdminNavGroup[] = [];

	for (const group of groups) {
		const items = enabled
			.filter((row) => row.parentId === group.id && (row.isCommon || isSuperAdmin))
			.map((row) => ({
				id: row.id,
				href: row.href,
				label: row.label,
				common: row.isCommon,
				icon: isAdminIconName(row.icon) ? row.icon : DEFAULT_ADMIN_ICON
			}));
		if (items.length === 0) continue;
		nav.push({ id: group.id, title: group.label, hint: group.hint, items });
	}

	return nav;
}

export const load: LayoutServerLoad = async ({ cookies, url }) => {
	const user = await getSessionUser(cookies);
	if (!user) {
		redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname + url.search)}`);
	}

	const rows = await repositories.menu.listOrdered();
	const nav = buildAdminNav(rows, user.isSuperAdmin);

	return { user, nav };
};
