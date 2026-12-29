<script lang="ts">
	let {
		page,
		totalPages,
		href
	}: {
		page: number;
		totalPages: number;
		href: (p: number) => string;
	} = $props();

	type Item = { kind: 'page'; value: number } | { kind: 'gap' };

	let items = $derived.by(() => {
		const result: Item[] = [];
		const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
		const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
		let prev = 0;
		for (const p of sorted) {
			if (prev && p - prev > 1) result.push({ kind: 'gap' });
			result.push({ kind: 'page', value: p });
			prev = p;
		}
		return result;
	});
</script>

{#if totalPages > 1}
	<nav class="pagination" aria-label="分页导航">
		{#if page > 1}
			<a href={href(page - 1)} rel="prev">上一页</a>
		{/if}
		{#each items as item, i (i)}
			{#if item.kind === 'gap'}
				<span class="ellipsis">…</span>
			{:else if item.value === page}
				<span class="current" aria-current="page">{item.value}</span>
			{:else}
				<a href={href(item.value)}>{item.value}</a>
			{/if}
		{/each}
		{#if page < totalPages}
			<a href={href(page + 1)} rel="next">下一页</a>
		{/if}
	</nav>
{/if}
