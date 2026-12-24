<script lang="ts">
	import '../../app.css';
	import { Menu, X } from '@lucide/svelte';
	import { page } from '$app/state';
	import { Brand } from '#lib/components/ui';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import UserBar from '#lib/components/UserBar.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	let menuOpen = $state(false);

	let activeDynasty = $derived(/^\/(\d+)(?:\/|$)/.exec(page.url.pathname)?.[1] ?? null);

	$effect(() => {
		// 路由变化时收起移动端抽屉
		void page.url.pathname;
		menuOpen = false;
	});
</script>

<svelte:head>
	<title>{page.data.title ?? '中华诗词网'} · 中华诗词网</title>
</svelte:head>

<div class="site-shell">
	<header class="site-header">
		<div class="container header-inner">
			<a href="/" class="brand" aria-label="中华诗词网首页">
				<Brand text="诗" solid />
				<span class="brand-text">
					<strong>中华诗词网</strong>
					<small>SHICI · 宣纸墨韵</small>
				</span>
			</a>

			<nav class="desktop-nav" aria-label="朝代导航">
				<a href="/" class={{ active: page.url.pathname === '/' }}>首页</a>
				{#each data.dynasties as dynasty (dynasty.id)}
					<a href="/{dynasty.id}" class={{ active: activeDynasty === String(dynasty.id) }}>
						{dynasty.name}
					</a>
				{/each}
				<a href="/author" class={{ active: page.url.pathname.startsWith('/author') }}> 诗人 </a>
			</nav>

			<div class="header-actions">
				<ThemeToggle />
				{#if data.user}
					<UserBar user={data.user} />
				{:else}
					<a href="/signup" class="account-link" title="注册新账号">注册</a>
					<a href="/login" class="account-link">登录</a>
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
			<div class="drawer-title">
				<Brand text="诗" size="sm" />
				<span>朝代与栏目</span>
			</div>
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
					<a href="/author" class={{ active: page.url.pathname.startsWith('/author') }}>
						诗人名录
					</a>
				</li>
				<li>
					<a href="/settings" class={{ active: page.url.pathname === '/settings' }}>站点设置</a>
				</li>
				<li>
					<a href={data.user ? '/adm' : '/login'}>
						{data.user ? `后管端（${data.user.name}）` : '登录 / 收藏'}
					</a>
				</li>
				{#if !data.user}
					<li><a href="/signup">注册入册</a></li>
				{/if}
			</ul>
		</nav>
	{/if}

	<main class="site-main">
		{@render children()}
	</main>

	<footer class="site-footer">
		<div class="container footer-inner">
			<div class="footer-brand">
				<Brand text="诗" size="sm" />
				<div>
					<strong>中华诗词网</strong>
					<p>
						收录上至先秦、下至当代，共 {data.postCount.toLocaleString('zh-CN')} 首诗词、{data.authorCount.toLocaleString(
							'zh-CN'
						)} 位诗人。
					</p>
				</div>
			</div>
			<div class="footer-links">
				<a href="/">首页</a>
				<a href="/author">诗人</a>
				<a href="/settings">站点设置</a>
				<a href="/search/title?keyword=明月">名句寻诗</a>
				<a href="https://github.com/namesfang/shici" rel="noreferrer" target="_blank">源代码</a>
				<a href="https://github.com/michaelliao/shici/" rel="noreferrer" target="_blank">
					数据来源
				</a>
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

	.brand {
		display: inline-flex;
		align-items: center;
		gap: 11px;
		flex: none;
	}

	.brand-text {
		display: flex;
		flex-direction: column;
		line-height: 1.2;
	}

	.brand-text strong {
		font-size: 19px;
		font-weight: 700;
		letter-spacing: 0.08em;
		color: var(--ink);
	}

	.brand-text small {
		font-family: var(--font-sans);
		font-size: 10px;
		letter-spacing: 0.18em;
		color: var(--ink-faint);
		margin-top: 3px;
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

	.account-link {
		display: inline-flex;
		align-items: center;
		padding: 7px 11px;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-soft);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		transition:
			color 0.2s,
			border-color 0.2s;
	}

	.account-link:hover {
		color: var(--cinnabar);
		border-color: var(--cinnabar);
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

	.drawer-title {
		display: flex;
		align-items: center;
		gap: 10px;
		padding-bottom: 16px;
		margin-bottom: 8px;
		border-bottom: 1px solid var(--line);
		font-size: 16px;
		letter-spacing: 0.08em;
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
		align-items: flex-start;
		gap: 12px;
	}

	.footer-brand strong {
		font-size: 16px;
		letter-spacing: 0.08em;
	}

	.footer-brand p {
		margin-top: 4px;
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

		.menu-btn {
			display: inline-flex;
		}

		.header-inner {
			justify-content: space-between;
		}
	}

	@media (max-width: 600px) {
		.account-link {
			padding: 7px 9px;
		}
	}
</style>
