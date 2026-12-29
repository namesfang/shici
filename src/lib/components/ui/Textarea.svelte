<script module lang="ts">
	export type TextareaSize = 'small' | 'middle' | 'large';
	export type TextareaStatus = 'error' | 'warning';
	export type TextareaAutoSize = boolean | { minRows?: number; maxRows?: number };
</script>

<script lang="ts">
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import './ui.css';

	let {
		value = $bindable(''),
		size = 'middle',
		placeholder = '',
		status,
		rows = 3,
		disabled = false,
		readonly = false,
		required = false,
		maxlength,
		showCount = false,
		autoSize = false,
		id,
		name,
		autocomplete,
		ariaLabel,
		class: className = '',
		oninput,
		onchange,
		onfocus,
		onblur,
		onkeydown
	}: {
		value?: string;
		size?: TextareaSize;
		placeholder?: string;
		status?: TextareaStatus;
		rows?: number;
		disabled?: boolean;
		readonly?: boolean;
		required?: boolean;
		maxlength?: number;
		/** 在右下角显示字数统计，配置 maxlength 时显示 已输入 / 上限 */
		showCount?: boolean;
		/** 高度随内容自适应，可指定最小/最大行数 */
		autoSize?: TextareaAutoSize;
		id?: string;
		name?: string;
		autocomplete?: HTMLTextareaAttributes['autocomplete'];
		ariaLabel?: string;
		class?: string;
		oninput?: (event: Event) => void;
		onchange?: (event: Event) => void;
		onfocus?: (event: FocusEvent) => void;
		onblur?: (event: FocusEvent) => void;
		onkeydown?: (event: KeyboardEvent) => void;
	} = $props();

	let textareaEl: HTMLTextAreaElement | undefined = $state();

	let countText = $derived(
		maxlength != null ? `${value.length} / ${maxlength}` : `${value.length}`
	);
	let classes = $derived([
		'ui-textarea',
		`ui-textarea-${size}`,
		status && `ui-textarea-${status}`,
		disabled && 'ui-textarea-disabled',
		autoSize && 'ui-textarea-autosize',
		showCount && 'ui-textarea-with-count',
		className
	]);

	$effect(() => {
		if (!autoSize || !textareaEl) return;
		const el = textareaEl;
		void value;
		el.style.height = 'auto';
		const style = getComputedStyle(el);
		const lineHeight = Number.parseFloat(style.lineHeight) || 22;
		const paddingY =
			(Number.parseFloat(style.paddingTop) || 0) + (Number.parseFloat(style.paddingBottom) || 0);
		const config = typeof autoSize === 'object' ? autoSize : {};
		const minRows = config.minRows ?? rows;
		const maxRows = config.maxRows;
		const minHeight = minRows * lineHeight + paddingY;
		const maxHeight = maxRows ? maxRows * lineHeight + paddingY : undefined;
		const nextHeight = Math.max(el.scrollHeight, minHeight);
		el.style.height = `${maxHeight ? Math.min(nextHeight, maxHeight) : nextHeight}px`;
		el.style.overflowY = maxHeight && nextHeight > maxHeight ? 'auto' : 'hidden';
	});
</script>

<div class={classes}>
	<textarea
		bind:this={textareaEl}
		bind:value
		{id}
		{name}
		{placeholder}
		{rows}
		{disabled}
		{readonly}
		{required}
		{maxlength}
		{autocomplete}
		aria-label={ariaLabel}
		aria-invalid={status === 'error' || undefined}
		{oninput}
		{onchange}
		{onfocus}
		{onblur}
		{onkeydown}></textarea>
	{#if showCount}
		<span class="ui-textarea-count" aria-live="off">{countText}</span>
	{/if}
</div>

<style>
	.ui-textarea {
		position: relative;
		display: flex;
		width: 100%;
		min-width: 0;
		box-sizing: border-box;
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

	.ui-textarea:hover:not(.ui-textarea-disabled) {
		border-color: var(--ui-color-primary-hover);
	}

	.ui-textarea:focus-within {
		border-color: var(--ui-color-primary);
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.ui-textarea textarea {
		flex: 1;
		min-width: 0;
		width: 100%;
		padding: 8px 11px;
		border: 0;
		outline: none;
		background: transparent;
		color: inherit;
		font: inherit;
		line-height: 1.6;
		resize: vertical;
	}

	.ui-textarea textarea::placeholder {
		color: var(--ui-color-text-tertiary);
	}

	.ui-textarea-small {
		font-size: 12px;
	}

	.ui-textarea-small textarea {
		padding: 6px 7px;
	}

	.ui-textarea-large {
		font-size: 16px;
	}

	.ui-textarea-large textarea {
		padding: 10px 14px;
	}

	.ui-textarea-with-count textarea {
		padding-bottom: 24px;
	}

	.ui-textarea-autosize textarea {
		resize: none;
	}

	.ui-textarea-count {
		position: absolute;
		right: 10px;
		bottom: 6px;
		font-family: var(--ui-font);
		font-size: 12px;
		line-height: 1.5;
		color: var(--ui-color-text-tertiary);
		pointer-events: none;
		user-select: none;
	}

	.ui-textarea-error {
		border-color: var(--ui-color-error);
	}
	.ui-textarea-error:hover:not(.ui-textarea-disabled),
	.ui-textarea-error:focus-within {
		border-color: var(--ui-color-error-hover);
		box-shadow: 0 0 0 2px var(--ui-color-error-bg);
	}

	.ui-textarea-warning {
		border-color: var(--ui-color-warning);
	}
	.ui-textarea-warning:hover:not(.ui-textarea-disabled),
	.ui-textarea-warning:focus-within {
		border-color: var(--ui-color-warning);
		box-shadow: 0 0 0 2px var(--ui-color-warning-bg);
	}

	.ui-textarea-disabled {
		background: var(--ui-color-fill);
		color: var(--ui-color-text-tertiary);
		cursor: not-allowed;
	}

	.ui-textarea-disabled textarea {
		cursor: not-allowed;
	}
</style>
