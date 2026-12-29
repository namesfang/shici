<script module lang="ts">
	export type InputNumberSize = 'small' | 'middle' | 'large';
	export type InputNumberStatus = 'error' | 'warning';
	/** 加减按钮的位置：right 右侧上下堆叠（默认）、left 左侧上下堆叠、both 左右分列（减左加右） */
	export type InputNumberControlsPosition = 'right' | 'left' | 'both';
</script>

<script lang="ts">
	import { ChevronDown, ChevronUp, Minus, Plus } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import './ui.css';

	let {
		value = $bindable<number | null>(null),
		min,
		max,
		step = 1,
		precision,
		size = 'middle',
		status,
		placeholder = '',
		disabled = false,
		readonly = false,
		controls = true,
		controlsPosition = 'right',
		prefix,
		suffix,
		id,
		name,
		ariaLabel,
		class: className = '',
		onchange,
		/** 输入完成（失焦/步进按钮/方向键）时触发，供表单提交等场景使用；输入过程中不触发 */
		oncommit,
		oninput,
		onfocus,
		onblur,
		onkeydown
	}: {
		value?: number | null;
		/** 最小值（含），达到后禁用减少按钮 */
		min?: number;
		/** 最大值（含），达到后禁用增加按钮 */
		max?: number;
		/** 每次加减的步长，默认 1 */
		step?: number;
		/** 小数位数；未指定时按 step 的小数位处理浮点误差，不强制补零 */
		precision?: number;
		size?: InputNumberSize;
		status?: InputNumberStatus;
		placeholder?: string;
		disabled?: boolean;
		readonly?: boolean;
		/** 是否显示加减按钮，默认 true */
		controls?: boolean;
		/** 加减按钮位置，默认 right */
		controlsPosition?: InputNumberControlsPosition;
		prefix?: Snippet;
		suffix?: Snippet;
		id?: string;
		name?: string;
		ariaLabel?: string;
		class?: string;
		onchange?: (value: number | null) => void;
		oncommit?: (value: number | null) => void;
		oninput?: (event: Event) => void;
		onfocus?: (event: FocusEvent) => void;
		onblur?: (event: FocusEvent) => void;
		onkeydown?: (event: KeyboardEvent) => void;
	} = $props();

	let text = $state(formatValue(value));
	let focused = $state(false);
	let inputEl: HTMLInputElement | undefined = $state();

	let holdTimer: ReturnType<typeof setTimeout> | undefined;
	let repeatTimer: ReturnType<typeof setInterval> | undefined;
	let holding = false;

	let showControls = $derived(controls);
	let iconSize = $derived(size === 'small' ? 12 : size === 'large' ? 16 : 14);
	let atMin = $derived(value !== null && min !== undefined && value <= min);
	let atMax = $derived(value !== null && max !== undefined && value >= max);
	let minusDisabled = $derived(disabled || readonly || atMin);
	let plusDisabled = $derived(disabled || readonly || atMax);

	let classes = $derived([
		'ui-input-number',
		`ui-input-number-${size}`,
		`ui-input-number-pos-${controlsPosition}`,
		status && `ui-input-number-${status}`,
		disabled && 'ui-input-number-disabled',
		readonly && 'ui-input-number-readonly',
		className
	]);

	/** 同步外部传入的 value 到显示文本（聚焦输入期间不打断用户输入） */
	let lastSynced = value;
	$effect(() => {
		if (value !== lastSynced) {
			lastSynced = value;
			if (!focused) text = formatValue(value);
		}
	});

	$effect(() => {
		return () => stopHold();
	});

	function decimalsOf(n: number): number {
		if (!Number.isFinite(n)) return 0;
		const s = String(n);
		if (s.includes('e-')) {
			const [base, exp] = s.split('e-');
			return (base.split('.')[1]?.length ?? 0) + Number(exp);
		}
		const dot = s.indexOf('.');
		return dot === -1 ? 0 : s.length - dot - 1;
	}

	function formatValue(v: number | null): string {
		if (v === null || v === undefined || Number.isNaN(v)) return '';
		if (precision !== undefined) return v.toFixed(Math.min(Math.max(precision, 0), 100));
		return String(v);
	}

	/** 只保留数字、小数点和前导负号 */
	function sanitize(raw: string): string {
		const negative = raw.trimStart().startsWith('-');
		let s = raw.replace(/[^\d.]/g, '');
		const dot = s.indexOf('.');
		if (dot !== -1) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, '');
		return (negative ? '-' : '') + s;
	}

	function parseText(s: string): number | null {
		if (s === '' || s === '-' || s === '.' || s === '-.') return null;
		const n = Number(s);
		return Number.isFinite(n) ? n : null;
	}

	/** 约束到 [min, max] 并消除浮点误差 / 按 precision 取整 */
	function clampValue(n: number): number {
		let v = n;
		if (min !== undefined && v < min) v = min;
		if (max !== undefined && v > max) v = max;
		const p = precision ?? decimalsOf(step);
		if (precision !== undefined || decimalsOf(v) > p) {
			v = Number(v.toFixed(Math.min(Math.max(p, 0), 100)));
		}
		return v;
	}

	function emit(next: number | null) {
		value = next;
		lastSynced = next;
		onchange?.(next);
	}

	function stepBy(dir: 1 | -1) {
		if (disabled || readonly) return;
		const base = value ?? 0;
		const next = clampValue(base + dir * step);
		text = formatValue(next);
		emit(next);
		oncommit?.(next);
	}

	function handleInput(event: Event & { currentTarget: HTMLInputElement }) {
		const clean = sanitize(event.currentTarget.value);
		if (event.currentTarget.value !== clean) event.currentTarget.value = clean;
		text = clean;
		const parsed = parseText(clean);
		if (parsed === null) {
			if (clean === '' || clean === '-') {
				if (value !== null) emit(null);
			}
		} else if (parsed !== value) {
			emit(parsed);
		}
		oninput?.(event);
	}

	function handleFocus(event: FocusEvent) {
		focused = true;
		onfocus?.(event);
	}

	function handleBlur(event: FocusEvent) {
		focused = false;
		if (value !== null) {
			const clamped = clampValue(value);
			if (clamped !== value) {
				value = clamped;
				lastSynced = clamped;
				onchange?.(clamped);
			}
			text = formatValue(clamped);
		} else {
			text = '';
		}
		oncommit?.(value);
		onblur?.(event);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowUp') {
			event.preventDefault();
			stepBy(1);
		} else if (event.key === 'ArrowDown') {
			event.preventDefault();
			stepBy(-1);
		} else if (event.key === 'Enter') {
			inputEl?.blur();
		}
		onkeydown?.(event);
	}

	function startHold(dir: 1 | -1) {
		holding = false;
		stopHold();
		holdTimer = setTimeout(() => {
			holding = true;
			repeatTimer = setInterval(() => stepBy(dir), 60);
		}, 400);
	}

	function stopHold() {
		if (holdTimer !== undefined) clearTimeout(holdTimer);
		if (repeatTimer !== undefined) clearInterval(repeatTimer);
		holdTimer = undefined;
		repeatTimer = undefined;
	}

	function clickStep(dir: 1 | -1) {
		stopHold();
		if (holding) {
			holding = false;
			return;
		}
		stepBy(dir);
	}
