export interface AdminNavItem {
	href: string;
	label: string;
	/** 所有登录者可见；缺省仅超管可见 */
	common?: boolean;
	icon: string;
}

export interface AdminNavGroup {
	title: string;
	hint: string;
	items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavGroup[] = [
	{
		title: '通用',
		hint: '所有登录者可见',
		items: [
			{ href: '/adm', label: '欢迎页面', common: true, icon: 'House' },
			{ href: '/adm/favorite', label: '我的收藏', common: true, icon: 'Star' },
			{ href: '/adm/my-correction', label: '我的纠错', common: true, icon: 'SquarePen' }
		]
	},
	{
		title: '内容管理',
		hint: '超管可见',
		items: [
			{ href: '/adm/content', label: '内容管理', icon: 'FileText' },
			{ href: '/adm/post', label: '诗词管理', icon: 'BookOpen' },
			{ href: '/adm/form', label: '诗体管理', icon: 'LayoutGrid' },
			{ href: '/adm/author', label: '诗人管理', icon: 'UserRound' },
			{ href: '/adm/dynasty', label: '朝代管理', icon: 'Layers' },
			{ href: '/adm/quote', label: '名句管理', icon: 'Quote' },
			{ href: '/adm/correction', label: '纠错管理', icon: 'Flag' }
		]
	},
	{
		title: '用户与分组',
		hint: '超管可见',
		items: [
			{ href: '/adm/user', label: '用户管理', icon: 'UsersRound' },
			{ href: '/adm/user-group', label: '分组管理', icon: 'Group' }
		]
	},
	{
		title: '系统设置',
		hint: '超管可见',
		items: [
			{ href: '/adm/dict', label: '字典管理', icon: 'List' },
			{ href: '/adm/configuration', label: '系统设置', icon: 'Settings' }
		]
	}
];
