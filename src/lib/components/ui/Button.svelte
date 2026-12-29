<script module lang="ts">
	export type ButtonType = 'primary' | 'default' | 'dashed' | 'text' | 'link';
	export type ButtonSize = 'small' | 'middle' | 'large';
	export type ButtonShape = 'default' | 'circle' | 'round';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import './ui.css';

	let {
		type = 'default',
		size = 'middle',
		shape = 'default',
		htmlType = 'button',
		icon,
		children,
		href,
		target,
		rel,
		id,
		name,
		form,
		title,
		style,
		ariaLabel,
		disabled = false,
		loading = false,
		danger = false,
		ghost = false,
		block = false,
		class: className = '',
		onclick
	}: {
		type?: ButtonType;
		size?: ButtonSize;
		shape?: ButtonShape;
		/** 原生 button 的 type，避免与外观 type 冲突 */
		htmlType?: 'button' | 'submit' | 'reset';
		icon?: Snippet;
		children?: Snippet;
		href?: string;
		target?: string;
		rel?: string;
		id?: string;
		name?: string;
		form?: string;
		title?: string;
		style?: string;
		ariaLabel?: string;
		disabled?: boolean;
		loading?: boolean;
		danger?: boolean;
		ghost?: boolean;
		block?: boolean;
		class?: string;
		onclick?: (event: MouseEvent) => void;
	} = $props();

	let isDisabled = $derived(disabled || loading);
	let classes = $derived([
		'ui-btn',
		`ui-btn-${type}`,
		`ui-btn-${size}`,
		shape !== 'default' && `ui-btn-${shape}`,
		danger && 'ui-btn-danger',
		ghost && 'ui-btn-ghost',
		block && 'ui-btn-block',
		loading && 'ui-btn-loading',
		className
	]);

	function handleClick(event: MouseEvent) {
		if (isDisabled) {
			event.preventDefault();
			event.stopPropagation();
			return;
		}
		onclick?.(event);
	}
</script>

