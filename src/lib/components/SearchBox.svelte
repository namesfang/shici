<script lang="ts">
	import { Search } from '@lucide/svelte';
	import { untrack } from 'svelte';

	let {
		keyword = '',
		type = 'title',
		compact = false
	}: { keyword?: string; type?: string; compact?: boolean } = $props();

	let scope = $state(untrack(() => type));
	const scopes = [
		{ value: 'title', label: '诗词标题' },
		{ value: 'author', label: '诗人' },
		{ value: 'content', label: '诗词内容' }
	];
</script>

<form action="/search/{scope}" method="GET" class={['search-box', compact && 'compact']}>
	<label class="scope">
		<span class="sr-only">搜索范围</span>
		<select bind:value={scope} aria-label="搜索范围">
			{#each scopes as item (item.value)}
				<option value={item.value}>{item.label}</option>
			{/each}
		</select>
	</label>
	<input
		name="keyword"
		type="search"
		autocomplete="off"
		placeholder={scope === 'author'
			? '输入诗人姓名…'
			: scope === 'content'
				? '输入诗句、意象…'
				: '输入诗词标题…'}
		value={keyword}
		aria-label="搜索关键字"
	/>
	<button type="submit" class="submit" aria-label="搜索">
		<Search size={17} strokeWidth={1.8} />
		<span>寻诗</span>
	</button>
</form>

<style>
	.search-box {
		display: flex;
		align-items: stretch;
		width: 100%;
		max-width: 620px;
		height: 52px;
		background: var(--paper-raised);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		box-shadow: var(--shadow-sm);
		overflow: hidden;
		transition:
			border-color 0.2s,
			box-shadow 0.2s;
	}

	.search-box:focus-within {
		border-color: var(--cinnabar);
		box-shadow:
			0 0 0 3px var(--cinnabar-glow),
			var(--shadow-sm);
	}

	.search-box.compact {
		height: 42px;
		max-width: 420px;
	}

	.scope {
		display: flex;
		align-items: center;
		border-right: 1px solid var(--line);
		background: var(--paper-deep);
	}

	select {
		height: 100%;
		padding: 0 14px;
		border: 0;
		background: transparent;
		color: var(--ink-soft);
		font-family: var(--font-sans);
		font-size: 13px;
		cursor: pointer;
		outline: none;
	}

	input {
		flex: 1;
		min-width: 0;
		padding: 0 16px;
		border: 0;
		background: transparent;
		color: var(--ink);
		font-family: var(--font-sans);
		font-size: 15px;
		outline: none;
	}

	input::placeholder {
		color: var(--ink-faint);
	}

	.submit {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		padding: 0 22px;
		background: var(--cinnabar);
		color: var(--ink-inverse);
		font-family: var(--font-sans);
		font-size: 14px;
		letter-spacing: 0.12em;
		transition: background 0.2s;
	}

	.submit:hover {
		background: var(--cinnabar-deep);
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
	}

	@media (max-width: 600px) {
		.search-box {
			height: 48px;
		}

		select {
			padding: 0 8px;
			font-size: 12px;
		}

		input {
			padding: 0 10px;
			font-size: 14px;
		}

		.submit {
			padding: 0 14px;
		}

		.submit span {
			display: none;
		}
	}
</style>
