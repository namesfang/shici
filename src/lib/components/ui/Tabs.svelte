<script module lang="ts">
	import type { Snippet } from 'svelte';

	export type TabItem = {
		key: string;
		label: string;
		children?: Snippet;
		disabled?: boolean;
	};
	export type TabsType = 'line' | 'card';
	export type TabsSize = 'small' | 'middle' | 'large';
</script>

<script lang="ts">
	import './ui.css';

	let {
		items,
		activeKey = $bindable<string>(),
		type = 'line',
		size = 'middle',
		tabBarExtraContent,
		class: className = '',
		onchange
	}: {
		items: TabItem[];
		activeKey?: string;
		type?: TabsType;
		size?: TabsSize;
		tabBarExtraContent?: Snippet;
		class?: string;
		onchange?: (key: string) => void;
	} = $props();

	const baseId = $props.id();
	let tabListEl: HTMLDivElement | undefined = $state();

	let current = $derived(activeKey ?? items.find((item) => !item.disabled)?.key ?? '');
	let activeItem = $derived(items.find((item) => item.key === current));
	let enabledKeys = $derived(items.filter((item) => !item.disabled).map((item) => item.key));

	function select(key: string) {
		const item = items.find((entry) => entry.key === key);
		if (!item || item.disabled || key === current) return;
		activeKey = key;
		onchange?.(key);
	}

	function handleTabKeydown(event: KeyboardEvent) {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		event.preventDefault();
		if (!enabledKeys.length) return;
		const pos = enabledKeys.indexOf(current);
		const step = event.key === 'ArrowRight' ? 1 : -1;
		const next = pos === -1 ? 0 : (pos + step + enabledKeys.length) % enabledKeys.length;
		const key = enabledKeys[next];
		select(key);
		Array.from(tabListEl?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])
			.find((el) => el.dataset.tabKey === key)
			?.focus();
	}
</script>

<div class={['ui-tabs', `ui-tabs-${type}`, `ui-tabs-${size}`, className]}>
	<div
		class="ui-tabs-nav"
		role="tablist"
		tabindex={-1}
		bind:this={tabListEl}
		onkeydown={handleTabKeydown}
	>
		{#each items as item (item.key)}
			<button
				type="button"
				role="tab"
				id={`${baseId}-tab-${item.key}`}
				data-tab-key={item.key}
				class={['ui-tabs-tab', item.key === current && 'is-active']}
				aria-selected={item.key === current}
				aria-controls={`${baseId}-panel-${item.key}`}
				tabindex={item.key === current ? 0 : -1}
				disabled={item.disabled}
				onclick={() => select(item.key)}
			>
				{item.label}
			</button>
		{/each}
		{#if tabBarExtraContent}
			<div class="ui-tabs-extra">{@render tabBarExtraContent()}</div>
		{/if}
	</div>

	{#if activeItem}
		<div
			class="ui-tabs-panel"
			role="tabpanel"
			id={`${baseId}-panel-${activeItem.key}`}
			aria-labelledby={`${baseId}-tab-${activeItem.key}`}
			tabindex="0"
		>
			{#if activeItem.children}{@render activeItem.children()}{/if}
		</div>
	{/if}
</div>

<style>
	.ui-tabs {
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		color: var(--ui-color-text);
	}

	.ui-tabs-nav {
		display: flex;
		align-items: center;
		gap: 32px;
		border-bottom: 1px solid var(--ui-color-split);
	}

	.ui-tabs-tab {
		position: relative;
		padding: 12px 0;
		border: 0;
		background: transparent;
		color: var(--ui-color-text-secondary);
		font: inherit;
		white-space: nowrap;
		cursor: pointer;
		transition: color var(--ui-motion);
	}

	.ui-tabs-tab:hover:not(:disabled) {
		color: var(--ui-color-primary-hover);
	}

	.ui-tabs-tab.is-active {
		color: var(--ui-color-primary);
		font-weight: 500;
	}

	.ui-tabs-tab.is-active::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -1px;
		height: 2px;
		border-radius: 2px;
		background: var(--ui-color-primary);
	}

	.ui-tabs-tab:focus-visible {
		outline: 2px solid var(--ui-color-primary);
		outline-offset: 2px;
	}

	.ui-tabs-tab:disabled {
		color: var(--ui-color-text-tertiary);
		cursor: not-allowed;
	}

	.ui-tabs-extra {
		margin-left: auto;
	}

	.ui-tabs-panel {
		padding: 16px 0 0;
		outline: none;
	}

	.ui-tabs-small .ui-tabs-nav {
		gap: 24px;
	}
	.ui-tabs-small .ui-tabs-tab {
		padding: 8px 0;
		font-size: 12px;
	}

	.ui-tabs-large .ui-tabs-nav {
		gap: 40px;
	}
	.ui-tabs-large .ui-tabs-tab {
		padding: 16px 0;
		font-size: 16px;
	}

	/* 卡片式标签页 */
	.ui-tabs-card .ui-tabs-nav {
		gap: 4px;
		padding-left: 4px;
		background: var(--ui-color-fill);
		border-bottom: 1px solid var(--ui-color-border);
	}

	.ui-tabs-card .ui-tabs-tab {
		padding: 7px 16px;
		margin-top: 4px;
		border: 1px solid transparent;
		border-bottom: 0;
		border-radius: var(--ui-radius) var(--ui-radius) 0 0;
	}

	.ui-tabs-card .ui-tabs-tab.is-active {
		background: var(--ui-color-bg);
		border-color: var(--ui-color-border);
	}

	.ui-tabs-card .ui-tabs-tab.is-active::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -1px;
		height: 1px;
		background: var(--ui-color-bg);
	}

	.ui-tabs-card .ui-tabs-panel {
		padding: 16px;
		border: 1px solid var(--ui-color-border);
		border-top: 0;
	}
</style>
