<script lang="ts">
	import { untrack } from 'svelte';
	import { LoaderCircle, Search } from '@lucide/svelte';
	import { highlightParts } from '#lib/highlight.js';
	import Dict from './Dict.svelte';
	import type { SelectValue } from './ui/select.js';

	interface SuggestPost {
		id: number;
		dynastyId: number;
		title: string;
		authorName: string;
		matched: string;
	}

	let {
		keyword = '',
		type = 'title',
		compact = false,
		dictKey = 'search_options',
		action,
		params,
		placeholder: placeholderProp,
		suggest = false,
		busy = false,
		oninput
	}: {
		/** 初始关键字（列表页回显） */
		keyword?: string;
		/** 默认搜索范围，对应字典项的 value */
		type?: string;
		/** 紧凑模式：用于列表页工具栏 */
		compact?: boolean;
		/** 搜索类型字典 key */
		dictKey?: string;
		/** 固定提交地址（列表页内筛选）；提供时不显示搜索类型下拉 */
		action?: string;
		/** 固定提交地址时一并携带的查询参数 */
		params?: Record<string, string | number | null | undefined>;
		/** 自定义输入框占位提示 */
		placeholder?: string;
		/** 输入时展示联想下拉（适合首页等全局搜索入口） */
		suggest?: boolean;
		/** 外部搜索进行中（动态结果页用于按钮与无障碍状态） */
		busy?: boolean;
		/** 用户输入时触发（含清空），用于结果页实时搜索 */
		oninput?: (value: string) => void;
	} = $props();

	const placeholders: Record<string, string> = {
		title: '输入诗词标题…',
		author: '输入诗人姓名…',
		content: '输入诗句、意象…'
	};

	const SUGGEST_DEBOUNCE = 220;
	const SUGGEST_LIMIT = 6;
	const SUGGEST_KEYWORD_MAX = 80;

	const listId = $props.id();

	// 可写派生：路由切换搜索类型（如结果页 tab）时自动同步下拉选中项
	let scope = $derived<SelectValue | null>(type);
	let activeScope = $derived(typeof scope === 'string' && scope ? scope : type || 'title');
	let formAction = $derived(action ?? `/search/${activeScope}`);
	let inputPlaceholder = $derived(
		placeholderProp ?? placeholders[activeScope] ?? placeholders.title
	);

	// 输入框文本由组件内部维护；仅当外部 keyword 变为不同关键字时回填，
	// 避免单向回填吞掉用户正在输入的中间态（如末尾空格）。
	let text = $state(untrack(() => keyword));
	let lastKeyword = untrack(() => keyword);
	$effect(() => {
		if (keyword !== lastKeyword) {
			lastKeyword = keyword;
			if (keyword !== untrack(() => text).trim()) text = keyword;
		}
	});

	let root: HTMLFormElement | undefined = $state();
	let focused = $state(false);

	let suggestItems = $state<SuggestPost[]>([]);
	let suggestTotal = $state(0);
	let suggestKeyword = $state('');
	let suggestScope = $state('');
	let suggestOpen = $state(false);
	let suggestLoading = $state(false);
	let suggestFailed = $state(false);
	let activeIndex = $state(-1);

	let suggestTimer: ReturnType<typeof setTimeout> | undefined;
	let suggestController: AbortController | undefined;

	function cancelSuggestPending() {
		if (suggestTimer !== undefined) {
			clearTimeout(suggestTimer);
			suggestTimer = undefined;
		}
		suggestController?.abort();
		suggestController = undefined;
	}

	function closeSuggest() {
		cancelSuggestPending();
		suggestOpen = false;
		suggestLoading = false;
		activeIndex = -1;
	}

	function scheduleSuggest(raw: string, scopeName = activeScope) {
		if (!suggest) return;
		cancelSuggestPending();
		const query = raw.trim().slice(0, SUGGEST_KEYWORD_MAX);
		if (!focused || !query) {
			suggestItems = [];
			suggestTotal = 0;
			suggestKeyword = '';
			suggestScope = '';
			suggestOpen = false;
			suggestLoading = false;
			suggestFailed = false;
			activeIndex = -1;
			return;
		}
		suggestOpen = true;
		suggestLoading = true;
		suggestFailed = false;
		activeIndex = -1;
		suggestTimer = setTimeout(() => {
			suggestTimer = undefined;
			void runSuggest(query, scopeName);
		}, SUGGEST_DEBOUNCE);
	}

	async function runSuggest(query: string, scopeName: string) {
		suggestController?.abort();
		const controller = new AbortController();
		suggestController = controller;
		suggestLoading = true;
		suggestFailed = false;
		try {
			const response = await fetch(
				`/api/search/${encodeURIComponent(scopeName)}?keyword=${encodeURIComponent(query)}&limit=${SUGGEST_LIMIT}`,
				{ signal: controller.signal }
			);
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const payload = (await response.json()) as { total?: number; posts?: SuggestPost[] };
			if (controller.signal.aborted) return;
			suggestItems = Array.isArray(payload.posts) ? payload.posts : [];
			suggestTotal = typeof payload.total === 'number' ? payload.total : suggestItems.length;
			suggestKeyword = query;
			suggestScope = scopeName;
			activeIndex = -1;
		} catch {
			if (controller.signal.aborted) return;
			suggestItems = [];
			suggestTotal = 0;
			suggestKeyword = query;
			suggestScope = scopeName;
			suggestFailed = true;
			activeIndex = -1;
		} finally {
			if (suggestController === controller) {
				suggestController = undefined;
				suggestLoading = false;
			}
		}
	}

	function handleInput(event: Event) {
		const value = (event.currentTarget as HTMLInputElement).value;
		text = value;
		oninput?.(value);
		scheduleSuggest(value);
	}

	function handleFocus() {
		focused = true;
		if (!suggest) return;
		const query = text.trim().slice(0, SUGGEST_KEYWORD_MAX);
		if (!query) return;
		if (
			suggestScope === activeScope &&
			suggestKeyword === query &&
			(suggestItems.length > 0 || suggestFailed)
		) {
			suggestOpen = true;
			activeIndex = -1;
			return;
		}
		scheduleSuggest(text);
	}

	function handleScopeChange(value: SelectValue | null) {
		if (!suggest || !focused || !text.trim()) return;
		const nextScope = typeof value === 'string' && value ? value : 'title';
		scheduleSuggest(text, nextScope);
	}

	function handleWindowPointerDown(event: PointerEvent) {
		if (suggestOpen && root && !root.contains(event.target as Node)) closeSuggest();
	}

	function getSuggestHref(post: SuggestPost): string {
		return `/${post.dynastyId}/${post.id}`;
	}

	let allHref = $derived(
		suggestKeyword
			? `/search/${activeScope}?keyword=${encodeURIComponent(suggestKeyword)}`
			: `/search/${activeScope}`
	);

	function selectActiveSuggest() {
		if (!root) return;
		root.querySelector<HTMLAnchorElement>(`a[id="${listId}-option-${activeIndex}"]`)?.click();
		closeSuggest();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!suggest) return;

		if (event.key === 'ArrowDown') {
			event.preventDefault();
			if (!suggestOpen) {
				if (!text.trim()) return;
				suggestOpen = true;
				if (suggestItems.length > 0) activeIndex = 0;
				else scheduleSuggest(text);
				return;
			}
			if (suggestItems.length > 0) {
				activeIndex = activeIndex < 0 ? 0 : (activeIndex + 1) % suggestItems.length;
			}
			return;
		}

		if (event.key === 'ArrowUp') {
			if (!suggestOpen) return;
			event.preventDefault();
			if (suggestItems.length > 0) {
				activeIndex = activeIndex <= 0 ? suggestItems.length - 1 : activeIndex - 1;
			}
			return;
		}

		if (event.key === 'Enter') {
			if (suggestOpen && activeIndex >= 0 && !suggestLoading && !suggestFailed) {
				const item = suggestItems[activeIndex];
				if (item) {
					event.preventDefault();
					selectActiveSuggest();
				}
			}
			return;
		}

		if (event.key === 'Escape') {
			if (suggestOpen) {
				event.preventDefault();
				closeSuggest();
			}
			return;
		}

		if (event.key === 'Tab') {
			if (suggestOpen) closeSuggest();
		}
	}

	$effect(() => {
		return () => {
			cancelSuggestPending();
		};
	});
