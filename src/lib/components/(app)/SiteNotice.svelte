<script lang="ts">
	let { text }: { text: string } = $props();

	let content = $derived(text.trim());
</script>

{#if content}
	<aside class="site-notice" role="status" aria-label="网站升级告示">
		<span class="notice-badge">升级告示</span>
		<p class="notice-text">{content}</p>
	</aside>
{/if}

<style>
	.site-notice {
		display: flex;
		align-items: flex-start;
		gap: 14px;
		padding: 14px 20px;
		border: 1px solid var(--line);
		border-left: 3px solid var(--cinnabar);
		border-radius: var(--radius);
		background: var(--paper-raised);
		box-shadow: var(--shadow-sm);
		text-align: left;
	}

	.notice-badge {
		flex: none;
		margin-top: 3px;
		padding: 2px 10px;
		border-radius: 999px;
		background: var(--cinnabar-wash);
		color: var(--cinnabar-deep);
		font-family: var(--font-sans);
		font-size: 11px;
		font-weight: 600;
		line-height: 1.7;
		letter-spacing: 0.12em;
		white-space: nowrap;
	}

	.notice-text {
		flex: 1;
		min-width: 0;
		font-size: 14px;
		line-height: 1.9;
		letter-spacing: 0.04em;
		color: var(--ink-soft);
		white-space: pre-line;
		overflow-wrap: anywhere;
	}

	@media (max-width: 600px) {
		.site-notice {
			gap: 10px;
			padding: 12px 14px;
		}

		.notice-text {
			font-size: 13px;
		}
	}
</style>
