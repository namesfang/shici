<script module lang="ts">
	export type SegmentedValue = string | number;
	export type SegmentedSize = 'small' | 'middle' | 'large';
	export type SegmentedShape = 'default' | 'round';
	export type SegmentedOption = {
		label: string;
		value: SegmentedValue;
		disabled?: boolean;
	};
	export type SegmentedOptionInput = SegmentedValue | SegmentedOption;
</script>

<script lang="ts">
	import './ui.css';

	let {
		options,
		value = $bindable<SegmentedValue | undefined>(undefined),
		size = 'middle',
		shape = 'default',
		block = false,
		disabled = false,
		name,
		ariaLabel,
		class: className = '',
		onchange
	}: {
		options: SegmentedOptionInput[];
		value?: SegmentedValue;
		size?: SegmentedSize;
		shape?: SegmentedShape;
		block?: boolean;
		disabled?: boolean;
		name?: string;
		ariaLabel?: string;
		class?: string;
		onchange?: (value: SegmentedValue) => void;
	} = $props();

	const autoName = $props.id();
	let trackEl: HTMLDivElement | undefined = $state();
	let thumb = $state({ left: 0, width: 0 });

	let groupName = $derived(name ?? autoName);
	let items = $derived(
		options.map((option) =>
			typeof option === 'object' ? option : { label: String(option), value: option }
		)
	);
	let thumbReady = $derived(items.some((item) => item.value === value));
	let classes = $derived([
		'ui-segmented',
		`ui-segmented-${size}`,
		`ui-segmented-${shape}`,
		block && 'ui-segmented-block',
		disabled && 'ui-segmented-disabled',
		className
	]);

	function measure() {
		if (!trackEl) return;
		const nodes = trackEl.querySelectorAll<HTMLElement>('.ui-segmented-item');
		const target = items.findIndex((item) => item.value === value);
		const el = target >= 0 ? nodes[target] : undefined;
		if (!el) {
			thumb = { left: 0, width: 0 };
			return;
		}
		thumb = { left: el.offsetLeft, width: el.offsetWidth };
	}

	// value / items 变化或尺寸变化时重新测量滑块位置
	$effect(() => {
		measure();
	});

	$effect(() => {
		if (!trackEl) return;
		const observer = new ResizeObserver(measure);
		observer.observe(trackEl);
		trackEl
			.querySelectorAll<HTMLElement>('.ui-segmented-item')
			.forEach((el) => observer.observe(el));
		return () => observer.disconnect();
	});

	function select(option: SegmentedOption, checked: boolean) {
		if (!checked || disabled || option.disabled || option.value === value) return;
		value = option.value;
		onchange?.(option.value);
	}
</script>

<div class={classes} role="radiogroup" aria-label={ariaLabel} aria-disabled={disabled || undefined}>
	<div class="ui-segmented-track" bind:this={trackEl}>
		{#if thumbReady}
			<span
				class="ui-segmented-thumb"
				aria-hidden="true"
				style:transform={`translateX(${thumb.left}px)`}
				style:width={`${thumb.width}px`}
			></span>
		{/if}
		{#each items as option (option.value)}
			<label
				class={[
					'ui-segmented-item',
					option.value === value && 'is-selected',
					option.disabled && 'is-disabled'
				]}
			>
				<input
					type="radio"
					class="ui-segmented-input"
					name={groupName}
					value={String(option.value)}
					checked={option.value === value}
					disabled={disabled || option.disabled}
					onchange={(event) => select(option, event.currentTarget.checked)}
				/>
				<span class="ui-segmented-label">{option.label}</span>
			</label>
		{/each}
	</div>
</div>

<style>
	.ui-segmented {
		display: inline-block;
		max-width: 100%;
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		color: var(--ui-color-text);
		line-height: 1;
	}

	.ui-segmented-block {
		display: block;
		width: 100%;
	}

	.ui-segmented-track {
		position: relative;
		display: inline-flex;
		align-items: center;
		max-width: 100%;
		padding: 2px;
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg-hover);
		vertical-align: middle;
	}

	.ui-segmented-block .ui-segmented-track {
		display: flex;
		width: 100%;
	}

	.ui-segmented-thumb {
		position: absolute;
		top: 2px;
		bottom: 2px;
		left: 0;
		z-index: 0;
		border-radius: var(--ui-radius-sm);
		background: var(--ui-color-bg);
		box-shadow: var(--ui-shadow-sm);
		pointer-events: none;
		transition:
			transform var(--ui-motion) cubic-bezier(0.645, 0.045, 0.355, 1),
			width var(--ui-motion) cubic-bezier(0.645, 0.045, 0.355, 1);
	}

	.ui-segmented-item {
		position: relative;
		z-index: 1;
		display: inline-flex;
		flex: 1 0 auto;
		align-items: center;
		justify-content: center;
		min-width: 0;
		height: 28px;
		padding: 0 11px;
		border-radius: var(--ui-radius-sm);
		color: var(--ui-color-text-secondary);
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
		transition: color var(--ui-motion);
	}

	.ui-segmented-block .ui-segmented-item {
		flex: 1 1 0;
	}

	.ui-segmented-item:hover:not(.is-disabled):not(.is-selected) {
		color: var(--ui-color-text);
	}

	.ui-segmented-item.is-selected {
		color: var(--ui-color-text);
	}

	.ui-segmented-item.is-disabled {
		color: var(--ui-color-text-tertiary);
		cursor: not-allowed;
	}

	.ui-segmented-input {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		padding: 0;
		border: 0;
		opacity: 0;
		pointer-events: none;
	}

	.ui-segmented-item:has(.ui-segmented-input:focus-visible) {
		outline: 2px solid var(--ui-color-primary);
		outline-offset: 0;
	}

	.ui-segmented-label {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	/* 圆角胶囊形状 */
	.ui-segmented-round .ui-segmented-track,
	.ui-segmented-round .ui-segmented-thumb,
	.ui-segmented-round .ui-segmented-item {
		border-radius: 999px;
	}

	/* 尺寸 */
	.ui-segmented-small .ui-segmented-item {
		height: 24px;
		padding: 0 8px;
		font-size: 12px;
	}

	.ui-segmented-large .ui-segmented-item {
		height: 32px;
		padding: 0 14px;
		font-size: 16px;
	}

	/* 整组禁用 */
	.ui-segmented-disabled .ui-segmented-item {
		color: var(--ui-color-text-tertiary);
		cursor: not-allowed;
	}

	.ui-segmented-disabled .ui-segmented-thumb {
		background: var(--ui-color-fill);
		box-shadow: none;
	}
</style>
