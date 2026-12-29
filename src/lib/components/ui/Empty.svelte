<script lang="ts">
	import { Inbox } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import './ui.css';

	let {
		description = '暂无数据',
		image,
		children,
		class: className = ''
	}: {
		/** 空状态说明文字或自定义片段 */
		description?: string | Snippet;
		/** 自定义插画/图标片段，默认使用收件箱图标 */
		image?: Snippet;
		/** 底部操作区（如新增按钮、清除筛选等） */
		children?: Snippet;
		class?: string;
	} = $props();
</script>

<div class={['ui-empty', className]} role="status">
	<div class="ui-empty-image" aria-hidden="true">
		{#if image}
			{@render image()}
		{:else}
			<Inbox size={38} strokeWidth={1.3} />
		{/if}
	</div>
	{#if typeof description === 'string'}
		<p class="ui-empty-description">{description}</p>
	{:else}
		<div class="ui-empty-description">{@render description()}</div>
	{/if}
	{#if children}
		<div class="ui-empty-actions">{@render children()}</div>
	{/if}
</div>

<style>
	.ui-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10px;
		padding: 40px 16px;
		color: var(--ui-color-text-tertiary);
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		line-height: 1.5;
		text-align: center;
	}

	.ui-empty-image {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 68px;
		height: 68px;
		border-radius: 50%;
		background: var(--ui-color-fill);
		color: var(--ui-color-text-tertiary);
	}

	.ui-empty-description {
		margin: 0;
		color: var(--ui-color-text-secondary);
	}

	.ui-empty-actions {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		margin-top: 2px;
	}
</style>