</script>

<svelte:window onpointerdown={handleWindowPointerDown} />

{#snippet hl(value: string, needle: string)}
	{#each highlightParts(value, needle) as part, i (i)}{#if part.hit}<em class="hl">
				{part.text}
			</em>{:else}{part.text}{/if}{/each}
{/snippet}

<form
	bind:this={root}
	role="search"
	aria-label="站内搜索"
	aria-busy={busy}
	action={formAction}
	method="GET"
	class={['search-man', compact && 'compact']}
>
	{#if action}
		{#each Object.entries(params ?? {}) as [name, value] (name)}
			{#if value !== null && value !== undefined && value !== ''}
				<input type="hidden" {name} value={String(value)} />
			{/if}
		{/each}
	{:else}
		<div class="scope">
			<Dict
				class="scope-select"
				{dictKey}
				bind:value={scope}
				onchange={handleScopeChange}
				ariaLabel="搜索范围"
				size={compact ? 'small' : 'middle'}
			/>
		</div>
	{/if}
	<!-- svelte-ignore a11y_role_supports_aria_props_implicit (搜索框同时承担联想 combobox 交互) -->
	<input
		name="keyword"
		type="search"
		autocomplete="off"
		placeholder={inputPlaceholder}
		value={text}
		aria-label="搜索关键字"
		aria-expanded={suggest ? suggestOpen : undefined}
		aria-controls={suggest ? listId : undefined}
		aria-autocomplete={suggest ? 'list' : undefined}
		oninput={handleInput}
		onfocus={handleFocus}
		onkeydown={handleKeydown}
	/>
	<button type="submit" class="submit" aria-label="搜索" aria-busy={busy}>
		{#if busy}
			<span class="spin" aria-hidden="true">
				<LoaderCircle size={17} strokeWidth={1.8} />
			</span>
		{:else}
			<Search size={17} strokeWidth={1.8} />
		{/if}
		<span>寻诗</span>
	</button>

	{#if suggest && suggestOpen}
		<div class="suggest-panel" id={listId} role="listbox" aria-label="搜索联想">
			{#if suggestLoading}
				<div class="suggest-state" role="status">寻诗中…</div>
			{:else if suggestFailed}
				<div class="suggest-state" role="status">联想暂不可用，按回车直接搜索</div>
			{:else if suggestItems.length === 0}
				<div class="suggest-state" role="status">
					未寻得“{suggestKeyword}”相关诗词，按回车搜索
				</div>
			{:else}
				{#each suggestItems as item, i (item.id)}
					<a
						id={`${listId}-option-${i}`}
						class={['suggest-item', i === activeIndex && 'is-active']}
						role="option"
						aria-selected={i === activeIndex}
						href={getSuggestHref(item)}
						onpointerenter={() => (activeIndex = i)}
						onclick={() => closeSuggest()}
					>
						<span class="suggest-main">
							<span class="suggest-title">{@render hl(item.title, suggestKeyword)}</span>
							{#if activeScope === 'content' && item.matched && item.matched !== item.title}
								<span class="suggest-snippet">
									{@render hl(item.matched, suggestKeyword)}
								</span>
							{/if}
						</span>
						<span class="suggest-author">{item.authorName}</span>
					</a>
				{/each}
				<a class="suggest-all" href={allHref} onclick={() => closeSuggest()}>
					<span>查看全部 {suggestTotal.toLocaleString('zh-CN')} 条结果</span>
					<span aria-hidden="true">→</span>
				</a>
			{/if}
		</div>
	{/if}
</form>

<style>
	.search-man {
		position: relative;
		display: flex;
		align-items: stretch;
		width: 100%;
		max-width: 620px;
		height: 52px;
		background: var(--paper-raised);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		box-shadow: var(--shadow-sm);
		transition:
			border-color 0.2s,
			box-shadow 0.2s;
	}

	.search-man:focus-within {
		border-color: var(--cinnabar);
		box-shadow:
			0 0 0 3px var(--cinnabar-glow),
			var(--shadow-sm);
	}

	.search-man.compact {
		height: 42px;
		max-width: 420px;
	}

	.scope {
		position: relative;
		display: flex;
		align-items: stretch;
		flex: none;
		border-right: 1px solid var(--line);
		border-radius: var(--radius) 0 0 var(--radius);
		background: var(--paper-deep);
		/* 桥接 ui/Select 的设计令牌到站点宣纸墨韵主题 */
		--ui-color-text: var(--ink);
		--ui-color-text-secondary: var(--ink-soft);
		--ui-color-text-tertiary: var(--ink-soft);
		--ui-color-bg: transparent;
		--ui-color-bg-hover: var(--cinnabar-wash);
		--ui-color-border: transparent;
		--ui-color-primary: var(--cinnabar);
		--ui-color-primary-bg: var(--cinnabar-wash);
		--ui-color-split: var(--line);
		--ui-radius: var(--radius);
		--ui-shadow-md: var(--shadow-md);
	}

	.search-man .scope :global(.scope-select.ui-select) {
		width: 98px;
		height: 100%;
	}

	.search-man .scope :global(.scope-select.ui-select .ui-select-trigger-row) {
		height: 100%;
		padding: 0 8px 0 13px;
		border: 0;
		border-radius: 0;
		background: transparent;
		box-shadow: none;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-soft);
	}

	.search-man .scope :global(.scope-select.ui-select .ui-select-dropdown) {
		top: calc(100% + 6px);
		left: 0;
		width: 100%;
		min-width: 0;
		max-height: 240px;
		border-color: var(--line);
		background: var(--paper-raised);
		box-shadow: var(--shadow-md);
	}

	.search-man .scope :global(.scope-select.ui-select .ui-select-option) {
		padding: 6px 12px;
		font-family: var(--font-sans);
		font-size: 13px;
	}

	.search-man .scope :global(.scope-select.ui-select .ui-select-option.is-selected) {
		color: var(--cinnabar);
		background: var(--cinnabar-wash);
	}

	input:not([type='hidden']) {
		flex: 1;
		min-width: 0;
		padding: 0 16px;
		border: 0;
		border-radius: 0;
		background: transparent;
		color: var(--ink);
		font-family: var(--font-sans);
		font-size: 15px;
		outline: none;
	}

	input:not([type='hidden'])::placeholder {
		color: var(--ink-faint);
	}

	.submit {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		padding: 0 22px;
		border-radius: 0 var(--radius) var(--radius) 0;
		background: var(--cinnabar);
		color: var(--ink-inverse);
		font-family: var(--font-sans);
		font-size: 14px;
		letter-spacing: 0.12em;
		transition: background 0.2s;
	}

	.submit:hover {
		background: var(--cinnabar-deep);
	}

	.spin {
		display: inline-flex;
		align-items: center;
		animation: spin 0.9s linear infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.suggest-panel {
		position: absolute;
		top: calc(100% + 8px);
		left: 0;
		right: 0;
		z-index: 70;
		max-height: 340px;
		padding: 6px;
		overflow-y: auto;
		text-align: left;
		background: var(--paper-raised);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		box-shadow: var(--shadow-md);
	}

	.suggest-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 8px 10px;
		border-radius: calc(var(--radius) - 2px);
		color: var(--ink);
		font-size: 14px;
		line-height: 1.4;
		transition: background 0.15s;
	}

	.suggest-item:hover,
	.suggest-item.is-active {
		background: var(--cinnabar-wash);
	}

	.suggest-main {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.suggest-title {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.suggest-snippet {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}

	.suggest-author {
		flex: none;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}

	.suggest-panel :global(.hl) {
		font-style: normal;
		font-weight: 600;
		color: var(--cinnabar);
	}

	.suggest-state {
		padding: 14px 10px;
		text-align: center;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-faint);
	}

	.suggest-all {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-top: 4px;
		padding: 10px 10px 6px;
		border-top: 1px solid var(--line-soft);
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--cinnabar);
	}

	.suggest-all:hover {
		color: var(--cinnabar-deep);
	}

	@media (max-width: 600px) {
		.search-man {
			height: 48px;
		}

		.search-man.compact {
			height: 40px;
		}

		.search-man .scope :global(.scope-select.ui-select) {
			width: 96px;
		}

		.search-man .scope :global(.scope-select.ui-select .ui-select-trigger-row) {
			padding: 0 4px 0 9px;
			font-size: 12px;
		}

		input:not([type='hidden']) {
			padding: 0 10px;
			font-size: 14px;
		}

		.submit {
			padding: 0 14px;
		}

		.submit span {
			display: none;
		}
	}
</style>
