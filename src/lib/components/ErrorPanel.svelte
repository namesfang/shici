<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '#lib/components/ui';
	import Seal from '#lib/components/Seal.svelte';

	let {
		siteTitle,
		notFoundDescription,
		errorDescription,
		showEyebrow = false
	}: {
		siteTitle: string;
		notFoundDescription: string;
		errorDescription: string;
		showEyebrow?: boolean;
	} = $props();

	let status = $derived(page.status);
	let isNotFound = $derived(status === 404);
	let title = $derived(isNotFound ? '页面未找到' : '页面暂时出错');
	let heading = $derived(isNotFound ? '误入藕花深处' : '云深不知处');
	let description = $derived(isNotFound ? notFoundDescription : errorDescription);

	function handleReload() {
		window.location.reload();
	}
</script>

<svelte:head>
	<title>{title} · {siteTitle}</title>
	<meta name="robots" content="noindex, follow" />
</svelte:head>

<section class="error-panel" aria-labelledby="error-heading">
	<div class="error-mark" aria-hidden="true">
		<span class="error-code">{status}</span>
		<span class="error-seal">
			<Seal text={isNotFound ? '迷' : '歇'} size="lg" solid />
		</span>
	</div>

	{#if showEyebrow}
		<p class="eyebrow">{status} · {title}</p>
	{/if}
	<h1 id="error-heading">{heading}</h1>
	<p class="error-desc">{description}</p>

	<div class="error-actions">
		{#if isNotFound}
			<Button href="/" type="primary" size="large" shape="round">回到首页</Button>
			<Button href="/author" size="large" shape="round">诗人名录</Button>
		{:else}
			<Button type="primary" size="large" shape="round" onclick={handleReload}>重新加载</Button>
			<Button href="/" size="large" shape="round">回到首页</Button>
		{/if}
	</div>
</section>

<style>
	.error-panel {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		text-align: center;
	}

	.error-mark {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		margin-bottom: 14px;
	}

	.error-code {
		font-family: var(--font-serif);
		font-size: clamp(5rem, 18vw, 9.5rem);
		font-weight: 700;
		letter-spacing: 0.12em;
		line-height: 1;
		color: var(--cinnabar);
		opacity: 0.16;
		user-select: none;
		white-space: nowrap;
	}

	.error-seal {
		position: absolute;
		right: -6px;
		bottom: 10%;
		display: inline-flex;
		transform: rotate(6deg);
	}

	.error-panel h1 {
		margin: 20px 0 16px;
		font-size: clamp(1.5rem, 4.6vw, 2.3rem);
		font-weight: 600;
		letter-spacing: 0.1em;
		line-height: 1.35;
	}

	.error-desc {
		max-width: 34em;
		font-size: 15px;
		line-height: 2.1;
		color: var(--ink-soft);
	}

	.error-actions {
		/* 桥接 UI 组件库令牌到站点宣纸墨韵主题 */
		--ui-color-primary: var(--cinnabar);
		--ui-color-primary-hover: var(--cinnabar-deep);
		--ui-color-primary-bg: var(--cinnabar-glow);
		--ui-color-text: var(--ink);
		--ui-color-text-inverse: var(--ink-inverse);
		--ui-color-bg: var(--paper-raised);
		--ui-color-bg-hover: var(--cinnabar-wash);
		--ui-color-border: var(--line);
		--ui-font: var(--font-sans);
		--ui-control-height-lg: 44px;

		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 14px;
		margin-top: 36px;
	}

	.error-actions :global(.ui-btn-primary) {
		box-shadow: none;
	}

	.error-actions :global(.ui-btn-large) {
		font-size: 15px;
		letter-spacing: 0.08em;
	}

	@media (max-width: 720px) {
		.error-seal {
			right: 0;
		}

		.error-actions {
			gap: 12px;
			margin-top: 28px;
		}
	}
</style>