{#if href}
	<a
		{id}
		{href}
		{target}
		{rel}
		{title}
		{style}
		class={classes}
		aria-label={ariaLabel}
		aria-disabled={isDisabled || undefined}
		tabindex={isDisabled ? -1 : undefined}
		onclick={handleClick}
	>
		{#if loading}
			<span class="ui-spinner" aria-hidden="true"></span>
		{:else if icon}
			{@render icon()}
		{/if}
		{#if children}<span class="ui-btn-label">{@render children()}</span>{/if}
	</a>
{:else}
	<button
		{id}
		{name}
		{form}
		{title}
		{style}
		type={htmlType}
		class={classes}
		aria-label={ariaLabel}
		disabled={isDisabled}
		onclick={handleClick}
	>
		{#if loading}
			<span class="ui-spinner" aria-hidden="true"></span>
		{:else if icon}
			{@render icon()}
		{/if}
		{#if children}<span class="ui-btn-label">{@render children()}</span>{/if}
	</button>
{/if}

<style>
	.ui-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		white-space: nowrap;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		color: var(--ui-color-text);
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		font-weight: 400;
		line-height: 1.4;
		box-shadow: 0 2px 0 rgba(0, 0, 0, 0.02);
		user-select: none;
		cursor: pointer;
		transition:
			color var(--ui-motion),
			background var(--ui-motion),
			border-color var(--ui-motion),
			box-shadow var(--ui-motion);
	}

	.ui-btn:focus-visible {
		outline: none;
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.ui-btn-small {
		height: var(--ui-control-height-sm);
		padding: 0 8px;
		font-size: 12px;
	}

	.ui-btn-middle {
		height: var(--ui-control-height-md);
		padding: 0 16px;
	}

	.ui-btn-large {
		height: var(--ui-control-height-lg);
		padding: 0 24px;
		font-size: 16px;
	}

	.ui-btn-round {
		border-radius: 999px;
	}

	.ui-btn-circle {
		border-radius: 50%;
		padding: 0;
		aspect-ratio: 1;
	}

	.ui-btn-circle.ui-btn-small {
		width: var(--ui-control-height-sm);
	}
	.ui-btn-circle.ui-btn-middle {
		width: var(--ui-control-height-md);
	}
	.ui-btn-circle.ui-btn-large {
		width: var(--ui-control-height-lg);
	}
	.ui-btn-circle .ui-btn-label {
		display: none;
	}

	.ui-btn-block {
		display: flex;
		width: 100%;
	}

	.ui-btn-default:hover:not(:disabled):not([aria-disabled='true']),
	.ui-btn-dashed:hover:not(:disabled):not([aria-disabled='true']) {
		color: var(--ui-color-primary);
		border-color: var(--ui-color-primary);
	}

	.ui-btn-dashed {
		border-style: dashed;
		box-shadow: none;
	}

	.ui-btn-primary {
		background: var(--ui-color-primary);
		border-color: var(--ui-color-primary);
		color: var(--ui-color-text-inverse);
		box-shadow: 0 2px 0 rgba(5, 145, 255, 0.1);
	}

	.ui-btn-primary:hover:not(:disabled):not([aria-disabled='true']) {
		background: var(--ui-color-primary-hover);
		border-color: var(--ui-color-primary-hover);
	}

	.ui-btn-text {
		background: transparent;
		border-color: transparent;
		box-shadow: none;
		color: var(--ui-color-text);
	}

	.ui-btn-text:hover:not(:disabled):not([aria-disabled='true']) {
		background: var(--ui-color-bg-hover);
	}

	.ui-btn-link {
		border-color: transparent;
		box-shadow: none;
		color: var(--ui-color-primary);
	}

	.ui-btn-link:hover:not(:disabled):not([aria-disabled='true']) {
		color: var(--ui-color-primary-hover);
		text-decoration: underline;
	}

	.ui-btn-danger:not(.ui-btn-primary):not(.ui-btn-link):not(.ui-btn-text) {
		color: var(--ui-color-error);
		border-color: var(--ui-color-error);
	}

	.ui-btn-danger:not(.ui-btn-primary):not(.ui-btn-link):not(.ui-btn-text):hover:not(:disabled):not(
			[aria-disabled='true']
		) {
		background: var(--ui-color-error);
		color: var(--ui-color-text-inverse);
	}

	.ui-btn-danger.ui-btn-primary {
		background: var(--ui-color-error);
		border-color: var(--ui-color-error);
	}

	.ui-btn-danger.ui-btn-primary:hover:not(:disabled):not([aria-disabled='true']) {
		background: var(--ui-color-error-hover);
		border-color: var(--ui-color-error-hover);
	}

	.ui-btn-danger.ui-btn-text,
	.ui-btn-danger.ui-btn-link {
		color: var(--ui-color-error);
	}

	.ui-btn-ghost {
		background: transparent;
		border-color: currentColor;
		box-shadow: none;
	}

	.ui-btn:disabled,
	.ui-btn[aria-disabled='true'] {
		color: var(--ui-color-text-tertiary);
		background: var(--ui-color-fill);
		border-color: var(--ui-color-border);
		box-shadow: none;
		cursor: not-allowed;
	}

	.ui-btn-ghost:disabled,
	.ui-btn-text:disabled,
	.ui-btn-link:disabled,
	.ui-btn-ghost[aria-disabled='true'],
	.ui-btn-text[aria-disabled='true'],
	.ui-btn-link[aria-disabled='true'] {
		background: transparent;
		border-color: transparent;
	}

	.ui-btn-loading {
		cursor: default;
	}

	.ui-btn-label {
		display: inline-flex;
		align-items: center;
	}

	.ui-spinner {
		width: 14px;
		height: 14px;
		border: 2px solid currentColor;
		border-top-color: transparent;
		border-radius: 50%;
		animation: ui-spin 0.7s linear infinite;
		flex: none;
	}

	@keyframes ui-spin {
		to {
			transform: rotate(360deg);
		}
	}
</style>