</script>

{#snippet stackedHandlers()}
	<span class="ui-input-number-handlers">
		<button
			type="button"
			class="ui-input-number-handler"
			aria-label="增加"
			tabindex="-1"
			disabled={plusDisabled}
			onmousedown={(e) => e.preventDefault()}
			onpointerdown={() => startHold(1)}
			onpointerup={stopHold}
			onpointerleave={stopHold}
			onpointercancel={stopHold}
			onclick={() => clickStep(1)}
		>
			<ChevronUp size={iconSize} strokeWidth={2} />
		</button>
		<button
			type="button"
			class="ui-input-number-handler"
			aria-label="减少"
			tabindex="-1"
			disabled={minusDisabled}
			onmousedown={(e) => e.preventDefault()}
			onpointerdown={() => startHold(-1)}
			onpointerup={stopHold}
			onpointerleave={stopHold}
			onpointercancel={stopHold}
			onclick={() => clickStep(-1)}
		>
			<ChevronDown size={iconSize} strokeWidth={2} />
		</button>
	</span>
{/snippet}

<div class={classes}>
	{#if prefix}<span class="ui-input-number-affix">{@render prefix()}</span>{/if}
	{#if showControls && controlsPosition === 'both'}
		<button
			type="button"
			class="ui-input-number-btn ui-input-number-minus"
			aria-label="减少"
			tabindex="-1"
			disabled={minusDisabled}
			onmousedown={(e) => e.preventDefault()}
			onpointerdown={() => startHold(-1)}
			onpointerup={stopHold}
			onpointerleave={stopHold}
			onpointercancel={stopHold}
			onclick={() => clickStep(-1)}
		>
			<Minus size={iconSize} strokeWidth={2} />
		</button>
	{/if}
	{#if showControls && controlsPosition === 'left'}
		{@render stackedHandlers()}
	{/if}
	<input
		bind:this={inputEl}
		{id}
		{name}
		type="text"
		inputmode="decimal"
		autocomplete="off"
		role="spinbutton"
		aria-label={ariaLabel}
		aria-valuenow={value ?? undefined}
		aria-valuemin={min}
		aria-valuemax={max}
		aria-invalid={status === 'error' || undefined}
		{placeholder}
		{disabled}
		{readonly}
		value={text}
		oninput={handleInput}
		onfocus={handleFocus}
		onblur={handleBlur}
		onkeydown={handleKeydown}
	/>
	{#if showControls && controlsPosition === 'right'}
		{@render stackedHandlers()}
	{/if}
	{#if showControls && controlsPosition === 'both'}
		<button
			type="button"
			class="ui-input-number-btn ui-input-number-plus"
			aria-label="增加"
			tabindex="-1"
			disabled={plusDisabled}
			onmousedown={(e) => e.preventDefault()}
			onpointerdown={() => startHold(1)}
			onpointerup={stopHold}
			onpointerleave={stopHold}
			onpointercancel={stopHold}
			onclick={() => clickStep(1)}
		>
			<Plus size={iconSize} strokeWidth={2} />
		</button>
	{/if}
	{#if suffix}<span class="ui-input-number-affix">{@render suffix()}</span>{/if}
</div>

<style>
	.ui-input-number {
		--ui-input-number-handler-width: 22px;
		display: inline-flex;
		align-items: stretch;
		width: 100%;
		min-width: 0;
		height: var(--ui-control-height-md);
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		color: var(--ui-color-text);
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		overflow: hidden;
		transition:
			border-color var(--ui-motion),
			box-shadow var(--ui-motion);
	}

	.ui-input-number:hover:not(.ui-input-number-disabled) {
		border-color: var(--ui-color-primary-hover);
	}

	.ui-input-number:focus-within {
		border-color: var(--ui-color-primary);
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.ui-input-number-small {
		--ui-input-number-handler-width: 18px;
		height: var(--ui-control-height-sm);
		font-size: 12px;
	}

	.ui-input-number-large {
		--ui-input-number-handler-width: 26px;
		height: var(--ui-control-height-lg);
		font-size: 16px;
	}

	.ui-input-number input {
		flex: 1;
		min-width: 0;
		width: 100%;
		height: 100%;
		padding: 0 11px;
		border: 0;
		outline: none;
		background: transparent;
		color: inherit;
		font: inherit;
	}

	.ui-input-number-small input {
		padding: 0 7px;
	}

	.ui-input-number-large input {
		padding: 0 14px;
	}

	.ui-input-number input::placeholder {
		color: var(--ui-color-text-tertiary);
	}

	.ui-input-number-affix {
		display: inline-flex;
		align-items: center;
		flex: none;
		padding-left: 11px;
		color: var(--ui-color-text-tertiary);
	}

	.ui-input-number-affix:last-child {
		padding-right: 11px;
		padding-left: 0;
	}

	.ui-input-number-handlers {
		display: flex;
		flex-direction: column;
		flex: none;
		width: var(--ui-input-number-handler-width);
	}

	.ui-input-number-pos-right .ui-input-number-handlers {
		border-left: 1px solid var(--ui-color-border);
	}

	.ui-input-number-pos-left .ui-input-number-handlers {
		border-right: 1px solid var(--ui-color-border);
	}

	.ui-input-number-handler,
	.ui-input-number-btn {
		display: grid;
		place-items: center;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--ui-color-text-tertiary);
		cursor: pointer;
		transition:
			color var(--ui-motion),
			background var(--ui-motion);
	}

	.ui-input-number-handler {
		flex: 1;
		min-height: 0;
		width: 100%;
	}

	.ui-input-number-handler + .ui-input-number-handler {
		border-top: 1px solid var(--ui-color-border);
	}

	.ui-input-number-btn {
		flex: none;
		width: var(--ui-input-number-handler-width);
	}

	.ui-input-number-minus {
		border-right: 1px solid var(--ui-color-border);
	}

	.ui-input-number-plus {
		border-left: 1px solid var(--ui-color-border);
	}

	.ui-input-number-handler:hover:not(:disabled),
	.ui-input-number-btn:hover:not(:disabled) {
		color: var(--ui-color-primary);
		background: var(--ui-color-bg-hover);
	}

	.ui-input-number-handler:active:not(:disabled),
	.ui-input-number-btn:active:not(:disabled) {
		background: var(--ui-color-primary-bg);
	}

	.ui-input-number-handler:focus-visible,
	.ui-input-number-btn:focus-visible {
		outline: 2px solid var(--ui-color-primary);
		outline-offset: -2px;
	}

	.ui-input-number-handler:disabled,
	.ui-input-number-btn:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.ui-input-number-error {
		border-color: var(--ui-color-error);
	}

	.ui-input-number-error:hover:not(.ui-input-number-disabled),
	.ui-input-number-error:focus-within {
		border-color: var(--ui-color-error-hover);
		box-shadow: 0 0 0 2px var(--ui-color-error-bg);
	}

	.ui-input-number-warning {
		border-color: var(--ui-color-warning);
	}

	.ui-input-number-warning:hover:not(.ui-input-number-disabled),
	.ui-input-number-warning:focus-within {
		border-color: var(--ui-color-warning);
		box-shadow: 0 0 0 2px var(--ui-color-warning-bg);
	}

	.ui-input-number-disabled {
		background: var(--ui-color-fill);
		color: var(--ui-color-text-tertiary);
		cursor: not-allowed;
	}

	.ui-input-number-disabled input {
		cursor: not-allowed;
	}

	.ui-input-number-readonly input {
		cursor: default;
	}
</style>
