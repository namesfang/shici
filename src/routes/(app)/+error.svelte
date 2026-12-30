<script lang="ts">
	import { page } from '$app/state';
	import ErrorPanel from '#lib/components/ErrorPanel.svelte';

	let siteTitle = $derived(
		(page.data.env as { TITLE?: string } | undefined)?.TITLE ?? '中华诗词网'
	);
</script>

<div class="container error-wrap">
	<ErrorPanel
		{siteTitle}
		notFoundDescription="所寻的页面不在此处，或许已被移去，或从未存在。"
		errorDescription="页面暂时无法抵达，请稍后再试。若仍无法访问，欢迎通过联系方式告知我们。"
	/>

	<div class="ink-rule closing"><span>山重水复疑无路 · 柳暗花明又一村</span></div>
</div>

<style>
	.error-wrap {
		display: flex;
		flex-direction: column;
		justify-content: center;
		max-width: 820px;
		min-height: calc(100vh - var(--header-h) - 300px);
		padding: 88px 0 64px;
	}

	.closing {
		margin-top: 88px;
		font-size: 13px;
		letter-spacing: 0.28em;
		color: var(--ink-faint);
	}

	@media (max-width: 720px) {
		.error-wrap {
			min-height: auto;
			padding: 56px 0 32px;
		}

		.closing {
			margin-top: 56px;
			font-size: 12px;
			letter-spacing: 0.16em;
		}
	}
</style>
