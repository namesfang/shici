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
	let avatarLetter = $derived((Array.from(user.name.trim())[0] ?? '诗').toUpperCase());

	let menuItems: DropdownItem[] = $derived(items ?? defaultItems);
</script>

<Dropdown
	items={menuItems}
	{align}
	label="账号菜单"
	triggerHref={showAdminLink ? '/adm' : undefined}
>
	<span class="user-bar-avatar" aria-hidden="true">{avatarLetter}</span>
	<span class="user-bar-name">{displayName}</span>
</Dropdown>

<style>
	.user-bar-avatar {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		background: var(--cinnabar);
		color: var(--ink-inverse);
		font-family: var(--font-sans);
		font-size: 14px;
		font-weight: 600;
		line-height: 1;
	}

	.user-bar-name {
		max-width: 110px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		letter-spacing: 0.02em;
	}
</style>
