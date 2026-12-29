<script lang="ts">
	import './ui.css';
	import type {
		AutoCompleteFetcher,
		AutoCompleteOption,
		AutoCompleteSize
	} from './autocomplete.js';

	let {
		value = $bindable(''),
		fetchOptions,
		onSelect,
		onSearch,
		size = 'middle',
		placeholder = '',
		disabled = false,
		minLength = 1,
		debounce = 250,
		loadingText = '搜索中…',
		emptyText = '暂无匹配结果',
		errorText = '搜索失败，请稍后重试',
		id,
		ariaLabel,
		class: className = ''
	}: {
		/** 输入框文本，可通过 bind:value 双向绑定 */
		value?: string;
		/** 根据关键词异步拉取候选列表；组件会处理防抖与取消过期请求 */
		fetchOptions: AutoCompleteFetcher;
		onSelect?: (option: AutoCompleteOption) => void;
		/** 用户手动输入时触发（不会在选中选项写回文本时触发） */
		onSearch?: (keyword: string) => void;
		size?: AutoCompleteSize;
		placeholder?: string;
		disabled?: boolean;
		/** 触发搜索的最少字符数，默认 1 */
		minLength?: number;
		/** 输入防抖毫秒数，默认 250 */
		debounce?: number;
		loadingText?: string;
		emptyText?: string;
		errorText?: string;
		id?: string;
		ariaLabel?: string;
		class?: string;
	} = $props();

	const listId = $props.id();

	let open = $state(false);
	let loading = $state(false);
	let failed = $state(false);
	let options = $state<AutoCompleteOption[]>([]);
	let activeIndex = $state(-1);

	let root: HTMLDivElement | undefined = $state();
	let inputEl: HTMLInputElement | undefined = $state();
	let listEl: HTMLDivElement | undefined = $state();

	let timer: ReturnType<typeof setTimeout> | undefined;
	let controller: AbortController | undefined;

	let classes = $derived([
		'ui-autocomplete',
		`ui-autocomplete-${size}`,
		disabled && 'ui-autocomplete-disabled',
		open && 'ui-autocomplete-open',
		className
	]);

	let activeDescendant = $derived(
		open && activeIndex >= 0 ? `${listId}-option-${activeIndex}` : undefined
	);

	function cancelPending() {
		if (timer !== undefined) {
			clearTimeout(timer);
			timer = undefined;
		}
		controller?.abort();
		controller = undefined;
	}

	async function runSearch(keyword: string) {
		controller?.abort();
		const next = new AbortController();
		controller = next;
		loading = true;
		failed = false;
		try {
			const result = await fetchOptions(keyword, { signal: next.signal });
			if (next.signal.aborted) return;
			options = Array.isArray(result) ? result : [];
			activeIndex = options.length > 0 ? 0 : -1;
		} catch {
			if (next.signal.aborted) return;
			options = [];
			failed = true;
			activeIndex = -1;
		} finally {
			if (controller === next) {
				controller = undefined;
				loading = false;
			}
		}
	}

	function scheduleSearch(keyword: string) {
		cancelPending();
		const trimmed = keyword.trim();
		if (trimmed.length < minLength) {
			open = false;
			loading = false;
			failed = false;
			options = [];
			activeIndex = -1;
			return;
		}
		open = true;
		loading = true;
		failed = false;
		activeIndex = -1;
		timer = setTimeout(
			() => {
				timer = undefined;
				void runSearch(trimmed);
			},
			Math.max(0, debounce)
		);
	}

	function selectOption(option: AutoCompleteOption) {
		cancelPending();
		value = option.label;
		open = false;
		loading = false;
		activeIndex = -1;
		onSelect?.(option);
		inputEl?.focus();
	}

	function handleInput(event: Event) {
		const next = (event.currentTarget as HTMLInputElement).value;
		value = next;
		onSearch?.(next);
		scheduleSearch(next);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (disabled) return;
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			if (!open) {
				if (value.trim().length >= minLength) {
					if (options.length > 0) {
						open = true;
						activeIndex = 0;
					} else {
						scheduleSearch(value);
					}
				}
			} else if (options.length > 0) {
				activeIndex = activeIndex < 0 ? 0 : (activeIndex + 1) % options.length;
			}
			return;
		}
		if (event.key === 'ArrowUp') {
			event.preventDefault();
			if (open && options.length > 0) {
				activeIndex = activeIndex <= 0 ? options.length - 1 : activeIndex - 1;
			}
			return;
		}
		if (event.key === 'Enter') {
			if (open) {
				event.preventDefault();
				const option = options[activeIndex];
				if (!loading && !failed && option) selectOption(option);
			}
			return;
		}
		if (event.key === 'Escape') {
			if (open) {
				event.preventDefault();
				closeDropdown();
			}
			return;
		}
		if (event.key === 'Tab') closeDropdown();
	}

	function closeDropdown() {
		open = false;
		activeIndex = -1;
	}

	function handleOutsidePointerDown(event: PointerEvent) {
		if (open && root && !root.contains(event.target as Node)) closeDropdown();
	}

	$effect(() => {
		if (!open || activeIndex < 0) return;
		const node = listEl?.querySelectorAll<HTMLElement>('[role="option"]')[activeIndex];
		node?.scrollIntoView({ block: 'nearest' });
	});

	$effect(() => {
		return () => cancelPending();
	});
