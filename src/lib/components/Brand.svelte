<script lang="ts">
	let {
		size = 'md',
		solid = false,
		trailing = ''
	}: { size?: 'sm' | 'md'; solid?: boolean; trailing?: string } = $props();
</script>

{#snippet logo()}
	<span
		class={['seal', 'seal-logo', size === 'sm' && 'seal-sm', solid && 'seal-solid']}
		aria-hidden="true"
	>
		<img src="/logo_128.png" alt="" width="128" height="128" />
	</span>
{/snippet}

{#if trailing}
	<span class="brand">
		{@render logo()}
		<span class="brand-title">{trailing}</span>
	</span>
{:else}
	{@render logo()}
{/if}
