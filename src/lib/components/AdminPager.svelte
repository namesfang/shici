<script lang="ts">
	import { page } from '$app/state';

	let {
		page: current,
		totalPages,
		total,
		size
	}: { page: number; totalPages: number; total: number; size: number } = $props();

	function href(target: number): string {
		const url = new URL(page.url.href);
		url.searchParams.set('page', String(target));
		return `${url.pathname}${url.search}`;
	}

	const pages = $derived.by(() => {
		const list: number[] = [];
		const from = Math.max(1, current - 2);
		const to = Math.min(totalPages, from + 4);
		for (let i = from; i <= to; i++) list.push(i);
		if (list[0] > 1) list.unshift(1);
		if (list[list.length - 1] < totalPages) list.push(totalPages);
		return list;
	});
</script>

{#if total > 0}
	<div class="adm-pager">
		<span>
			共 {total.toLocaleString('zh-CN')} 条 · 每页 {size} 条 · 第 {current} / {totalPages} 页
		</span>
		<div class="adm-pager-links">
			{#if current > 1}
				<a href={href(current - 1)} rel="prev">上一页</a>
			{:else}
				<span class="disabled">上一页</span>
			{/if}
			{#each pages as item (item)}
				{#if item === current}
					<span class="current">{item}</span>
				{:else}
					<a href={href(item)}>{item}</a>
				{/if}
			{/each}
			{#if current < totalPages}
				<a href={href(current + 1)} rel="next">下一页</a>
			{:else}
				<span class="disabled">下一页</span>
			{/if}
		</div>
	</div>
{/if}
