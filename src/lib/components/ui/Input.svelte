<script module lang="ts">
	export type InputSize = 'small' | 'middle' | 'large';
	export type InputStatus = 'error' | 'warning';
</script>

<script lang="ts">
	import { Eye, EyeOff, X } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import './ui.css';

	let {
		value = $bindable(''),
		size = 'middle',
		placeholder = '',
		status,
		disabled = false,
		readonly = false,
		required = false,
		password = false,
		allowClear = false,
		showPasswordToggle = true,
		prefix,
		suffix,
		id,
		name,
		autocomplete,
		maxlength,
		inputmode,
		ariaLabel,
		class: className = '',
		oninput,
		onchange,
		onfocus,
		onblur,
		onkeydown,
		onClear
	}: {
		value?: string;
		size?: InputSize;
		placeholder?: string;
		status?: InputStatus;
		disabled?: boolean;
		readonly?: boolean;
		required?: boolean;
		/** 密码输入框，默认 false（普通文本） */
		password?: boolean;
		allowClear?: boolean;
		/** password 时是否显示明文切换按钮，默认 true */
		showPasswordToggle?: boolean;
		prefix?: Snippet;
		suffix?: Snippet;
		id?: string;
		name?: string;
		autocomplete?: HTMLInputAttributes['autocomplete'];
		maxlength?: number;
		inputmode?: 'text' | 'email' | 'numeric' | 'tel' | 'search' | 'url';
		ariaLabel?: string;
		class?: string;
		oninput?: (event: Event) => void;
		onchange?: (event: Event) => void;
		onfocus?: (event: FocusEvent) => void;
		onblur?: (event: FocusEvent) => void;
		onkeydown?: (event: KeyboardEvent) => void;
		onClear?: () => void;
	} = $props();

	let visible = $state(false);
	let inputEl: HTMLInputElement | undefined = $state();

	let isPassword = $derived(password);
	let effectiveType = $derived(isPassword && !visible ? 'password' : 'text');
	let classes = $derived([
		'ui-input-wrap',
		`ui-input-${size}`,
		status && `ui-input-${status}`,
		disabled && 'ui-input-disabled',
		className
	]);

	function toggleVisibility(event: MouseEvent) {
		event.preventDefault();
		visible = !visible;
		inputEl?.focus();
	}

	function clear() {
		value = '';
		onClear?.();
		inputEl?.focus();
	}
</script>

<div class={classes}>
	{#if prefix}<span class="ui-input-affix">{@render prefix()}</span>{/if}
	<input
		bind:this={inputEl}
		bind:value
		{id}
		{name}
		{placeholder}
		{disabled}
		{readonly}
		{required}
		{autocomplete}
		{maxlength}
		{inputmode}
		type={effectiveType}
		aria-label={ariaLabel}
		aria-invalid={status === 'error' || undefined}
		{oninput}
		{onchange}
		{onfocus}
		{onblur}
		{onkeydown}
	/>
	{#if isPassword && showPasswordToggle}
		<button
			type="button"
			class="ui-input-affix ui-input-action"
			aria-label={visible ? '隐藏密码' : '显示密码'}
			aria-pressed={visible}
			{disabled}
			onmousedown={(event) => event.preventDefault()}
			onclick={toggleVisibility}
		>
			{#if visible}<EyeOff size={15} strokeWidth={1.8} />{:else}<Eye
					size={15}
					strokeWidth={1.8}
				/>{/if}
		</button>
	{/if}
	{#if allowClear && value !== '' && !disabled && !readonly}
		<button
			type="button"
			class="ui-input-affix ui-input-action"
			aria-label="清空"
			onmousedown={(event) => event.preventDefault()}
			onclick={clear}
		>
			<X size={14} strokeWidth={2} />
		</button>
	{/if}
	{#if suffix}<span class="ui-input-affix">{@render suffix()}</span>{/if}
</div>

<style>
	.ui-input-wrap {
		display: flex;
		align-items: center;
		width: 100%;
		min-width: 0;
		box-sizing: border-box;
		gap: 6px;
		padding: 0 11px;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		color: var(--ui-color-text);
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		transition:
			border-color var(--ui-motion),
			box-shadow var(--ui-motion);
	}

	.ui-input-wrap:hover:not(.ui-input-disabled) {
		border-color: var(--ui-color-primary-hover);
	}

	.ui-input-wrap:focus-within {
		border-color: var(--ui-color-primary);
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.ui-input-small {
		height: var(--ui-control-height-sm);
		padding: 0 7px;
		font-size: 12px;
	}

	.ui-input-middle {
		height: var(--ui-control-height-md);
	}

	.ui-input-large {
		height: var(--ui-control-height-lg);
		padding: 0 14px;
		font-size: 16px;
	}

	.ui-input-wrap input {
		flex: 1;
		min-width: 0;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		outline: none;
		background: transparent;
		color: inherit;
		font: inherit;
	}

	.ui-input-wrap input::placeholder {
		color: var(--ui-color-text-tertiary);
	}

	.ui-input-affix {
		display: inline-flex;
		align-items: center;
		flex: none;
		color: var(--ui-color-text-tertiary);
	}

	.ui-input-action {
		padding: 2px;
		border: 0;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: var(--ui-color-text-tertiary);
		cursor: pointer;
		transition: color var(--ui-motion);
	}

	.ui-input-action:hover:not(:disabled) {
		color: var(--ui-color-text-secondary);
	}

	.ui-input-action:focus-visible {
		outline: 2px solid var(--ui-color-primary);
		outline-offset: 1px;
	}

	.ui-input-error {
		border-color: var(--ui-color-error);
	}
	.ui-input-error:hover:not(.ui-input-disabled),
	.ui-input-error:focus-within {
		border-color: var(--ui-color-error-hover);
		box-shadow: 0 0 0 2px var(--ui-color-error-bg);
	}

	.ui-input-warning {
		border-color: var(--ui-color-warning);
	}
	.ui-input-warning:hover:not(.ui-input-disabled),
	.ui-input-warning:focus-within {
		border-color: var(--ui-color-warning);
		box-shadow: 0 0 0 2px var(--ui-color-warning-bg);
	}

	.ui-input-disabled {
		background: var(--ui-color-fill);
		color: var(--ui-color-text-tertiary);
		cursor: not-allowed;
	}

	.ui-input-disabled input {
		cursor: not-allowed;
	}
</style>
