<script module lang="ts">
	export type CardSize = 'default' | 'small';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import './ui.css';

	let {
		title,
		extra,
		footer,
		children,
		bordered = true,
		hoverable = false,
		loading = false,
		size = 'default',
		class: className = ''
	}: {
		title?: Snippet | string;
		extra?: Snippet | string;
		footer?: Snippet | string;
		children: Snippet;
		bordered?: boolean;
		hoverable?: boolean;
		loading?: boolean;
		size?: CardSize;
		class?: string;
	} = $props();
</script>

<div
	class={[
		'ui-card',
		`ui-card-${size}`,
		!bordered && 'ui-card-unbordered',
		hoverable && 'ui-card-hoverable',
		className
	]}
>
	{#if title || extra}
		<div class="ui-card-head">
			<div class="ui-card-title">
				{#if typeof title === 'string'}
					{title}
				{:else if title}
					{@render title()}
				{/if}
			</div>
			{#if extra}
				<div class="ui-card-extra">
					{#if typeof extra === 'string'}
						{extra}
					{:else}
						{@render extra()}
					{/if}
				</div>
			{/if}
		</div>
	{/if}

	<div class="ui-card-body">
		{#if loading}
			<div class="ui-card-skeleton" aria-busy="true" aria-label="加载中">
				<div class="ui-skeleton-line"></div>
				<div class="ui-skeleton-line"></div>
				<div class="ui-skeleton-line short"></div>
			</div>
		{:else}
			{@render children()}
		{/if}
	</div>

	{#if footer}
		<div class="ui-card-footer">
			{#if typeof footer === 'string'}
				{footer}
			{:else}
				{@render footer()}
			{/if}
		</div>
	{/if}
</div>

<style>
	.ui-card {
		background: var(--ui-color-bg);
		border: 1px solid var(--ui-color-split);
		border-radius: var(--ui-radius-lg);
		box-shadow: var(--ui-shadow-sm);
		font-family: var(--ui-font);
		color: var(--ui-color-text);
		transition:
			box-shadow var(--ui-motion),
			transform var(--ui-motion);
	}

	.ui-card-hoverable:hover {
		box-shadow: var(--ui-shadow-md);
		transform: translateY(-2px);
	}

	.ui-card-unbordered {
		border: 0;
		box-shadow: none;
	}

	.ui-card-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 16px 24px;
		border-bottom: 1px solid var(--ui-color-split);
	}

	.ui-card-title {
		font-size: 16px;
		font-weight: 600;
		line-height: 1.5;
	}

	.ui-card-extra {
		color: var(--ui-color-text-secondary);
		font-size: var(--ui-font-size);
	}

	.ui-card-body {
		padding: 24px;
	}

	.ui-card-small .ui-card-head {
		padding: 10px 16px;
	}

	.ui-card-small .ui-card-title {
		font-size: 14px;
	}

	.ui-card-small .ui-card-body {
		padding: 16px;
	}

	.ui-card-footer {
		padding: 12px 24px;
		border-top: 1px solid var(--ui-color-split);
		color: var(--ui-color-text-secondary);
	}

	.ui-card-skeleton {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.ui-skeleton-line {
		height: 14px;
		border-radius: var(--ui-radius-sm);
		background: linear-gradient(
			90deg,
			var(--ui-color-fill) 25%,
			var(--ui-color-split) 37%,
			var(--ui-color-fill) 63%
		);
		background-size: 400% 100%;
		animation: ui-skeleton-shimmer 1.4s ease infinite;
	}

	.ui-skeleton-line.short {
		width: 60%;
	}

	@keyframes ui-skeleton-shimmer {
		0% {
			background-position: 100% 50%;
		}
		100% {
			background-position: 0 50%;
		}
	}
</style>
