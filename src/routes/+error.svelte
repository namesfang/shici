<script lang="ts">
	import { TITLE } from '$app/env/public';
	import Brand from '#lib/components/Brand.svelte';
	import ErrorPanel from '#lib/components/ErrorPanel.svelte';
	import { defaultSiteDescription } from '#lib/seo.js';
</script>

<svelte:head>
	<meta name="description" content={defaultSiteDescription(TITLE)} />
</svelte:head>

<div class="fallback-shell">
	<header class="fallback-head">
		<div class="container">
			<a class="brand-link" href="/" aria-label="{TITLE}首页">
				<Brand solid trailing={TITLE} />
			</a>
		</div>
	</header>

	<main class="fallback-main container">
		<ErrorPanel
			siteTitle={TITLE}
			showEyebrow
			notFoundDescription="所寻的页面不在此处，或许已被移去，或从未存在。不妨回到首页，另寻一处风景。"
			errorDescription="页面暂时无法抵达，或许是服务开小差了，请稍后重新加载再试。若仍无法访问，欢迎通过联系方式告知我们。"
		/>
	</main>

	<footer class="fallback-foot container">
		<p>{TITLE} · 诗词内容免费开放，可自由复制、修改与传播 · ©2026</p>
	</footer>
</div>

<style>
	.fallback-shell {
		display: flex;
		flex-direction: column;
		min-height: 100vh;
	}

	.fallback-head {
		padding: 18px 0;
	}

	.brand-link :global(.brand-title) {
		font-size: 19px;
	}

	.fallback-main {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		max-width: 820px;
		padding: 56px 0 80px;
	}

	.fallback-foot {
		padding: 24px 0 28px;
		border-top: 1px solid var(--line);
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
		text-align: center;
	}

	@media (max-width: 720px) {
		.fallback-main {
			padding: 40px 0 56px;
		}
	}
</style>
