<script lang="ts">
	let {
		text,
		size = 'md',
		solid = false
	}: { text: string; size?: 'sm' | 'md' | 'lg'; solid?: boolean } = $props();
</script>

<span
	class={[
		'seal',
		'seal-grid',
		size === 'sm' && 'seal-sm',
		size === 'lg' && 'seal-lg',
		solid && 'seal-solid'
	]}
	aria-hidden="true"
>
	{text}
</span>

<style>
	.seal-grid {
		background-image:
			linear-gradient(
				to right,
				transparent calc(50% - 0.5px),
				color-mix(in srgb, currentColor 28%, transparent) calc(50% - 0.5px),
				color-mix(in srgb, currentColor 28%, transparent) calc(50% + 0.5px),
				transparent calc(50% + 0.5px)
			),
			linear-gradient(
				to bottom,
				transparent calc(50% - 0.5px),
				color-mix(in srgb, currentColor 28%, transparent) calc(50% - 0.5px),
				color-mix(in srgb, currentColor 28%, transparent) calc(50% + 0.5px),
				transparent calc(50% + 0.5px)
			),
			linear-gradient(
				45deg,
				transparent calc(50% - 0.5px),
				color-mix(in srgb, currentColor 28%, transparent) calc(50% - 0.5px),
				color-mix(in srgb, currentColor 28%, transparent) calc(50% + 0.5px),
				transparent calc(50% + 0.5px)
			),
			linear-gradient(
				-45deg,
				transparent calc(50% - 0.5px),
				color-mix(in srgb, currentColor 28%, transparent) calc(50% - 0.5px),
				color-mix(in srgb, currentColor 28%, transparent) calc(50% + 0.5px),
				transparent calc(50% + 0.5px)
			);
	}
</style>
