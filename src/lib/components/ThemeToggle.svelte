<script lang="ts">
	import { Moon, Sun } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { Button } from '#lib/components/ui';

	type Theme = 'light' | 'dark';
	let theme = $state<Theme>('light');

	onMount(() => {
		const current = document.documentElement.dataset.theme;
		theme = current === 'dark' ? 'dark' : 'light';
	});

	function toggle() {
		theme = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.dataset.theme = theme;
		const meta = document.querySelector('meta[name="theme-color"]');
		meta?.setAttribute('content', theme === 'dark' ? '#171614' : '#f6f1e7');
		try {
			localStorage.setItem('shici-theme', theme);
		} catch {
			// 隐私模式下忽略存储失败
		}
	}
</script>

<Button
	type="text"
	size="middle"
	shape="circle"
	onclick={toggle}
	title={theme === 'dark' ? '切换为亮色（宣纸）' : '切换为暗色（松烟）'}
	ariaLabel={theme === 'dark' ? '切换为亮色模式' : '切换为暗色模式'}
>
	{#snippet icon()}
		{#if theme === 'dark'}
			<Sun size={17} strokeWidth={1.6} />
		{:else}
			<Moon size={17} strokeWidth={1.6} />
		{/if}
	{/snippet}
</Button>
