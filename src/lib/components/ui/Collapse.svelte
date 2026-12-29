<script module lang="ts">
	import type { Snippet } from 'svelte';

	export type CollapseKey = string;
	export type CollapseActiveKey = CollapseKey | CollapseKey[];
	export type CollapseSize = 'small' | 'middle' | 'large';
	export type CollapseExpandIconPosition = 'start' | 'end';
	export type CollapseItem = {
		key: CollapseKey;
		/** 标题文本或渲染片段，片段参数为当前条目 */
		label: string | Snippet<[CollapseItem]>;
		/** 标题右侧附加内容，片段参数为当前条目 */
		extra?: string | Snippet<[CollapseItem]>;
		/** 面板内容，片段参数为当前条目 */
		children?: Snippet<[CollapseItem]>;
		disabled?: boolean;
		/** 为 false 时单独隐藏该条目的箭头 */
		showArrow?: boolean;
	};
</script>

<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import './ui.css';

	let {
		items,
		activeKey = $bindable<CollapseActiveKey>([]),
		accordion = false,
		bordered = true,
		ghost = false,
		size = 'middle',
		expandIconPosition = 'start',
		showArrow = true,
		ariaLabel,
		class: className = '',
		onchange
	}: {
		items: CollapseItem[];
		/** 展开的条目 key，支持单个 key 或 key 数组，支持双向绑定 */
		activeKey?: CollapseActiveKey;
		/** 手风琴模式：同一时间只展开一个条目 */
		accordion?: boolean;
		bordered?: boolean;
		ghost?: boolean;
		size?: CollapseSize;
		expandIconPosition?: CollapseExpandIconPosition;
		showArrow?: boolean;
		ariaLabel?: string;
		class?: string;
		onchange?: (keys: CollapseKey[]) => void;
	} = $props();

	const baseId = $props.id();

	let openKeys = $derived(Array.isArray(activeKey) ? activeKey : activeKey ? [activeKey] : []);
	let classes = $derived([
		'ui-collapse',
		`ui-collapse-${size}`,
		!bordered && 'ui-collapse-borderless',
		ghost && 'ui-collapse-ghost',
		expandIconPosition === 'end' && 'ui-collapse-icon-end',
		className
	]);

	function toggle(item: CollapseItem) {
		if (item.disabled) return;

		const open = openKeys.includes(item.key);
		let next: CollapseKey[];
		if (accordion) {
			next = open ? [] : [item.key];
		} else {
			next = open ? openKeys.filter((key) => key !== item.key) : [...openKeys, item.key];
		}

		const scalar = typeof activeKey === 'string';
		activeKey = scalar ? (next[0] ?? '') : next;
		onchange?.(next);
	}
</script>

<div class={classes} role="group" aria-label={ariaLabel}>
	{#each items as item (item.key)}
		{let open = $derived(openKeys.includes(item.key))}
		<div class={['ui-collapse-item', open && 'is-active', item.disabled && 'is-disabled']}>
			<button
				type="button"
				class="ui-collapse-header"
				id={`${baseId}-header-${item.key}`}
				aria-expanded={open}
				aria-controls={`${baseId}-panel-${item.key}`}
				disabled={item.disabled}
				onclick={() => toggle(item)}
			>
				{#if showArrow && item.showArrow !== false && expandIconPosition === 'start'}
					<span class={['ui-collapse-arrow', open && 'is-open']} aria-hidden="true">
						<ChevronRight size={14} strokeWidth={2} />
					</span>
				{/if}

				<span class="ui-collapse-label">
					{#if typeof item.label === 'string'}
						{item.label}
					{:else}
						{@render item.label(item)}
					{/if}
				</span>

				{#if item.extra}
					<span class="ui-collapse-extra">
						{#if typeof item.extra === 'string'}
							{item.extra}
						{:else}
							{@render item.extra(item)}
						{/if}
					</span>
				{/if}

				{#if showArrow && item.showArrow !== false && expandIconPosition === 'end'}
					<span class={['ui-collapse-arrow', open && 'is-open']} aria-hidden="true">
						<ChevronRight size={14} strokeWidth={2} />
					</span>
				{/if}
			</button>

			<div
				class="ui-collapse-panel"
				id={`${baseId}-panel-${item.key}`}
				role="region"
				aria-labelledby={`${baseId}-header-${item.key}`}
				aria-hidden={open ? undefined : 'true'}
				inert={!open}
			>
				<div class="ui-collapse-panel-clip">
					<div class="ui-collapse-panel-box">
						{#if item.children}
							{@render item.children(item)}
						{/if}
					</div>
				</div>
			</div>
		</div>
	{/each}
</div>

<style>
	.ui-collapse {
		box-sizing: border-box;
		overflow: hidden;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius-lg);
		background: var(--ui-color-bg);
		color: var(--ui-color-text);
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
	}

	.ui-collapse-borderless,
	.ui-collapse-ghost {
		overflow: visible;
		border: 0;
		border-radius: 0;
		background: transparent;
	}

	.ui-collapse-item {
		box-sizing: border-box;
	}

	.ui-collapse-item + .ui-collapse-item {
		border-top: 1px solid var(--ui-color-split);
	}

	.ui-collapse-borderless > .ui-collapse-item + .ui-collapse-item,
	.ui-collapse-ghost > .ui-collapse-item + .ui-collapse-item {
		border-top: 0;
	}

	.ui-collapse-header {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		padding: 12px 16px;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-weight: 500;
		line-height: 1.5715;
		text-align: left;
		cursor: pointer;
		transition:
			background var(--ui-motion),
			color var(--ui-motion);
	}

	.ui-collapse-header:hover:not(:disabled) {
		background: var(--ui-color-bg-hover);
	}

	.ui-collapse-header:focus-visible {
		outline: 2px solid var(--ui-color-primary);
		outline-offset: -2px;
	}

	.ui-collapse-header:disabled {
		color: var(--ui-color-text-tertiary);
		cursor: not-allowed;
	}

	.ui-collapse-arrow {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		color: var(--ui-color-text-tertiary);
		transition: transform var(--ui-motion);
	}

	.ui-collapse-arrow.is-open {
		transform: rotate(90deg);
	}

	.ui-collapse-label {
		flex: 1;
		min-width: 0;
	}

	.ui-collapse-extra {
		flex: none;
		color: var(--ui-color-text-secondary);
		font-weight: 400;
	}

	.ui-collapse-panel {
		display: grid;
		grid-template-rows: 0fr;
		transition: grid-template-rows var(--ui-motion) ease;
	}

	.ui-collapse-item.is-active > .ui-collapse-panel {
		grid-template-rows: 1fr;
	}

	.ui-collapse-panel-clip {
		min-height: 0;
		overflow: hidden;
	}

	.ui-collapse-panel-box {
		padding: 4px 16px 16px;
		color: var(--ui-color-text-secondary);
	}

	.ui-collapse-small .ui-collapse-header {
		padding: 8px 12px;
		font-size: 13px;
	}

	.ui-collapse-small .ui-collapse-panel-box {
		padding: 4px 12px 12px;
	}

	.ui-collapse-large .ui-collapse-header {
		padding: 16px 24px;
		font-size: 16px;
	}

	.ui-collapse-large .ui-collapse-panel-box {
		padding: 4px 24px 20px;
	}
</style>
