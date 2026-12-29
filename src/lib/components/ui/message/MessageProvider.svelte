<script lang="ts">
	import { setContext, type Snippet } from 'svelte';
	import Message from './Message.svelte';
	import {
		MessageStore,
		createMessageApi,
		getMessageContextKey,
		type MessageContext
	} from './message.svelte.js';

	let { children }: { children?: Snippet } = $props();

	const store = new MessageStore();
	const context: MessageContext = {
		api: createMessageApi(store),
		store
	};
	setContext(getMessageContextKey(), context);
</script>

{@render children?.()}
<Message />
