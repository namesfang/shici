<script lang="ts">
	import '../../app.css';
	import '../../adm.css';
	import { Menu, X } from '@lucide/svelte';
	import { page } from '$app/state';
	import { TITLE } from '$app/env/public';
	import AdminIcon from '#lib/components/(adm)/AdminIcon.svelte';
	import Brand from '#lib/components/Brand.svelte';
	import { Collapse } from '#lib/components/ui';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import UserBar from '#lib/components/UserBar.svelte';
	import type { LayoutProps } from './$types';

	type NavGroupItem = { key: string };

	let { data, children }: LayoutProps = $props();
	let sidebarOpen = $state(false);

	const siteTitle = TITLE;
	const groupMap = $derived(new Map(data.nav.map((group) => [String(group.id), group])));

	let collapsedGroups = $state<string[]>([]);
	const activeGroupKeys = $derived(
		data.nav.map((group) => String(group.id)).filter((key) => !collapsedGroups.includes(key))
	);

	function isActive(href: string) {
		const pathname = page.url.pathname;
		return href === '/adm'
			? pathname === '/adm'
			: pathname === href || pathname.startsWith(`${href}/`);
	}

	const currentTitle = $derived(
		data.nav.flatMap((group) => group.items).find((item) => isActive(item.href))?.label ?? '后管端'
	);

	function handleGroupChange(keys: string[]) {
		const open = new Set(keys);
		collapsedGroups = data.nav.map((group) => String(group.id)).filter((key) => !open.has(key));
	}

	$effect(() => {
		void page.url.pathname;
		sidebarOpen = false;
	});
</script>

<svelte:head>
	<title>{currentTitle} · {siteTitle}后管</title>
	<meta name="description" content={`${siteTitle}管理后台`} />
</svelte:head>

{#snippet navGroupLabel(item: NavGroupItem)}
	{let group = $derived(groupMap.get(item.key))}
	{#if group}
		<span class="adm-nav-title">
			<span>{group.title}</span>
			<small>{group.hint}</small>
		</span>
	{/if}
{/snippet}

{#snippet navGroupPanel(item: NavGroupItem)}
	{let group = $derived(groupMap.get(item.key))}
	{#if group}
		<ul class="adm-nav-list">
			{#each group.items as entry (entry.id)}
				<li>
					<a href={entry.href} class={{ active: isActive(entry.href) }}>
						<AdminIcon name={entry.icon} />
						<span>{entry.label}</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

<div class="adm-shell">
	{#if sidebarOpen}
		<button
			type="button"
			class="adm-backdrop"
			onclick={() => (sidebarOpen = false)}
			aria-label="关闭导航"
		></button>
	{/if}

	<aside class={['adm-sidebar', sidebarOpen && 'open']} aria-label="后管端导航">
		<div class="adm-sidebar-brand">
			<Brand size="sm" solid trailing={siteTitle} />
		</div>

		<nav class="adm-nav">
			<Collapse
				class="adm-nav-collapse"
				bordered={false}
				expandIconPosition="end"
				activeKey={activeGroupKeys}
				items={data.nav.map((group) => ({
					key: String(group.id),
					label: navGroupLabel,
					children: navGroupPanel
				}))}
				onchange={handleGroupChange}
			/>
		</nav>

		<div class="adm-sidebar-foot">宣纸墨韵 · 内容管理后台</div>
	</aside>

	<div class="adm-main">
		<header class="adm-topbar">
			<div class="adm-topbar-left">
				<button
					type="button"
					class="adm-menu-btn"
					onclick={() => (sidebarOpen = !sidebarOpen)}
					aria-label={sidebarOpen ? '关闭菜单' : '打开菜单'}
					aria-expanded={sidebarOpen}
				>
					{#if sidebarOpen}
						<X size={19} strokeWidth={1.7} />
					{:else}
						<Menu size={19} strokeWidth={1.7} />
					{/if}
				</button>
				<span class="adm-topbar-title">{currentTitle}</span>
			</div>

			<div class="adm-topbar-right">
				<a href="/" class="adm-btn adm-btn-sm adm-btn-ghost" title="返回前台">{siteTitle}</a>
				<ThemeToggle />
				<UserBar user={data.user} />
			</div>
		</header>

		<main class="adm-content">
			{@render children()}
		</main>
	</div>
</div>
