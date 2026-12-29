<script lang="ts">
	import Pagination from '#lib/components/(app)/Pagination.svelte';
	import SearchMan from '#lib/components/SearchMan.svelte';
	import Seal from '#lib/components/Seal.svelte';
	import { highlightParts } from '#lib/highlight.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<section class="toolbar">
	<div class="container toolbar-inner">
		<div class="toolbar-title">
			<Seal text={data.dynasty.name[0]} size="lg" />
			<div>
				<h1>{data.dynasty.name}诗词</h1>
				<p>
					共 {data.total.toLocaleString('zh-CN')} 首 ·
					<a href="/author?dynasty={data.dynasty.id}">
						{data.authorCount.toLocaleString('zh-CN')} 位诗人
					</a>
				</p>
			</div>
		</div>
		<SearchMan
			action={`/${data.dynasty.id}`}
			keyword={data.keyword}
			placeholder="在本朝代搜索诗题…"
			compact
		/>
	</div>
</section>

<div class="container content">
	{#if data.posts.length}
		<ul class="post-list">
			{#each data.posts as post, i (post.id)}
				<li>
					<a href="/{data.dynasty.id}/{post.id}" title={post.title}>
						<span class="num">{String((data.page - 1) * 50 + i + 1).padStart(3, '0')}</span>
						<span class="entry">
							<span class="author">{post.authorName}</span>
							<span class="sep">•</span>
							{#each highlightParts(post.title, data.keyword) as part, i (i)}
								{#if part.hit}<em class="hl">{part.text}</em>{:else}{part.text}{/if}
							{/each}
						</span>
					</a>
				</li>
			{/each}
		</ul>
		<Pagination
			page={data.page}
			totalPages={data.totalPages}
			href={(p) =>
				`/${data.dynasty.id}?page=${p}${data.keyword ? `&keyword=${encodeURIComponent(data.keyword)}` : ''}`}
		/>
	{:else}
		<div class="empty-state paper-card">
			<Seal text="空" />
			<h3>{data.keyword ? '未寻得相关诗题' : '此朝代暂无收录'}</h3>
			<p>{data.keyword ? '换个关键字，或到全站搜索试试' : '可前往其他朝代浏览'}</p>
			<a class="btn" href="/{data.dynasty.id}">查看全部</a>
		</div>
	{/if}
</div>

<style>
	.toolbar {
		background: var(--paper-deep);
		border-bottom: 1px solid var(--line);
		padding: 28px 0;
	}

	.toolbar-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 24px;
		flex-wrap: wrap;
	}

	.toolbar-title {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.toolbar-title h1 {
		font-size: clamp(1.4rem, 2.6vw, 1.9rem);
		font-weight: 600;
		letter-spacing: 0.08em;
	}

	.toolbar-title p {
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-faint);
		margin-top: 2px;
	}

	.toolbar-title a {
		color: var(--jade);
	}

	.toolbar-title a:hover {
		color: var(--cinnabar);
	}

	.content {
		padding-top: 28px;
	}

	.post-list {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 36px;
	}

	.post-list li a {
		display: flex;
		align-items: baseline;
		gap: 14px;
		padding: 13px 8px;
		transition:
			padding-left 0.18s,
			background 0.18s,
			color 0.18s;
	}

	.post-list li a:hover {
		padding-left: 14px;
		background: var(--cinnabar-wash);
		color: var(--cinnabar-deep);
	}

	.num {
		font-family: var(--font-sans);
		font-size: 11px;
		color: var(--ink-faint);
		flex: none;
	}

	.entry {
		min-width: 0;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		font-size: 15px;
	}

	.author {
		color: var(--ink-soft);
	}

	.sep {
		margin: 0 6px;
		color: var(--cinnabar);
	}

	@media (max-width: 800px) {
		.post-list {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 600px) {
		.toolbar {
			padding: 20px 0;
		}
	}
</style>
