<script lang="ts">
	import Dropdown from './ui/Dropdown.svelte';
	import type { DropdownItem } from './ui/dropdown.js';

	export interface UserBarUser {
		name: string;
		nick?: string | null;
	}

	const defaultItems: DropdownItem[] = [
		{ label: '个人资料', href: '/adm/my/profile' },
		{ label: '修改密码', href: '/adm/my/passwd' },
		{ label: '退出', href: '/adm/my/logout', post: true, danger: true }
	];

	let {
		user,
		align = 'end',
		items = defaultItems,
		showAdminLink = false
	}: {
		user: UserBarUser;
		align?: 'start' | 'end';
		/** 自定义菜单项，默认提供个人资料、修改密码与退出 */
		items?: DropdownItem[];
		/** 是否将用户信息（插槽内容）包裹为前往后管端的链接 */
		showAdminLink?: boolean;
	} = $props();

	let displayName = $derived(user.nick?.trim() || user.name);
	let avatarLetter = $derived(
		(Array.from(displayName)[0] ?? '诗').toUpperCase()
	);

	let menuItems: DropdownItem[] = $derived(items ?? defaultItems);
</script>

<Dropdown
	{align}
	items={menuItems}
	label="账号菜单"
	triggerHref={showAdminLink ? '/adm' : undefined}
>
	<span class="user-bar-avatar" aria-hidden="true">
		<svg class="user-bar-avatar-shape" viewBox="0 0 100 100" aria-hidden="true">
			<path d="M50 0C88 0 100 12 100 50C100 88 88 100 50 100C12 100 0 88 0 50C0 12 12 0 50 0Z" />
		</svg>
		<span class="user-bar-avatar-letter">{avatarLetter}</span>
	</span>
	<span class="user-bar-name">{displayName}</span>
</Dropdown>

<style>
	.user-bar-avatar {
		position: relative;
		display: inline-grid;
		place-items: center;
		width: 26px;
		height: 26px;
		flex: none;
		color: var(--ink-inverse);
		font-size: 15px;
		line-height: 1;
		letter-spacing: 0;
		user-select: none;
	}

	/* 三星 One UI 图标风格：Squircle（方圆形），基于正方形裁出的超椭圆非常规圆角 */
	.user-bar-avatar-shape {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		fill: var(--cinnabar);
	}

	.user-bar-avatar-letter {
		position: relative;
		z-index: 1;
	}

	.user-bar-name {
		max-width: 110px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		letter-spacing: 0.02em;
	}
</style>
