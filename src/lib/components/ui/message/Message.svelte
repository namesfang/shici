<script lang="ts">
	import { getContext } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { AlertTriangle, CheckCircle2, Info, X, XCircle } from '@lucide/svelte';
	import '../ui.css';
	import { getMessageContextKey, type MessageContext } from './message.svelte.js';

	const { store } = getContext<MessageContext>(getMessageContextKey());
</script>

<div class="ui-message-container" aria-live="polite">
	{#each store.items as item (item.id)}
		<div
			class="ui-message ui-message-{item.kind}"
			role={item.kind === 'fail' ? 'alert' : 'status'}
			in:fly={{ y: -14, duration: 180 }}
			out:fade={{ duration: 140 }}
		>
			{#if item.kind === 'ok'}
				<span class="ui-message-icon"><CheckCircle2 size={16} strokeWidth={2} /></span>
			{:else if item.kind === 'fail'}
				<span class="ui-message-icon"><XCircle size={16} strokeWidth={2} /></span>
			{:else if item.kind === 'info'}
				<span class="ui-message-icon"><Info size={16} strokeWidth={2} /></span>
			{:else if item.kind === 'warn'}
				<span class="ui-message-icon"><AlertTriangle size={16} strokeWidth={2} /></span>
			{/if}
			<span class="ui-message-content">{item.content}</span>
			{#if item.closable}
				<button
					type="button"
					class="ui-message-close"
					aria-label="关闭提示"
					onclick={() => store.close(item.id)}
				>
					<X size={14} strokeWidth={2} />
				</button>
			{/if}
		</div>
	{/each}
</div>

<style>
	.ui-message-container {
		position: fixed;
		top: 20px;
		left: 50%;
		z-index: 1100;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		max-width: min(92vw, 520px);
		transform: translateX(-50%);
		pointer-events: none;
	}

	.ui-message {
		--ui-message-accent: var(--ui-color-text-secondary);
		display: flex;
		align-items: center;
		gap: 8px;
		max-width: 100%;
		padding: 10px 14px;
		border: 1px solid var(--ui-color-split);
		border-radius: var(--ui-radius-lg);
		background: var(--ui-color-bg);
		box-shadow: var(--ui-shadow-md);
		color: var(--ui-color-text);
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		line-height: 1.5;
		pointer-events: auto;
		word-break: break-word;
	}

	.ui-message-icon {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 16px;
		height: 16px;
		color: var(--ui-message-accent);
	}

	.ui-message-icon :global(svg) {
		display: block;
		width: 100%;
		height: 100%;
	}

	.ui-message-ok {
		--ui-message-accent: var(--ui-color-success);
	}

	.ui-message-fail {
		--ui-message-accent: var(--ui-color-error);
	}

	.ui-message-info {
		--ui-message-accent: var(--cinnabar, var(--ui-color-primary));
	}

	.ui-message-warn {
		--ui-message-accent: var(--ui-color-warning);
	}

	.ui-message-toast {
		border-color: transparent;
		background: var(--ui-color-text);
		color: var(--ui-color-bg);
	}

	.ui-message-content {
		min-width: 0;
		line-height: 1.5;
	}

	.ui-message-close {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: none;
		padding: 2px;
		border: 0;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: inherit;
		opacity: 0.55;
		cursor: pointer;
		transition: opacity var(--ui-motion);
	}

	.ui-message-close:hover {
		opacity: 1;
	}
</style>
