<script lang="ts">
	import { tick } from 'svelte';
	import {
		CalendarDays,
		ChevronLeft,
		ChevronRight,
		ChevronsLeft,
		ChevronsRight,
		X
	} from '@lucide/svelte';
	import {
		WEEKDAY_LABELS,
		createDate,
		daysInMonth,
		formatDate,
		getMonthMatrix,
		parseDate
	} from './date-picker.js';
	import type { DatePickerDisabledDate, DatePickerSize, DatePickerStatus } from './date-picker.js';
	import './ui.css';

	let {
		value = $bindable<string | null>(null),
		placeholder = '请选择日期',
		size = 'middle',
		status,
		disabled = false,
		readonly = false,
		allowClear = false,
		min,
		max,
		disabledDate,
		name,
		id,
		ariaLabel,
		class: className = '',
		onchange,
		onClear,
		onOpenChange,
		onfocus,
		onblur
	}: {
		/** 日期字符串，格式 YYYY-MM-DD；空值为 null */
		value?: string | null;
		placeholder?: string;
		size?: DatePickerSize;
		status?: DatePickerStatus;
		disabled?: boolean;
		readonly?: boolean;
		allowClear?: boolean;
		/** 最小可选日期（含），YYYY-MM-DD */
		min?: string;
		/** 最大可选日期（含），YYYY-MM-DD */
		max?: string;
		disabledDate?: DatePickerDisabledDate;
		name?: string;
		id?: string;
		ariaLabel?: string;
		class?: string;
		onchange?: (value: string | null) => void;
		onClear?: () => void;
		onOpenChange?: (open: boolean) => void;
		onfocus?: (event: FocusEvent) => void;
		onblur?: (event: FocusEvent) => void;
	} = $props();

	type PanelMode = 'day' | 'month' | 'year';

	const MONTHS = Array.from({ length: 12 }, (_, index) => index);

	const panelId = $props.id();

	let open = $state(false);
	let panelMode = $state<PanelMode>('day');
	let panelTop = $state(0);
	let panelLeft = $state(0);
	let root: HTMLDivElement | undefined = $state();
	let inputEl: HTMLInputElement | undefined = $state();
	let panelEl: HTMLDivElement | undefined = $state();

	let initial = new Date();
	let now = initial;
	let todayKey = $state(formatDate(initial));
	let viewYear = $state(initial.getFullYear());
	let viewMonth = $state(initial.getMonth());
	let activeDate = $state(createDate(initial.getFullYear(), initial.getMonth(), initial.getDate()));
	let text = $state(formatValue(value));

	let lastSynced = value;
	$effect(() => {
		if (value !== lastSynced) {
			lastSynced = value;
			text = formatValue(value);
		}
	});

	let parsedValue = $derived(value ? parseDate(value) : null);
	let selectedKey = $derived(parsedValue ? formatDate(parsedValue) : '');
	let minDate = $derived(min ? parseDate(min) : null);
	let maxDate = $derived(max ? parseDate(max) : null);
	let minKey = $derived(minDate ? formatDate(minDate) : null);
	let maxKey = $derived(maxDate ? formatDate(maxDate) : null);

	let cells = $derived(getMonthMatrix(viewYear, viewMonth));
	let activeKey = $derived(formatDate(activeDate));
	let dayCells = $derived(
		cells.map((cell) => ({
			...cell,
			disabled: isDisabled(cell.date),
			selected: cell.key === selectedKey,
			today: cell.key === todayKey,
			active: cell.key === activeKey
		}))
	);
	let decadeStart = $derived(Math.floor(viewYear / 10) * 10);
	let years = $derived(Array.from({ length: 10 }, (_, index) => decadeStart + index));
	let todayDate = $derived(parseDate(todayKey) ?? now);
	let todayDisabled = $derived(isDisabled(todayDate));

	let iconSize = $derived(size === 'small' ? 13 : size === 'large' ? 16 : 14);
	let classes = $derived([
		'ui-date-picker',
		`ui-date-picker-${size}`,
		status && `ui-date-picker-${status}`,
		disabled && 'ui-date-picker-disabled',
		readonly && 'ui-date-picker-readonly',
		open && 'ui-date-picker-open',
		className
	]);

	function formatValue(v: string | null): string {
		if (!v) return '';
		const parsed = parseDate(v);
		return parsed ? formatDate(parsed) : '';
	}

	function isDisabled(date: Date): boolean {
		const key = formatDate(date);
		if (minKey && key < minKey) return true;
		if (maxKey && key > maxKey) return true;
		return disabledDate?.(date) ?? false;
	}

	function isMonthDisabled(year: number, month: number): boolean {
		if (maxKey && formatDate(createDate(year, month, 1)) > maxKey) return true;
		if (minKey && formatDate(createDate(year, month, daysInMonth(year, month))) < minKey)
			return true;
		return false;
	}

	function isYearDisabled(year: number): boolean {
		if (maxKey && formatDate(createDate(year, 0, 1)) > maxKey) return true;
		if (minKey && formatDate(createDate(year, 11, 31)) < minKey) return true;
		return false;
	}

	function setView(year: number, month: number) {
		viewYear = year;
		viewMonth = month;
		const day = Math.min(activeDate.getDate(), daysInMonth(year, month));
		activeDate = createDate(year, month, day);
	}

	function openPanel() {
		if (disabled || readonly || open) return;
		open = true;
		panelMode = 'day';
		now = new Date();
		todayKey = formatDate(now);
		const base = parsedValue ?? now;
		viewYear = base.getFullYear();
		viewMonth = base.getMonth();
		activeDate = createDate(base.getFullYear(), base.getMonth(), base.getDate());
		updatePosition();
		onOpenChange?.(true);
	}

	/** 面板使用 fixed 定位，避免被弹窗 / 滚动容器裁切，并在空间不足时向上翻转 */
	function updatePosition() {
		if (!open || !root || !panelEl) return;
		const rect = root.getBoundingClientRect();
		const panelHeight = panelEl.offsetHeight || 300;
		const panelWidth = panelEl.offsetWidth || 288;
		const gap = 4;
		const viewportWidth = window.innerWidth;
		const viewportHeight = window.innerHeight;
		const spaceBelow = viewportHeight - rect.bottom - gap;
		const spaceAbove = rect.top - gap;
		const above = spaceBelow < panelHeight && spaceAbove > spaceBelow;
		const rawTop = above ? rect.top - panelHeight - gap : rect.bottom + gap;
		panelTop = Math.max(8, Math.min(rawTop, Math.max(8, viewportHeight - panelHeight - 8)));
		panelLeft = Math.max(8, Math.min(rect.left, Math.max(8, viewportWidth - panelWidth - 8)));
	}

	$effect(() => {
		if (!open) return;
		void panelMode;
		void tick().then(updatePosition);
	});

	$effect(() => {
		if (!open) return;
		const handle = () => updatePosition();
		window.addEventListener('scroll', handle, true);
		window.addEventListener('resize', handle);
		return () => {
			window.removeEventListener('scroll', handle, true);
			window.removeEventListener('resize', handle);
		};
	});

	function close(focusInput = false) {
		if (!open) return;
		open = false;
		panelMode = 'day';
		onOpenChange?.(false);
		if (focusInput) inputEl?.focus();
	}

	async function focusActiveCell() {
		await tick();
		const key = formatDate(activeDate);
		const cell = panelEl?.querySelector<HTMLElement>(`[data-date="${key}"]`);
		if (cell) cell.focus();
		else panelEl?.focus();
	}

	function moveActive(date: Date) {
		panelMode = 'day';
		viewYear = date.getFullYear();
		viewMonth = date.getMonth();
		activeDate = date;
		void focusActiveCell();
	}

	function shiftActive(days: number, months = 0, years = 0) {
		if (months || years) {
			const anchor = new Date(
				activeDate.getFullYear() + years,
				activeDate.getMonth() + months,
				1,
				12
			);
			const year = anchor.getFullYear();
			const month = anchor.getMonth();
			const day = Math.min(activeDate.getDate(), daysInMonth(year, month));
			moveActive(createDate(year, month, day));
			return;
		}
		moveActive(
			createDate(activeDate.getFullYear(), activeDate.getMonth(), activeDate.getDate() + days)
		);
	}

	function emit(next: string | null) {
		const previous = value;
		lastSynced = next;
		value = next;
		text = next ? formatValue(next) : '';
		if (next !== previous) onchange?.(next);
	}

	function commitText() {
		const raw = text.trim();
		if (raw === '') {
			if (value !== null && value !== '') emit(null);
			return;
		}
		const parsed = parseDate(raw);
		if (!parsed || isDisabled(parsed)) {
			text = formatValue(value);
			return;
		}
		const next = formatDate(parsed);
		if (next !== value) emit(next);
		else text = next;
	}

	function selectDate(date: Date) {
		if (isDisabled(date)) return;
		emit(formatDate(date));
		close(true);
	}

	function selectToday() {
		if (isDisabled(todayDate)) return;
		emit(formatDate(todayDate));
		close(true);
	}

	function clear(event: MouseEvent) {
		event.stopPropagation();
		if (value !== null && value !== '') emit(null);
		onClear?.();
		close(true);
	}

	function cancel() {
		text = formatValue(value);
		close(true);
	}

	function prevMonth() {
		const target = new Date(viewYear, viewMonth - 1, 1, 12);
		setView(target.getFullYear(), target.getMonth());
	}

	function nextMonth() {
		const target = new Date(viewYear, viewMonth + 1, 1, 12);
		setView(target.getFullYear(), target.getMonth());
	}

	function handleKeydown(event: KeyboardEvent) {
		const target = event.target as HTMLElement | null;
		const fromInput = target === inputEl;
		const fromCell = target?.dataset.date !== undefined;

		if (event.key === 'Escape') {
			if (open) {
				event.preventDefault();
				cancel();
			}
			return;
		}
		if (disabled || readonly) return;
		if (!open) {
			if (fromInput && event.key === 'ArrowDown') {
				event.preventDefault();
				openPanel();
				void focusActiveCell();
			} else if (fromInput && event.key === 'Enter') {
				event.preventDefault();
				commitText();
			}
			return;
		}
		if (fromInput && event.key === 'Enter') {
			event.preventDefault();
			commitText();
			close(true);
			return;
		}
		if (panelMode !== 'day' || (!fromInput && !fromCell)) return;

		switch (event.key) {
			case 'ArrowLeft':
				event.preventDefault();
				shiftActive(-1);
				break;
			case 'ArrowRight':
				event.preventDefault();
				shiftActive(1);
				break;
			case 'ArrowUp':
				event.preventDefault();
				shiftActive(-7);
				break;
			case 'ArrowDown':
				event.preventDefault();
				shiftActive(7);
				break;
			case 'PageUp':
				event.preventDefault();
				shiftActive(0, event.shiftKey ? 0 : -1, event.shiftKey ? -1 : 0);
				break;
			case 'PageDown':
				event.preventDefault();
				shiftActive(0, event.shiftKey ? 0 : 1, event.shiftKey ? 1 : 0);
				break;
		}
	}

	function handleFocusOut(event: FocusEvent) {
		const next = event.relatedTarget as Node | null;
		if (next && root?.contains(next)) return;
		commitText();
		close();
	}

	function handleOutsidePointerDown(event: PointerEvent) {
		if (!open) return;
		if (root && !root.contains(event.target as Node)) {
			commitText();
			close();
		}
	}
