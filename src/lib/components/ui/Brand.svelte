<script lang="ts">
	let {
		text = '诗',
		size = 'md',
		solid = false,
		trailing = ''
	}: { text?: string; size?: 'sm' | 'md'; solid?: boolean; trailing?: string } = $props();
</script>

{#snippet seal()}
	<span class={['seal', size === 'sm' && 'seal-sm', solid && 'seal-solid']} aria-hidden="true">
		{text}
	</span>
{/snippet}

{#if trailing}
	<span class="brand">
		{@render seal()}
		<span class="brand-title">{trailing}</span>
	</span>
{:else}
	{@render seal()}
{/if}
