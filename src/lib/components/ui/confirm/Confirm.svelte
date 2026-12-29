<script lang="ts">
	import { getContext } from 'svelte';
	import Modal from '../Modal.svelte';
	import Button from '../Button.svelte';
	import { getConfirmContextKey, type ConfirmContext } from './confirm.svelte.js';

	const { store } = getContext<ConfirmContext>(getConfirmContextKey());
	const current = $derived(store.current);
</script>

{#if current}
	<Modal
		open
		size="sm"
		class="ui-confirm"
		title={current.title}
		closable={current.closable}
		maskClosable={current.maskClosable}
		onclose={() => store.cancel()}
	>
		{#if current.content}
			<p class="ui-confirm-content">{current.content}</p>
		{/if}
		{#snippet footer()}
			{#if current.showCancel}
				<Button onclick={() => store.cancel()}>{current.cancelText}</Button>
			{/if}
			<Button type="primary" danger={current.danger} onclick={() => store.confirm()}>
				{current.okText}
			</Button>
		{/snippet}
	</Modal>
{/if}

<style>
	.ui-confirm-content {
		margin: 0;
		color: var(--ui-color-text-secondary);
		font-size: var(--ui-font-size);
		line-height: 1.7;
		word-break: break-word;
		white-space: pre-wrap;
	}
</style>