</script>

<svelte:window onpointerdown={handleOutsidePointerDown} />

{#if name}<input type="hidden" {name} value={value ?? ''} />{/if}

<div class={classes} bind:this={root} onfocusout={handleFocusOut}>
	<div class="ui-date-picker-input">
		<span class="ui-date-picker-prefix" aria-hidden="true">
			<CalendarDays size={iconSize} strokeWidth={1.8} />
		</span>
		<input
			bind:this={inputEl}
			bind:value={text}
			{id}
			type="text"
			inputmode="numeric"
			autocomplete="off"
			role="combobox"
			aria-label={ariaLabel}
			aria-expanded={open}
			aria-haspopup="dialog"
			aria-controls={panelId}
			aria-invalid={status === 'error' || undefined}
			{placeholder}
			{disabled}
			{readonly}
			onclick={() => {
				if (!open) openPanel();
			}}
			oninput={(event) => event.stopPropagation()}
			onchange={(event) => event.stopPropagation()}
			onfocus={(event) => onfocus?.(event)}
			onblur={(event) => onblur?.(event)}
			onkeydown={handleKeydown}
		/>
		{#if allowClear && (value ?? '') !== '' && !disabled && !readonly}
			<button
				type="button"
				class="ui-date-picker-clear"
				aria-label="清空日期"
				onmousedown={(event) => event.preventDefault()}
				onclick={clear}
			>
				<X size={14} strokeWidth={2} />
			</button>
		{/if}
	</div>

	<div
		bind:this={panelEl}
		class="ui-date-picker-panel"
		id={panelId}
		style:top={`${panelTop}px`}
		style:left={`${panelLeft}px`}
		role="dialog"
		aria-label="选择日期"
		tabindex="-1"
		inert={!open}
		onmousedown={(event) => event.preventDefault()}
		onkeydown={handleKeydown}
	>
		<header class="ui-date-picker-header">
			{#if panelMode === 'day'}
				<button
					type="button"
					class="ui-date-picker-nav"
					aria-label="上一年"
					onclick={() => setView(viewYear - 1, viewMonth)}
				>
					<ChevronsLeft size={15} strokeWidth={2} />
				</button>
				<button type="button" class="ui-date-picker-nav" aria-label="上一月" onclick={prevMonth}>
					<ChevronLeft size={15} strokeWidth={2} />
				</button>
			{:else if panelMode === 'month'}
				<button
					type="button"
					class="ui-date-picker-nav"
					aria-label="上一年"
					onclick={() => setView(viewYear - 1, viewMonth)}
				>
					<ChevronLeft size={15} strokeWidth={2} />
				</button>
			{:else}
				<button
					type="button"
					class="ui-date-picker-nav"
					aria-label="上一个十年"
					onclick={() => setView(viewYear - 10, viewMonth)}
				>
					<ChevronLeft size={15} strokeWidth={2} />
				</button>
			{/if}

			<div class="ui-date-picker-header-labels">
				{#if panelMode === 'day'}
					<button
						type="button"
						class="ui-date-picker-label"
						aria-label="选择年份"
						onclick={() => (panelMode = 'year')}
					>
						{viewYear}年
					</button>
					<button
						type="button"
						class="ui-date-picker-label"
						aria-label="选择月份"
						onclick={() => (panelMode = 'month')}
					>
						{viewMonth + 1}月
					</button>
				{:else if panelMode === 'month'}
					<button
						type="button"
						class="ui-date-picker-label"
						aria-label="选择年份"
						onclick={() => (panelMode = 'year')}
					>
						{viewYear}年
					</button>
				{:else}
					<span class="ui-date-picker-label ui-date-picker-range">
						{decadeStart} - {decadeStart + 9}
					</span>
				{/if}
			</div>

			{#if panelMode === 'day'}
				<button type="button" class="ui-date-picker-nav" aria-label="下一月" onclick={nextMonth}>
					<ChevronRight size={15} strokeWidth={2} />
				</button>
				<button
					type="button"
					class="ui-date-picker-nav"
					aria-label="下一年"
					onclick={() => setView(viewYear + 1, viewMonth)}
				>
					<ChevronsRight size={15} strokeWidth={2} />
				</button>
			{:else if panelMode === 'month'}
				<button
					type="button"
					class="ui-date-picker-nav"
					aria-label="下一年"
					onclick={() => setView(viewYear + 1, viewMonth)}
				>
					<ChevronRight size={15} strokeWidth={2} />
				</button>
			{:else}
				<button
					type="button"
					class="ui-date-picker-nav"
					aria-label="下一个十年"
					onclick={() => setView(viewYear + 10, viewMonth)}
				>
					<ChevronRight size={15} strokeWidth={2} />
				</button>
			{/if}
		</header>

		{#if panelMode === 'day'}
			<div class="ui-date-picker-weekdays" aria-hidden="true">
				{#each WEEKDAY_LABELS as label (label)}
					<span>{label}</span>
				{/each}
			</div>
			<div class="ui-date-picker-grid" role="grid" aria-label={`${viewYear}年${viewMonth + 1}月`}>
				{#each dayCells as cell (cell.key)}
					<button
						type="button"
						class={[
							'ui-date-picker-cell',
							!cell.inView && 'is-outside',
							cell.selected && 'is-selected',
							cell.today && 'is-today',
							cell.disabled && 'is-disabled'
						]}
						data-date={cell.key}
						aria-label={`${cell.date.getFullYear()}年${cell.date.getMonth() + 1}月${cell.day}日`}
						aria-current={cell.today ? 'date' : undefined}
						aria-disabled={cell.disabled || undefined}
						tabindex={cell.active ? 0 : -1}
						disabled={cell.disabled}
						onclick={() => selectDate(cell.date)}
					>
						{cell.day}
					</button>
				{/each}
			</div>
		{:else if panelMode === 'month'}
			<div class="ui-date-picker-grid ui-date-picker-month-grid">
				{#each MONTHS as month (month)}
					<button
						type="button"
						class={[
							'ui-date-picker-cell',
							'ui-date-picker-month-cell',
							month === viewMonth && 'is-selected'
						]}
						aria-label={`${viewYear}年${month + 1}月`}
						disabled={isMonthDisabled(viewYear, month)}
						onclick={() => {
							setView(viewYear, month);
							panelMode = 'day';
						}}
					>
						{month + 1}月
					</button>
				{/each}
			</div>
		{:else}
			<div class="ui-date-picker-grid ui-date-picker-year-grid">
				{#each years as year (year)}
					<button
						type="button"
						class={[
							'ui-date-picker-cell',
							'ui-date-picker-year-cell',
							year === viewYear && 'is-selected'
						]}
						aria-label={`${year}年`}
						disabled={isYearDisabled(year)}
						onclick={() => {
							setView(year, viewMonth);
							panelMode = 'month';
						}}
					>
						{year}
					</button>
				{/each}
			</div>
		{/if}

		<footer class="ui-date-picker-footer">
			<button
				type="button"
				class="ui-date-picker-today-btn"
				disabled={todayDisabled}
				onclick={selectToday}
			>
				今天
			</button>
		</footer>
	</div>
</div>

<style>
	.ui-date-picker {
		position: relative;
		display: inline-block;
		width: 100%;
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		color: var(--ui-color-text);
	}

	.ui-date-picker-input {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 0 8px 0 11px;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		transition:
			border-color var(--ui-motion),
			box-shadow var(--ui-motion);
	}

	.ui-date-picker-small .ui-date-picker-input {
		height: var(--ui-control-height-sm);
		padding: 0 6px 0 7px;
		font-size: 12px;
	}

	.ui-date-picker-middle .ui-date-picker-input {
		height: var(--ui-control-height-md);
	}

	.ui-date-picker-large .ui-date-picker-input {
		height: var(--ui-control-height-lg);
		padding: 0 11px 0 14px;
		font-size: 16px;
	}

	.ui-date-picker:not(.ui-date-picker-disabled) .ui-date-picker-input:hover {
		border-color: var(--ui-color-primary-hover);
	}

	.ui-date-picker-open .ui-date-picker-input,
	.ui-date-picker:focus-within .ui-date-picker-input {
		border-color: var(--ui-color-primary);
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.ui-date-picker-prefix {
		display: inline-flex;
		align-items: center;
		flex: none;
		color: var(--ui-color-text-tertiary);
		pointer-events: none;
	}

	.ui-date-picker-input input[type='text'] {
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

	.ui-date-picker-input input[type='text']::placeholder {
		color: var(--ui-color-text-tertiary);
	}

	.ui-date-picker-clear {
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
		transition: color var(--ui-motion);
	}

	.ui-date-picker-clear:hover {
		color: var(--ui-color-text-secondary);
	}

	.ui-date-picker-clear:focus-visible {
		outline: 2px solid var(--ui-color-primary);
		outline-offset: 1px;
	}

	.ui-date-picker-error .ui-date-picker-input {
		border-color: var(--ui-color-error);
	}

	.ui-date-picker-error.ui-date-picker-open .ui-date-picker-input,
	.ui-date-picker-error:focus-within .ui-date-picker-input {
		border-color: var(--ui-color-error-hover);
		box-shadow: 0 0 0 2px var(--ui-color-error-bg);
	}

	.ui-date-picker-warning .ui-date-picker-input {
		border-color: var(--ui-color-warning);
	}

	.ui-date-picker-warning.ui-date-picker-open .ui-date-picker-input,
	.ui-date-picker-warning:focus-within .ui-date-picker-input {
		border-color: var(--ui-color-warning);
		box-shadow: 0 0 0 2px var(--ui-color-warning-bg);
	}

	.ui-date-picker-disabled .ui-date-picker-input {
		background: var(--ui-color-fill);
		color: var(--ui-color-text-tertiary);
		cursor: not-allowed;
	}

	.ui-date-picker-disabled .ui-date-picker-input input {
		cursor: not-allowed;
	}

	.ui-date-picker-readonly .ui-date-picker-input input {
		cursor: default;
	}

	.ui-date-picker-panel {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 120;
		width: 288px;
		max-width: calc(100vw - 24px);
		padding: 8px;
		border: 1px solid var(--ui-color-split);
		border-radius: var(--ui-radius-lg);
		background: var(--ui-color-bg);
		box-shadow: var(--ui-shadow-md);
		opacity: 0;
		visibility: hidden;
		transform: translateY(-4px);
		transition:
			opacity var(--ui-motion),
			transform var(--ui-motion),
			visibility 0s linear var(--ui-motion);
	}

	.ui-date-picker-open .ui-date-picker-panel {
		opacity: 1;
		visibility: visible;
		transform: translateY(0);
		transition:
			opacity var(--ui-motion),
			transform var(--ui-motion),
			visibility 0s;
	}

	.ui-date-picker-panel:focus {
		outline: none;
	}

	.ui-date-picker-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 4px;
		padding: 2px 0 8px;
	}

	.ui-date-picker-nav {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 28px;
		height: 28px;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: var(--ui-color-text-tertiary);
		cursor: pointer;
		transition:
			color var(--ui-motion),
			background var(--ui-motion);
	}

	.ui-date-picker-nav:hover {
		background: var(--ui-color-bg-hover);
		color: var(--ui-color-text);
	}

	.ui-date-picker-nav:focus-visible {
		outline: 2px solid var(--ui-color-primary);
		outline-offset: 1px;
	}

	.ui-date-picker-header-labels {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 2px;
		flex: 1;
		min-width: 0;
	}

	.ui-date-picker-label {
		padding: 3px 6px;
		border: 0;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: var(--ui-color-text);
		font: inherit;
		font-weight: 600;
		line-height: 1.4;
		cursor: pointer;
		transition: background var(--ui-motion);
	}

	button.ui-date-picker-label:hover {
		background: var(--ui-color-bg-hover);
	}

	.ui-date-picker-label:focus-visible {
		outline: 2px solid var(--ui-color-primary);
		outline-offset: 1px;
	}

	.ui-date-picker-range {
		cursor: default;
	}

	.ui-date-picker-weekdays {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		margin-bottom: 2px;
	}

	.ui-date-picker-weekdays span {
		display: grid;
		place-items: center;
		height: 26px;
		font-size: 12px;
		color: var(--ui-color-text-tertiary);
	}

	.ui-date-picker-grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 2px;
	}

	.ui-date-picker-cell {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: var(--ui-color-text);
		font: inherit;
		font-size: 13px;
		line-height: 1;
		cursor: pointer;
		transition:
			background var(--ui-motion),
			color var(--ui-motion);
	}

	.ui-date-picker-cell:hover:not(:disabled):not(.is-selected) {
		background: var(--ui-color-bg-hover);
	}

	.ui-date-picker-cell:focus-visible {
		outline: 2px solid var(--ui-color-primary);
		outline-offset: -2px;
	}

	.ui-date-picker-cell.is-outside {
		color: var(--ui-color-text-tertiary);
	}

	.ui-date-picker-cell.is-today:not(.is-selected) {
		color: var(--ui-color-primary);
		font-weight: 600;
		box-shadow: inset 0 0 0 1px var(--ui-color-primary);
	}

	.ui-date-picker-cell.is-selected {
		background: var(--ui-color-primary);
		color: var(--ui-color-text-inverse);
		font-weight: 600;
	}

	.ui-date-picker-cell.is-selected:hover:not(:disabled) {
		background: var(--ui-color-primary-hover);
	}

	.ui-date-picker-cell:disabled,
	.ui-date-picker-cell.is-disabled {
		background: transparent;
		color: var(--ui-color-text-tertiary);
		opacity: 0.45;
		box-shadow: none;
		cursor: not-allowed;
	}

	.ui-date-picker-month-grid,
	.ui-date-picker-year-grid {
		grid-template-columns: repeat(3, 1fr);
		gap: 4px;
		padding: 2px 0;
	}

	.ui-date-picker-month-cell,
	.ui-date-picker-year-cell {
		height: 44px;
	}

	.ui-date-picker-footer {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		margin-top: 6px;
		padding-top: 8px;
		border-top: 1px solid var(--ui-color-split);
	}

	.ui-date-picker-today-btn {
		padding: 2px 6px;
		border: 0;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: var(--ui-color-primary);
		font: inherit;
		font-size: 13px;
		cursor: pointer;
		transition: background var(--ui-motion);
	}

	.ui-date-picker-today-btn:hover:not(:disabled) {
		background: var(--ui-color-primary-bg);
	}

	.ui-date-picker-today-btn:focus-visible {
		outline: 2px solid var(--ui-color-primary);
		outline-offset: 1px;
	}

	.ui-date-picker-today-btn:disabled {
		color: var(--ui-color-text-tertiary);
		opacity: 0.45;
		cursor: not-allowed;
	}

	@media (prefers-reduced-motion: reduce) {
		.ui-date-picker-panel {
			transition: none;
		}
	}
</style>
