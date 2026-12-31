<script lang="ts">
	import '../../app.css';
	import { Menu, X } from '@lucide/svelte';
	import { page } from '$app/state';
	import Brand from '#lib/components/Brand.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import UserBar from '#lib/components/UserBar.svelte';
	import { defaultSiteDescription } from '#lib/seo.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let menuOpen = $state(false);
	const siteTitle = $derived(data.env.TITLE);
	const pageTitle = $derived(`${page.data.title ?? siteTitle} · ${siteTitle}`);
	const description = $derived(
		(page.data as { description?: string }).description ?? defaultSiteDescription(siteTitle)
	);

	let activeDynasty = $derived(/^\/(\d+)(?:\/|$)/.exec(page.url.pathname)?.[1] ?? null);

	$effect(() => {
		// 路由变化时收起移动端抽屉
		void page.url.pathname;
		menuOpen = false;
	});
</script>

<svelte:head>
	<title>{pageTitle}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={pageTitle} />
	<meta property="og:description" content={description} />
	<meta name="twitter:title" content={pageTitle} />
	<meta name="twitter:description" content={description} />
</svelte:head>

<div class="site-shell">
	<header class="site-header">
		<div class="container header-inner">
			<a href="/" class="brand-link" aria-label="{siteTitle}首页">
				<Brand solid trailing={siteTitle} />
			</a>

			<nav class="desktop-nav" aria-label="主导航">
				<a href="/" class={{ active: page.url.pathname === '/' }}>首页</a>
				{#each data.dynasties as dynasty (dynasty.id)}
					<a href="/{dynasty.id}" class={{ active: activeDynasty === String(dynasty.id) }}>
						{dynasty.name}
					</a>
				{/each}
			</nav>

			<div class="header-actions">
				<ThemeToggle />
				{#if data.user}
					<UserBar user={data.user} showAdminLink />
				{:else}
					<div class="auth-actions">
						<a href="/signup" class="auth-btn auth-btn-ghost" title="注册新账号">注册</a>
						<a href="/login" class="auth-btn auth-btn-primary" title="登录账号">登录</a>
					</div>
				{/if}
				<button
					type="button"
					class="menu-btn"
					onclick={() => (menuOpen = !menuOpen)}
					aria-label={menuOpen ? '关闭菜单' : '打开菜单'}
					aria-expanded={menuOpen}
				>
					{#if menuOpen}
						<X size={20} strokeWidth={1.7} />
					{:else}
						<Menu size={20} strokeWidth={1.7} />
					{/if}
				</button>
			</div>
		</div>
	</header>

	{#if menuOpen}
		<button
			type="button"
			class="drawer-backdrop"
			onclick={() => (menuOpen = false)}
			aria-label="关闭导航"
		></button>
		<nav class="mobile-drawer" aria-label="移动端导航">
			<ul>
				<li>
					<a href="/" class={{ active: page.url.pathname === '/' }}>首页</a>
				</li>
				{#each data.dynasties as dynasty (dynasty.id)}
					<li>
						<a href="/{dynasty.id}" class={{ active: activeDynasty === String(dynasty.id) }}>
							{dynasty.name}
							<span class="count">{dynasty.id}</span>
						</a>
					</li>
				{/each}
				<li>
					<a href={data.user ? '/adm' : '/login'}>
						{data.user ? `后管端（${data.user.name}）` : '登录 / 注册'}
					</a>
				</li>
			</ul>
		</nav>
	{/if}

	<main class="site-main">
		{@render children()}
	</main>

	<footer class="site-footer">
		<div class="container footer-inner">
			<div class="footer-brand">
				<Brand size="sm" trailing={siteTitle} />
				<p>
					收录上至先秦、下至当代，共 {data.postCount.toLocaleString('zh-CN')} 首诗词、{data.authorCount.toLocaleString(
						'zh-CN'
					)} 位诗人。
				</p>
			</div>
			<div class="footer-links">
				<a href="/">首页</a>
				<a href="/sitemap.xml" data-sveltekit-reload>站点地图</a>
				<a href="/search/title?keyword=明月">名句寻诗</a>
				<a href="https://github.com/namesfang/shici" rel="noreferrer" target="_blank">源代码</a>
				<a href="https://github.com/michaelliao/shici/" rel="noreferrer" target="_blank">
					数据来源
				</a>
				<a href="/contact">联系方式</a>
				{#if data.donationEnabled}
					<a href="/donate">赞助支持</a>
				{/if}
			</div>
			<p class="footer-note">
				诗词内容免费开放，可自由复制、修改与传播 · 皖ICP备19011029号-12 · ©2026
			</p>
		</div>
	</footer>
</div>

<style>
	.site-shell {
		display: flex;
		flex-direction: column;
		min-height: 100vh;
	}

	.site-header {
		position: sticky;
		top: 0;
		z-index: 40;
		height: var(--header-h);
		background: var(--paper-glass);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
		box-shadow: var(--shadow-header);
	}

	.header-inner {
		height: 100%;
		display: flex;
		align-items: center;
		gap: 24px;
	}

	.brand-link {
		flex: none;
	}

	.brand-link :global(.brand-title) {
		font-size: 19px;
	}

	.desktop-nav {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 2px;
		min-width: 0;
		overflow-x: auto;
		scrollbar-width: none;
	}

	.desktop-nav::-webkit-scrollbar {
		display: none;
	}

	.desktop-nav a {
		position: relative;
		flex: none;
		padding: 8px 11px;
		font-size: 14px;
		letter-spacing: 0.04em;
		color: var(--ink-soft);
		white-space: nowrap;
		transition: color 0.2s;
	}

	.desktop-nav a:hover {
		color: var(--cinnabar);
	}

	.desktop-nav a.active {
		color: var(--cinnabar);
		font-weight: 600;
	}

	.desktop-nav a.active::after {
		content: '';
		position: absolute;
		left: 11px;
		right: 11px;
		bottom: -2px;
		height: 2px;
		background: var(--cinnabar);
		border-radius: 2px;
	}

	.header-actions {
		display: flex;
		align-items: center;
		gap: 10px;
		flex: none;
	}

	.auth-actions {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}

	.auth-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: 32px;
		padding: 0 12px;
		border: 1px solid transparent;
		border-radius: var(--radius);
		font-family: var(--font-sans);
		font-size: 12px;
		font-weight: 500;
		line-height: 1;
		letter-spacing: 0.1em;
		text-indent: 0.1em;
		white-space: nowrap;
		transition:
			color 0.2s,
			background-color 0.2s,
			border-color 0.2s,
			box-shadow 0.2s,
			transform 0.15s;
	}

	.auth-btn:focus-visible {
		outline: none;
		box-shadow: 0 0 0 3px var(--cinnabar-glow);
	}

	.auth-btn:active {
		transform: translateY(1px);
	}

	/* 注册：宣纸描边，低干扰入口 */
	.auth-btn-ghost {
		color: var(--ink-soft);
		background: transparent;
		border-color: var(--line);
	}

	.auth-btn-ghost:hover {
		color: var(--cinnabar);
		border-color: var(--cinnabar);
		background: var(--cinnabar-wash);
	}

	/* 登录：朱砂实印，主操作 */
	.auth-btn-primary {
		color: var(--ink-inverse);
		background: var(--cinnabar);
		border-color: var(--cinnabar);
		box-shadow: 0 2px 8px color-mix(in srgb, var(--cinnabar) 26%, transparent);
	}

	.auth-btn-primary:hover {
		background: var(--cinnabar-deep);
		border-color: var(--cinnabar-deep);
		box-shadow: 0 4px 14px color-mix(in srgb, var(--cinnabar) 34%, transparent);
		transform: translateY(-1px);
	}

	.auth-btn-primary:active {
		transform: translateY(0);
		box-shadow: none;
	}

	.menu-btn {
		display: none;
		width: 38px;
		height: 38px;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--ink);
	}

	.drawer-backdrop {
		position: fixed;
		inset: 0;
		z-index: 45;
		background: rgba(20, 17, 14, 0.44);
		cursor: default;
	}

	.mobile-drawer {
		position: fixed;
		top: 0;
		right: 0;
		bottom: 0;
		z-index: 50;
		width: min(84vw, 320px);
		padding: 24px 20px 40px;
		background: var(--paper-raised);
		border-left: 1px solid var(--line);
		box-shadow: var(--shadow-md);
		overflow-y: auto;
	}

	.mobile-drawer li a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 11px 8px;
		border-bottom: 1px solid var(--line-soft);
		color: var(--ink-soft);
		font-size: 15px;
	}

	.mobile-drawer li a.active,
	.mobile-drawer li a:hover {
		color: var(--cinnabar);
	}

	.count {
		font-family: var(--font-sans);
		font-size: 11px;
		color: var(--ink-faint);
	}

	.site-footer {
		margin-top: auto;
		background: var(--paper-deep);
		border-top: 1px solid var(--line);
		padding: 40px 0 28px;
	}

	.footer-inner {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.footer-brand {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
	}

	.footer-brand :global(.brand-title) {
		font-size: 16px;
	}

	.footer-brand p {
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-soft);
	}

	.footer-links {
		display: flex;
		flex-wrap: wrap;
		gap: 18px;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-soft);
	}

	.footer-links a:hover {
		color: var(--cinnabar);
	}

	.footer-note {
		padding-top: 16px;
		border-top: 1px solid var(--line);
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}

	@media (max-width: 1080px) {
		.desktop-nav {
			display: none;
		}

		/* 移动端登录/注册改由抽屉面板承载，避免与顶部按钮重复 */
		.auth-actions {
			display: none;
		}

		.menu-btn {
			display: inline-flex;
		}

		.header-inner {
			justify-content: space-between;
		}
	}
</style>
