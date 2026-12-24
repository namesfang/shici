<script module lang="ts">
	export type SelectValue = string | number;
	export type SelectOption = {
		value: SelectValue;
		label: string;
		disabled?: boolean;
	};
	export type SelectSize = 'small' | 'middle' | 'large';
	export type SelectStatus = 'error' | 'warning';
</script>

<script lang="ts">
	import { ChevronDown, X } from '@lucide/svelte';
	import './ui.css';

	let {
		options,
		value = $bindable<SelectValue | null>(null),
		placeholder = '请选择',
		size = 'middle',
		disabled = false,
		allowClear = false,
		status,
		name,
		id,
		ariaLabel,
		class: className = '',
		onchange,
		onClear
	}: {
		options: SelectOption[];
		value?: SelectValue | null;
		placeholder?: string;
		size?: SelectSize;
		disabled?: boolean;
		allowClear?: boolean;
		status?: SelectStatus;
		name?: string;
		id?: string;
		ariaLabel?: string;
		class?: string;
		onchange?: (value: SelectValue | null) => void;
		onClear?: () => void;
	} = $props();

	const listId = $props.id();

	let open = $state(false);
	let root: HTMLDivElement | undefined = $state();
	let triggerEl: HTMLButtonElement | undefined = $state();
	let listEl: HTMLDivElement | undefined = $state();
	let activeIndex = $state(-1);

	let selected = $derived(options.find((option) => option.value === value));
	let enabledIndexes = $derived(
		options.flatMap((option, index) => (option.disabled ? [] : [index]))
	);
	let classes = $derived([
		'ui-select',
		`ui-select-${size}`,
		status && `ui-select-${status}`,
		disabled && 'ui-select-disabled',
		open && 'ui-select-open',
		className
	]);

	function close(focusTrigger = false) {
		open = false;
		if (focusTrigger) triggerEl?.focus();
	}

	function focusOption(index: number) {
		const nodes = listEl?.querySelectorAll<HTMLElement>('[role="option"]');
		nodes?.[index]?.focus();
	}

	function openMenu() {
		if (disabled) return;
		open = true;
		const current = options.findIndex((option) => option.value === value);
		activeIndex = enabledIndexes.includes(current) ? current : (enabledIndexes[0] ?? -1);
		requestAnimationFrame(() => focusOption(activeIndex));
	}

	function choose(index: number) {
		const option = options[index];
		if (!option || option.disabled) return;
		value = option.value;
		onchange?.(option.value);
		close(true);
	}

	function clear(event: MouseEvent) {
		event.stopPropagation();
		value = null;
		onClear?.();
		onchange?.(null);
		close(true);
	}

	function moveActive(step: 1 | -1) {
		if (!enabledIndexes.length) return;
		const pos = enabledIndexes.indexOf(activeIndex);
		const next = pos === -1 ? 0 : (pos + step + enabledIndexes.length) % enabledIndexes.length;
		activeIndex = enabledIndexes[next];
		focusOption(activeIndex);
	}

	function handleTriggerKeydown(event: KeyboardEvent) {
		if (disabled) return;
		if (
			event.key === 'ArrowDown' ||
			event.key === 'ArrowUp' ||
			event.key === 'Enter' ||
			event.key === ' '
		) {
			event.preventDefault();
			if (open && (event.key === 'Enter' || event.key === ' ')) {
				choose(activeIndex);
			} else if (!open) {
				openMenu();
			} else {
				moveActive(event.key === 'ArrowDown' ? 1 : -1);
			}
		}
	}

	function handleListKeydown(event: KeyboardEvent) {
		if (!open) return;
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			moveActive(event.key === 'ArrowDown' ? 1 : -1);
		} else if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			choose(activeIndex);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			close(true);
		} else if (event.key === 'Tab') {
			close();
		}
	}

	function handleOutsidePointerDown(event: PointerEvent) {
		if (open && root && !root.contains(event.target as Node)) close();
	}
</script>

<svelte:window onpointerdown={handleOutsidePointerDown} />