</script>

<svelte:window onpointerdown={handleOutsidePointerDown} />

<div class={classes} bind:this={root}>
	<div class="ui-autocomplete-control">
		<input
			bind:this={inputEl}
			{id}
			type="text"
			role="combobox"
			aria-expanded={open}
			aria-controls={listId}
			aria-autocomplete="list"
			aria-activedescendant={activeDescendant}
			aria-label={ariaLabel}
			autocomplete="off"
			spellcheck="false"
			{placeholder}
			{disabled}
			{value}
			oninput={handleInput}
			onkeydown={handleKeydown}
		/>
	</div>

	<div
		class="ui-autocomplete-dropdown"
		id={listId}
		role="listbox"
		aria-label={ariaLabel}
		tabindex="-1"
		bind:this={listEl}
		inert={!open}
	>
		{#if loading}
			<div class="ui-autocomplete-state">{loadingText}</div>
		{:else if failed}
			<div class="ui-autocomplete-state ui-autocomplete-error">{errorText}</div>
		{:else if options.length === 0}
			<div class="ui-autocomplete-state">{emptyText}</div>
		{:else}
			{#each options as option, index (option.value)}
				<div
					class={['ui-autocomplete-option', index === activeIndex && 'is-active']}
					id={`${listId}-option-${index}`}
					role="option"
					aria-selected={index === activeIndex}
					tabindex="-1"
					onpointerenter={() => (activeIndex = index)}
					onclick={() => selectOption(option)}
					onkeydown={(event) => {
						if (event.key === 'Enter' || event.key === ' ') {
							event.preventDefault();
							event.stopPropagation();
							selectOption(option);
						}
					}}
				>
					<span class="ui-autocomplete-label">{option.label}</span>
					{#if option.description}
						<span class="ui-autocomplete-desc">{option.description}</span>
					{/if}
				</div>
			{/each}
		{/if}
	</div>
</div>

<style>
	.ui-autocomplete {
		position: relative;
		display: block;
		width: 100%;
		min-width: 0;
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		color: var(--ui-color-text);
	}

	.ui-autocomplete-control {
		display: flex;
		align-items: center;
		width: 100%;
		min-width: 0;
		box-sizing: border-box;
		padding: 0 11px;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		transition:
			border-color var(--ui-motion),
			box-shadow var(--ui-motion);
	}

	.ui-autocomplete-small .ui-autocomplete-control {
		height: var(--ui-control-height-sm);
		padding: 0 7px;
		font-size: 12px;
	}

	.ui-autocomplete-middle .ui-autocomplete-control {
		height: var(--ui-control-height-md);
	}

	.ui-autocomplete-large .ui-autocomplete-control {
		height: var(--ui-control-height-lg);
		padding: 0 14px;
		font-size: 16px;
	}

	.ui-autocomplete:not(.ui-autocomplete-disabled) .ui-autocomplete-control:hover {
		border-color: var(--ui-color-primary-hover);
	}

	.ui-autocomplete-open .ui-autocomplete-control,
	.ui-autocomplete:focus-within .ui-autocomplete-control {
		border-color: var(--ui-color-primary);
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.ui-autocomplete-control input {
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

	.ui-autocomplete-control input::placeholder {
		color: var(--ui-color-text-tertiary);
	}

	.ui-autocomplete-disabled .ui-autocomplete-control {
		background: var(--ui-color-fill);
		color: var(--ui-color-text-tertiary);
		cursor: not-allowed;
	}

	.ui-autocomplete-disabled input {
		cursor: not-allowed;
	}

	.ui-autocomplete-dropdown {
		position: absolute;
		top: calc(100% + 4px);
		left: 0;
		right: 0;
		z-index: 90;
		max-height: 240px;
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

	.ui-autocomplete-open .ui-autocomplete-dropdown {
		opacity: 1;
		visibility: visible;
		transform: translateY(0);
	}

	.ui-autocomplete-option {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		padding: 5px 12px;
		border-radius: var(--ui-radius-sm);
		color: var(--ui-color-text);
		line-height: 1.57;
		cursor: pointer;
		transition: background 0.15s;
	}

	.ui-autocomplete-option.is-active {
		background: var(--ui-color-bg-hover);
	}

	.ui-autocomplete-label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ui-autocomplete-desc {
		flex: none;
		color: var(--ui-color-text-tertiary);
		font-size: 12px;
	}

	.ui-autocomplete-state {
		padding: 10px 12px;
		text-align: center;
		color: var(--ui-color-text-tertiary);
		font-size: 12px;
		line-height: 1.5;
	}

	.ui-autocomplete-error {
		color: var(--ui-color-error);
	}
</style>
