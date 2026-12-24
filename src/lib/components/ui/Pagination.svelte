<script module lang="ts">
	export type PaginationSize = 'small' | 'middle' | 'large';
	export type PaginationTotalFormatter = (total: number, range: [number, number]) => string;
</script>

<script lang="ts">
	import { ChevronLeft, ChevronRight, Ellipsis } from '@lucide/svelte';
	import Select from './Select.svelte';
	import './ui.css';

	let {
		current = $bindable(1),
		pageSize = $bindable(10),
		total = 0,
		totalPages,
		href,
		siblingCount = 1,
		boundaryCount = 1,
		size = 'middle',
		simple = false,
		disabled = false,
		hideOnSinglePage = true,
		showTotal = false,
		showSizeChanger = false,
		pageSizeOptions = [10, 20, 50, 100],
		ariaLabel = '分页导航',
		class: className = '',
		onchange,
		onPageSizeChange
	}: {
		/** 当前页码（从 1 开始），支持双向绑定 */
		current?: number;
		/** 每页条数，支持双向绑定 */
		pageSize?: number;
		/** 数据总条数；未传 totalPages 时用于计算页数 */
		total?: number;
		/** 总页数；优先于 total / pageSize */
		totalPages?: number;
		/** 传入后页码渲染为 <a> 链接，适合 SSR / SEO；否则渲染为按钮 */
		href?: (page: number) => string;
		/** 当前页两侧显示的页码数 */
		siblingCount?: number;
		/** 首尾保留的页码数 */
		boundaryCount?: number;
		size?: PaginationSize;
		/** 简洁模式：仅显示上一页、当前页/总页数、下一页 */
		simple?: boolean;
		disabled?: boolean;
		/** 只有一页时是否隐藏，默认 true */
		hideOnSinglePage?: boolean;
		showTotal?: boolean | PaginationTotalFormatter;
		showSizeChanger?: boolean;
		pageSizeOptions?: number[];
		ariaLabel?: string;
		class?: string;
		onchange?: (page: number, pageSize: number) => void;
		onPageSizeChange?: (pageSize: number) => void;
	} = $props();

	type Item = { kind: 'page'; value: number } | { kind: 'gap' };

	let pageCount = $derived(
		totalPages !== undefined
			? Math.max(0, Math.floor(totalPages))
			: Math.max(0, Math.ceil(total / Math.max(1, pageSize)))
	);
	let effectiveTotal = $derived(total > 0 ? total : pageCount * pageSize);
	let active = $derived(Math.min(Math.max(1, Math.floor(current)), Math.max(1, pageCount)));
	let range = $derived<[number, number]>([
		(active - 1) * pageSize + 1,
		Math.min(active * pageSize, effectiveTotal)
	]);
	let totalText = $derived(
		typeof showTotal === 'function'
			? showTotal(effectiveTotal, range)
			: `共 ${effectiveTotal.toLocaleString('zh-CN')} 条`
	);
	let sizeOptions = $derived(pageSizeOptions.map((value) => ({ value, label: `${value} 条/页` })));

	let items = $derived.by(() => {
		const result: Item[] = [];
		if (pageCount < 1) return result;

		const pages: number[] = [];
		for (let p = 1; p <= Math.min(boundaryCount, pageCount); p++) pages.push(p);
		for (let p = Math.max(1, pageCount - boundaryCount + 1); p <= pageCount; p++) pages.push(p);
		for (let p = active - siblingCount; p <= active + siblingCount; p++) {
			if (p >= 1 && p <= pageCount) pages.push(p);
		}

		let prev = 0;
		for (const p of pages.sort((a, b) => a - b)) {
			if (p === prev) continue;
			if (prev) {
				if (p - prev === 2) result.push({ kind: 'page', value: prev + 1 });
				else if (p - prev > 2) result.push({ kind: 'gap' });
			}
			result.push({ kind: 'page', value: p });
			prev = p;
		}
		return result;
	});

	function go(target: number, event?: MouseEvent) {
		if (disabled || target < 1 || target > pageCount || target === active) {
			event?.preventDefault();
			return;
		}
		if (!href) {
			event?.preventDefault();
			current = target;
		}
		onchange?.(target, pageSize);
	}

	function handleSizeChange(value: string | number | null) {
		const next = Number(value);
		if (disabled || !Number.isFinite(next) || next <= 0 || next === pageSize) return;
		pageSize = next;
		onPageSizeChange?.(next);
		const nextPageCount =
			totalPages !== undefined ? pageCount : Math.max(1, Math.ceil(total / next));
		const nextPage = Math.min(active, nextPageCount);
		if (nextPage !== current) {
			current = nextPage;
			onchange?.(nextPage, next);
		}
	}
</script>

