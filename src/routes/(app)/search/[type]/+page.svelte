<script lang="ts">
	import Pagination from '#lib/components/(app)/Pagination.svelte';
	import { Brand } from '#lib/components/ui';
	import SearchMan from '#lib/components/SearchMan.svelte';
	import { highlightParts } from '#lib/highlight.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const tabs = [
		{ value: 'title', label: '诗词标题' },
		{ value: 'author', label: '诗词作者' },
		{ value: 'content', label: '诗词内容' }
	];
</script>

<section class="toolbar">
	<div class="container toolbar-inner">
		<div>
			<p class="eyebrow">寻诗</p>
			<h1>{data.keyword ? `“${data.keyword}”的搜索结果` : '搜索诗词'}</h1>
			{#if data.keyword}
				<p class="muted">共寻得 {data.total.toLocaleString('zh-CN')} 首相关诗词</p>
			{/if}
		</div>
		<SearchMan type={data.type} keyword={data.keyword} compact />
	</div>
	<div class="container tabs">
		{#each tabs as tab (tab.value)}
			<a
				href="/search/{tab.value}?keyword={encodeURIComponent(data.keyword)}"
				class={{ active: data.type === tab.value }}
			>
				{tab.label}
			</a>
		{/each}
	</div>
</section>

<div class="container results">
	{#if data.posts.length}
		<ul class="result-list">
			{#each data.posts as post, i (post.id)}
				<li>
					<a href="/{post.dynastyId}/{post.id}">
						<span class="num">{String((data.page - 1) * 50 + i + 1).padStart(3, '0')}</span>
						<div class="body">
							<p class="line">
								<span class="author">{post.authorName}</span>
								<span class="sep">•</span>
								{#each highlightParts(post.title, data.keyword) as part, i (i)}
									{#if part.hit}<em class="hl">{part.text}</em>{:else}{part.text}{/if}
								{/each}
							</p>
							{#if data.type === 'content' && post.matched && post.matched !== post.title}
								<p class="snippet">
									{#each highlightParts(post.matched, data.keyword) as part, i (i)}
										{#if part.hit}<em class="hl">{part.text}</em>{:else}{part.text}{/if}
									{/each}
								</p>
							{/if}
						</div>
					</a>
				</li>
			{/each}
		</ul>
		<Pagination
			page={data.page}
			totalPages={data.totalPages}
			href={(p) => `/search/${data.type}?keyword=${encodeURIComponent(data.keyword)}&page=${p}`}
		/>
	{:else}
		<div class="empty-state paper-card">
			<Brand text="觅" />
			<h3>{data.keyword ? '未寻得对应诗词' : '输入关键字开始寻诗'}</h3>
			<p>{data.keyword ? '可切换搜索范围，或换一个意象试试' : '支持按标题、作者、诗句检索'}</p>
		</div>
	{/if}
</div>

<style>
	.toolbar {
		background: var(--paper-deep);
		border-bottom: 1px solid var(--line);
		padding: 30px 0 0;
	}

	.toolbar-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20px;
		flex-wrap: wrap;
		padding-bottom: 20px;
	}

	.toolbar h1 {
		margin-top: 8px;
		font-size: clamp(1.35rem, 2.5vw, 1.8rem);
		font-weight: 600;
		letter-spacing: 0.05em;
	}

	.toolbar .muted {
		font-family: var(--font-sans);
		font-size: 13px;
		margin-top: 4px;
	}

	.tabs {
		display: flex;
		gap: 24px;
		overflow-x: auto;
		scrollbar-width: none;
	}

	.tabs::-webkit-scrollbar {
		display: none;
	}

	.tabs a {
		flex: none;
		padding: 10px 2px;
		font-size: 14px;
		color: var(--ink-soft);
		border-bottom: 2px solid transparent;
	}

	.tabs a:hover,
	.tabs a.active {
		color: var(--cinnabar);
	}

	.tabs a.active {
		border-bottom-color: var(--cinnabar);
		font-weight: 600;
	}

	.results {
		padding-top: 26px;
	}

	.result-list {
		border-top: 1px solid var(--line);
	}

	.result-list li a {
		display: flex;
		align-items: baseline;
		gap: 16px;
		padding: 15px 10px;
		border-bottom: 1px solid var(--line-soft);
		transition:
			padding-left 0.18s,
			background 0.18s;
	}

	.result-list li a:hover {
		padding-left: 16px;
		background: var(--cinnabar-wash);
	}

	.num {
		flex: none;
		font-family: var(--font-sans);
		font-size: 11px;
		color: var(--ink-faint);
	}

	.body {
		min-width: 0;
	}

	.line {
		font-size: 16px;
	}

	.author {
		color: var(--ink-soft);
	}

	.sep {
		margin: 0 7px;
		color: var(--cinnabar);
	}

	.snippet {
		margin-top: 4px;
		font-size: 13px;
		color: var(--ink-faint);
	}

	@media (max-width: 600px) {
		.toolbar {
			padding-top: 22px;
		}

		.tabs {
			gap: 18px;
		}
	}
</style>
