<script lang="ts">
	let {
		text = '诗',
		size = 'md',
		solid = false
	}: { text?: string; size?: 'sm' | 'md'; solid?: boolean } = $props();
</script>

<span class={['seal', size === 'sm' && 'seal-sm', solid && 'seal-solid']} aria-hidden="true">
	{text}
</span>
