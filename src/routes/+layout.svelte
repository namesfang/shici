<script lang="ts">
	import '../app.css';
	import { ConfirmProvider, MessageProvider } from '#lib/components/ui';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<MessageProvider>
	<ConfirmProvider>
		{@render children()}
	</ConfirmProvider>
</MessageProvider>
