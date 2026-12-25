<script lang="ts">
	import { Search } from '@lucide/svelte';
	import Dict from './Dict.svelte';
	import type { SelectValue } from './ui/select.js';

	let {
		keyword = '',
		type = 'title',
		compact = false,
		dictKey = 'search_options',
		action,
		params,
		placeholder: placeholderProp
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
	} = $props();

	const placeholders: Record<string, string> = {
		title: '输入诗词标题…',
		author: '输入诗人姓名…',
		content: '输入诗句、意象…'
	};

	// 可写派生：路由切换搜索类型（如结果页 tab）时自动同步下拉选中项
	let scope = $derived<SelectValue | null>(type);
	let activeScope = $derived(typeof scope === 'string' && scope ? scope : type || 'title');
	let formAction = $derived(action ?? `/search/${activeScope}`);
	let inputPlaceholder = $derived(
		placeholderProp ?? placeholders[activeScope] ?? placeholders.title
	);
</script>

<form
	role="search"
	aria-label="站内搜索"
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
				ariaLabel="搜索范围"
				size={compact ? 'small' : 'middle'}
			/>
		</div>
	{/if}
	<input
		name="keyword"
		type="search"
		autocomplete="off"
		placeholder={inputPlaceholder}
		value={keyword}
		aria-label="搜索关键字"
	/>
	<button type="submit" class="submit" aria-label="搜索">
		<Search size={17} strokeWidth={1.8} />
		<span>寻诗</span>
	</button>
</form>

<style>
	.search-man {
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
