<script lang="ts">
	import { setContext, type Snippet } from 'svelte';
	import Confirm from './Confirm.svelte';
	import {
		ConfirmStore,
		createConfirmApi,
		getConfirmContextKey,
		type ConfirmContext
	} from './confirm.svelte.js';

	let { children }: { children?: Snippet } = $props();

	const store = new ConfirmStore();
	const context: ConfirmContext = {
		api: createConfirmApi(store),
		store
	};
	setContext(getConfirmContextKey(), context);
</script>

{@render children?.()}
<Confirm />
