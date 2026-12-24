<script lang="ts">
	import { Moon, Sun } from '@lucide/svelte';
	import { onMount } from 'svelte';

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

<button
	type="button"
	class="theme-toggle"
	onclick={toggle}
	title={theme === 'dark' ? '切换为亮色（宣纸）' : '切换为暗色（松烟）'}
	aria-label={theme === 'dark' ? '切换为亮色模式' : '切换为暗色模式'}
>
	{#if theme === 'dark'}
		<Sun size={17} strokeWidth={1.6} />
	{:else}
		<Moon size={17} strokeWidth={1.6} />
	{/if}
	<span class="label">{theme === 'dark' ? '亮色' : '暗色'}</span>
</button>

<style>
	.theme-toggle {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 7px 11px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--ink-soft);
		font-family: var(--font-sans);
		font-size: 13px;
		letter-spacing: 0.04em;
		transition:
			color 0.2s,
			border-color 0.2s,
			background 0.2s;
	}

	.theme-toggle:hover {
		color: var(--cinnabar);
		border-color: var(--cinnabar);
		background: var(--cinnabar-wash);
	}

	@media (max-width: 720px) {
		.label {
			display: none;
		}

		.theme-toggle {
			padding: 8px;
		}
	}
</style>