{#if pageCount > 0 && !(hideOnSinglePage && pageCount === 1)}
	<nav
		class={['ui-pagination', `ui-pagination-${size}`, simple && 'ui-pagination-simple', className]}
		aria-label={ariaLabel}
	>
		{#if showTotal}
			<span class="ui-pagination-total">{totalText}</span>
		{/if}

		<ul class="ui-pagination-list">
			<li>
				{#if disabled || active <= 1}
					<button
						type="button"
						class="ui-pagination-item ui-pagination-disabled"
						aria-label="上一页"
						disabled
					>
						<ChevronLeft size={15} strokeWidth={2} />
					</button>
				{:else if href}
					<a class="ui-pagination-item" href={href(active - 1)} rel="prev" aria-label="上一页">
						<ChevronLeft size={15} strokeWidth={2} />
					</a>
				{:else}
					<button
						type="button"
						class="ui-pagination-item"
						aria-label="上一页"
						onclick={(event) => go(active - 1, event)}
					>
						<ChevronLeft size={15} strokeWidth={2} />
					</button>
				{/if}
			</li>

			{#if simple}
				<li class="ui-pagination-simple-text">第 {active} / {pageCount} 页</li>
			{:else}
				{#each items as item, i (i)}
					<li>
						{#if item.kind === 'gap'}
							<span class="ui-pagination-ellipsis" aria-hidden="true">
								<Ellipsis size={15} strokeWidth={2} />
							</span>
						{:else if item.value === active}
							<span class="ui-pagination-item ui-pagination-active" aria-current="page">
								{item.value}
							</span>
						{:else if href}
							<a
								class="ui-pagination-item"
								href={href(item.value)}
								aria-label={`第 ${item.value} 页`}
								onclick={(event) => go(item.value, event)}
							>
								{item.value}
							</a>
						{:else}
							<button
								type="button"
								class="ui-pagination-item"
								aria-label={`第 ${item.value} 页`}
								onclick={(event) => go(item.value, event)}
							>
								{item.value}
							</button>
						{/if}
					</li>
				{/each}
			{/if}

			<li>
				{#if disabled || active >= pageCount}
					<button
						type="button"
						class="ui-pagination-item ui-pagination-disabled"
						aria-label="下一页"
						disabled
					>
						<ChevronRight size={15} strokeWidth={2} />
					</button>
				{:else if href}
					<a class="ui-pagination-item" href={href(active + 1)} rel="next" aria-label="下一页">
						<ChevronRight size={15} strokeWidth={2} />
					</a>
				{:else}
					<button
						type="button"
						class="ui-pagination-item"
						aria-label="下一页"
						onclick={(event) => go(active + 1, event)}
					>
						<ChevronRight size={15} strokeWidth={2} />
					</button>
				{/if}
			</li>
		</ul>

		{#if showSizeChanger && !simple}
			<div class="ui-pagination-sizer">
				<Select
					options={sizeOptions}
					value={pageSize}
					{size}
					{disabled}
					ariaLabel="每页条数"
					onchange={handleSizeChange}
				/>
			</div>
		{/if}
	</nav>
{/if}

<style>
	.ui-pagination {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		color: var(--ui-color-text);
	}

	.ui-pagination-list {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.ui-pagination-item {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: var(--ui-control-height-md);
		height: var(--ui-control-height-md);
		padding: 0 6px;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		color: var(--ui-color-text);
		font: inherit;
		font-variant-numeric: tabular-nums;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition:
			color var(--ui-motion),
			background var(--ui-motion),
			border-color var(--ui-motion);
	}

	.ui-pagination-item:hover:not(.ui-pagination-active):not(.ui-pagination-disabled) {
		color: var(--ui-color-primary);
		border-color: var(--ui-color-primary);
	}

	.ui-pagination-item:focus-visible {
		outline: none;
		border-color: var(--ui-color-primary);
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.ui-pagination-active {
		border-color: var(--ui-color-primary);
		background: var(--ui-color-primary);
		color: var(--ui-color-text-inverse);
		font-weight: 500;
		cursor: default;
	}

	.ui-pagination-disabled {
		color: var(--ui-color-text-tertiary);
		background: var(--ui-color-fill);
		cursor: not-allowed;
	}

	.ui-pagination-ellipsis {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: var(--ui-control-height-md);
		height: var(--ui-control-height-md);
		color: var(--ui-color-text-tertiary);
	}

	.ui-pagination-total,
	.ui-pagination-simple-text {
		color: var(--ui-color-text-secondary);
		font-variant-numeric: tabular-nums;
	}

	.ui-pagination-simple-text {
		padding: 0 4px;
	}

	.ui-pagination-sizer {
		width: 112px;
		flex: none;
	}

	.ui-pagination-small .ui-pagination-list {
		gap: 4px;
	}
	.ui-pagination-small .ui-pagination-item,
	.ui-pagination-small .ui-pagination-ellipsis {
		min-width: var(--ui-control-height-sm);
		height: var(--ui-control-height-sm);
		font-size: 12px;
	}

	.ui-pagination-large .ui-pagination-list {
		gap: 8px;
	}
	.ui-pagination-large .ui-pagination-item,
	.ui-pagination-large .ui-pagination-ellipsis {
		min-width: var(--ui-control-height-lg);
		height: var(--ui-control-height-lg);
		padding: 0 10px;
		font-size: 16px;
	}
</style>
