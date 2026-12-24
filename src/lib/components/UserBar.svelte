<script lang="ts">
	import Dropdown, { type DropdownItem } from './ui/Dropdown.svelte';

	export interface UserBarUser {
		name: string;
		nick?: string | null;
	}

	const defaultItems: DropdownItem[] = [
		{ label: '个人资料', href: '/account/profile' },
		{ label: '修改密码', href: '/account/password' },
		{ label: '退出', href: '/logout', post: true, danger: true }
	];

	let {
		user,
		align = 'end',
		items = defaultItems
	}: {
		user: UserBarUser;
		align?: 'start' | 'end';
		/** 自定义菜单项，默认提供个人资料、修改密码与退出 */
		items?: DropdownItem[];
	} = $props();

	let displayName = $derived(user.nick?.trim() || user.name);
	let avatarLetter = $derived((Array.from(user.name.trim())[0] ?? '诗').toUpperCase());
</script>

<Dropdown {items} {align} label="账号菜单">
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
