<script lang="ts">
	import '../../app.css';
	import '../../adm.css';
	import { Menu, X } from '@lucide/svelte';
	import { page } from '$app/state';
	import { TITLE } from '$app/env/public';
	import AdminIcon from '#lib/components/(adm)/AdminIcon.svelte';
	import { Brand } from '#lib/components/ui';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import UserBar from '#lib/components/UserBar.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let sidebarOpen = $state(false);

	const siteTitle = TITLE;

	const allItems = $derived(data.nav.flatMap((g) => g.items));
	const currentTitle = $derived(
		allItems.find((item) =>
			item.href === '/adm'
				? page.url.pathname === '/adm'
				: page.url.pathname === item.href || page.url.pathname.startsWith(`${item.href}/`)
		)?.label ?? '后管端'
	);

	$effect(() => {
		void page.url.pathname;
		sidebarOpen = false;
	});
</script>

<svelte:head>
	<title>{currentTitle} · {siteTitle}后管</title>
</svelte:head>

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
			<Brand text="诗" size="sm" solid trailing={siteTitle} />
		</div>

		<nav class="adm-nav">
			{#each data.nav as group (group.id)}
				<div class="adm-nav-group">
					<div class="adm-nav-title">
						<span>{group.title}</span>
						<small>{group.hint}</small>
					</div>
					<ul>
						{#each group.items as item (item.id)}
							<li>
								<a
									href={item.href}
									class={{
										active:
											item.href === '/adm'
												? page.url.pathname === '/adm'
												: page.url.pathname === item.href ||
													page.url.pathname.startsWith(`${item.href}/`)
									}}
								>
									<AdminIcon name={item.icon} />
									<span>{item.label}</span>
								</a>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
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