{#if name}<input type="hidden" {name} value={value ?? ''} />{/if}

<div class={classes} bind:this={root}>
	<div class="ui-select-trigger-row">
		<button
			bind:this={triggerEl}
			{id}
			type="button"
			class="ui-select-trigger"
			role="combobox"
			aria-expanded={open}
			aria-haspopup="listbox"
			aria-controls={listId}
			aria-label={ariaLabel}
			aria-invalid={status === 'error' || undefined}
			{disabled}
			onclick={() => (open ? close() : openMenu())}
			onkeydown={handleTriggerKeydown}
		>
			<span class={!selected ? 'ui-select-placeholder' : undefined}>
				{selected ? selected.label : placeholder}
			</span>
		</button>

		{#if allowClear && selected !== undefined && !disabled}
			<button
				type="button"
				class="ui-select-clear"
				aria-label="清空选择"
				onmousedown={(event) => event.preventDefault()}
				onclick={clear}
			>
				<X size={13} strokeWidth={2} />
			</button>
		{/if}

		<span class="ui-select-arrow" aria-hidden="true">
			<ChevronDown size={14} strokeWidth={2} />
		</span>
	</div>

	<div
		class="ui-select-dropdown"
		id={listId}
		role="listbox"
		aria-label={ariaLabel}
		tabindex={-1}
		bind:this={listEl}
		inert={!open}
		onkeydown={handleListKeydown}
	>
		{#if options.length === 0}
			<div class="ui-select-empty">暂无选项</div>
		{:else}
			{#each options as option, index (option.value)}
				<div
					class={[
						'ui-select-option',
						option.value === value && 'is-selected',
						index === activeIndex && 'is-active',
						option.disabled && 'is-disabled'
					]}
					role="option"
					aria-selected={option.value === value}
					aria-disabled={option.disabled || undefined}
					tabindex={-1}
					onclick={() => choose(index)}
					onkeydown={(event) => {
						if (event.key === 'Enter' || event.key === ' ') {
							event.preventDefault();
							event.stopPropagation();
							choose(index);
						}
					}}
				>
					{option.label}
				</div>
			{/each}
		{/if}
	</div>
</div>

<style>
	.ui-select {
		position: relative;
		display: inline-block;
		width: 100%;
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		color: var(--ui-color-text);
	}

	.ui-select-trigger-row {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 0 8px 0 11px;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		transition:
			border-color var(--ui-motion),
			box-shadow var(--ui-motion);
	}

	.ui-select-small .ui-select-trigger-row {
		height: var(--ui-control-height-sm);
		padding: 0 6px 0 7px;
		font-size: 12px;
	}

	.ui-select-middle .ui-select-trigger-row {
		height: var(--ui-control-height-md);
	}

	.ui-select-large .ui-select-trigger-row {
		height: var(--ui-control-height-lg);
		padding: 0 11px 0 14px;
		font-size: 16px;
	}

	.ui-select:not(.ui-select-disabled) .ui-select-trigger-row:hover {
		border-color: var(--ui-color-primary-hover);
	}

	.ui-select-open .ui-select-trigger-row,
	.ui-select:focus-within .ui-select-trigger-row {
		border-color: var(--ui-color-primary);
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.ui-select-trigger {
		flex: 1;
		min-width: 0;
		height: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		outline: none;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		cursor: pointer;
	}

	.ui-select-placeholder {
		color: var(--ui-color-text-tertiary);
	}

	.ui-select-arrow {
		display: inline-flex;
		flex: none;
		color: var(--ui-color-text-tertiary);
		transition: transform var(--ui-motion);
	}

	.ui-select-open .ui-select-arrow {
		transform: rotate(180deg);
	}

	.ui-select-clear {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: none;
		padding: 2px;
		border: 0;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: var(--ui-color-text-tertiary);
		cursor: pointer;
	}

	.ui-select-clear:hover {
		color: var(--ui-color-text-secondary);
	}

	.ui-select-dropdown {
		position: absolute;
		top: calc(100% + 4px);
		left: 0;
		right: 0;
		z-index: 90;
		max-height: 256px;
		padding: 4px;
		overflow-y: auto;
		border: 1px solid var(--ui-color-split);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		box-shadow: var(--ui-shadow-md);
		opacity: 0;
		visibility: hidden;
		transform: translateY(-4px);
		transition:
			opacity var(--ui-motion),
			transform var(--ui-motion),
			visibility var(--ui-motion);
	}

	.ui-select-open .ui-select-dropdown {
		opacity: 1;
		visibility: visible;
		transform: translateY(0);
	}

	.ui-select-option {
		padding: 5px 12px;
		border-radius: var(--ui-radius-sm);
		color: var(--ui-color-text);
		line-height: 1.57;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		cursor: pointer;
		outline: none;
		transition: background 0.15s;
	}

	.ui-select-option.is-active:not(.is-disabled) {
		background: var(--ui-color-bg-hover);
	}

	.ui-select-option.is-selected {
		color: var(--ui-color-primary);
		font-weight: 600;
		background: var(--ui-color-primary-bg);
	}

	.ui-select-option.is-disabled {
		color: var(--ui-color-text-tertiary);
		cursor: not-allowed;
	}

	.ui-select-empty {
		padding: 12px;
		text-align: center;
		color: var(--ui-color-text-tertiary);
		font-size: 12px;
	}

	.ui-select-error .ui-select-trigger-row {
		border-color: var(--ui-color-error);
	}
	.ui-select-error.ui-select-open .ui-select-trigger-row,
	.ui-select-error:focus-within .ui-select-trigger-row {
		border-color: var(--ui-color-error-hover);
		box-shadow: 0 0 0 2px var(--ui-color-error-bg);
	}

	.ui-select-warning .ui-select-trigger-row {
		border-color: var(--ui-color-warning);
	}
	.ui-select-warning.ui-select-open .ui-select-trigger-row,
	.ui-select-warning:focus-within .ui-select-trigger-row {
		box-shadow: 0 0 0 2px var(--ui-color-warning-bg);
	}

	.ui-select-disabled .ui-select-trigger-row {
		background: var(--ui-color-fill);
		cursor: not-allowed;
	}

	.ui-select-disabled .ui-select-trigger {
		color: var(--ui-color-text-tertiary);
		cursor: not-allowed;
	}

	.ui-select-disabled .ui-select-arrow {
		color: var(--ui-color-text-tertiary);
	}
</style>
