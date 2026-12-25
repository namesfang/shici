<script lang="ts">
	import '../app.css';
	import { MessageProvider } from '#lib/components/ui';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<MessageProvider>
	{@render children()}
</MessageProvider>
