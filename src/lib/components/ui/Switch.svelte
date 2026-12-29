<script module lang="ts">
	export type SwitchSize = 'small' | 'default' | 'large';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import './ui.css';

	let {
		checked = $bindable(false),
		size = 'default',
		disabled = false,
		loading = false,
		checkedChildren,
		unCheckedChildren,
		name,
		id,
		ariaLabel,
		class: className = '',
		onchange
	}: {
		checked?: boolean;
		size?: SwitchSize;
		disabled?: boolean;
		loading?: boolean;
		checkedChildren?: Snippet | string;
		unCheckedChildren?: Snippet | string;
		name?: string;
		id?: string;
		ariaLabel?: string;
		class?: string;
		onchange?: (checked: boolean) => void;
	} = $props();

	let isDisabled = $derived(disabled || loading);
	let classes = $derived([
		'ui-switch',
		`ui-switch-${size}`,
		checked && 'ui-switch-checked',
		isDisabled && 'ui-switch-disabled',
		className
	]);

	function toggle() {
		if (isDisabled) return;
		checked = !checked;
		onchange?.(checked);
	}
</script>

{#if name}<input type="hidden" {name} value={checked ? '1' : '0'} />{/if}

<button
	{id}
	type="button"
	role="switch"
	aria-checked={checked}
	aria-label={ariaLabel}
	aria-busy={loading || undefined}
	disabled={isDisabled}
	class={classes}
	onclick={toggle}
>
	<span class="ui-switch-handle">
		{#if loading}<span class="ui-switch-spinner" aria-hidden="true"></span>{/if}
	</span>
	<span class="ui-switch-text">
		{#if checked}
			{#if typeof checkedChildren === 'string'}
				{checkedChildren}
			{:else if checkedChildren}
				{@render checkedChildren()}
			{/if}
		{:else if typeof unCheckedChildren === 'string'}
			{unCheckedChildren}
		{:else if unCheckedChildren}
			{@render unCheckedChildren()}
		{/if}
	</span>
</button>

<style>
	.ui-switch {
		position: relative;
		display: inline-flex;
		align-items: center;
		width: 44px;
		height: 22px;
		padding: 0;
		border: 0;
		border-radius: 999px;
		background: var(--ui-color-text-tertiary);
		vertical-align: middle;
		font-family: var(--ui-font);
		line-height: 1;
		cursor: pointer;
		transition: background var(--ui-motion);
	}

	.ui-switch:focus-visible {
		outline: none;
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.ui-switch-checked {
		background: var(--ui-color-primary);
	}

	.ui-switch-handle {
		position: absolute;
		top: 2px;
		left: 2px;
		z-index: 1;
		width: 18px;
		height: 18px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--ui-color-bg);
		box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
		transition: transform var(--ui-motion);
	}

	.ui-switch-checked .ui-switch-handle {
		transform: translateX(22px);
	}

	.ui-switch-text {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--ui-color-text-inverse);
		font-size: 11px;
		white-space: nowrap;
		pointer-events: none;
	}

	.ui-switch:not(.ui-switch-checked) .ui-switch-text {
		padding-left: 18px;
	}

	.ui-switch-checked .ui-switch-text {
		padding-right: 18px;
	}

	.ui-switch-small {
		width: 28px;
		height: 16px;
	}
	.ui-switch-small .ui-switch-handle {
		width: 12px;
		height: 12px;
	}
	.ui-switch-small.ui-switch-checked .ui-switch-handle {
		transform: translateX(12px);
	}
	.ui-switch-small .ui-switch-text {
		font-size: 9px;
	}

	.ui-switch-large {
		width: 56px;
		height: 28px;
	}
	.ui-switch-large .ui-switch-handle {
		width: 24px;
		height: 24px;
	}
	.ui-switch-large.ui-switch-checked .ui-switch-handle {
		transform: translateX(28px);
	}
	.ui-switch-large .ui-switch-text {
		font-size: 12px;
	}

	.ui-switch-disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.ui-switch-spinner {
		width: 10px;
		height: 10px;
		border: 1.5px solid var(--ui-color-primary);
		border-top-color: transparent;
		border-radius: 50%;
		animation: ui-switch-spin 0.7s linear infinite;
	}

	@keyframes ui-switch-spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
