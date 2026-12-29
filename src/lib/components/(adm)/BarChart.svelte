<script lang="ts">
	let {
		title,
		items,
		unit = ''
	}: { title: string; items: { label: string; value: number }[]; unit?: string } = $props();

	const max = $derived(Math.max(1, ...items.map((i) => i.value)));
</script>

<div class="adm-card">
	<div class="adm-card-title">
		<span>{title}</span>
		<small>共 {items.length} 项</small>
	</div>
	<div class="adm-chart">
		{#each items as item (item.label)}
			<div
				class="adm-chart-row"
				title={`${item.label}：${item.value.toLocaleString('zh-CN')}${unit}`}
			>
				<span class="label">{item.label}</span>
				<span class="bar">
					<i style={`width: ${Math.max(2, (item.value / max) * 100)}%`}></i>
				</span>
				<span class="value">{item.value.toLocaleString('zh-CN')}{unit}</span>
			</div>
		{/each}
	</div>
</div>
