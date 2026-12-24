<script lang="ts">
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import Pagination from '#lib/components/Pagination.svelte';
	import { Brand } from '#lib/components/ui';
	import { highlightParts } from '#lib/highlight.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	function hrefFor(p: number): string {
		const q = new SvelteURLSearchParams();
		if (data.dynastyId) q.set('dynasty', String(data.dynastyId));
		if (data.keyword) q.set('keyword', data.keyword);
		if (p > 1) q.set('page', String(p));
		return `/author${q.toString() ? `?${q}` : ''}`;
	}
</script>

<section class="toolbar">
	<div class="container toolbar-inner">
		<div class="toolbar-title">
			<Brand text="人" size="sm" />
			<div>
				<h1>诗人名录</h1>
				<p>共 {data.total.toLocaleString('zh-CN')} 位诗人</p>
			</div>
		</div>
		<form method="GET" class="filter-form">
			{#if data.dynastyId}
				<input type="hidden" name="dynasty" value={data.dynastyId} />
			{/if}
			<input
				class="field"
				type="search"
				name="keyword"
				placeholder="搜索诗人姓名…"
				value={data.keyword}
				aria-label="搜索诗人"
			/>
			<button class="btn btn-primary" type="submit">搜索</button>
		</form>
	</div>
	<div class="container dynasty-filter">
		<a href="/author" class={{ active: !data.dynastyId }}>全部</a>
		{#each data.dynasties as dynasty (dynasty.id)}
			<a href="/author?dynasty={dynasty.id}" class={{ active: data.dynastyId === dynasty.id }}>
				{dynasty.name}
			</a>
		{/each}
	</div>
</section>

<div class="container author-content">
	{#if data.authors.length}
		<ul class="author-list">
			{#each data.authors as author (author.id)}
				<li>
					<a href="/author/{author.id}" class="author-card paper-card">
						<div class="author-avatar" aria-hidden="true">
							{author.fullname.slice(0, 1) || '诗'}
						</div>
						<div class="author-info">
							<h2>
								{#each highlightParts(author.fullname, data.keyword) as part, i (i)}
									{#if part.hit}<em class="hl">{part.text}</em>{:else}{part.text}{/if}
								{/each}
								{#if author.courtesy || author.pseudonym}
									<small>{[author.courtesy, author.pseudonym].filter(Boolean).join(' · ')}</small>
								{/if}
							</h2>
							{#if author.birth || author.death}
								<p class="dates">{author.birth || '?'} — {author.death || '?'}</p>
							{/if}
							<p class="profiles">
								{author.profiles || '暂无简介'}
							</p>
						</div>
					</a>
				</li>
			{/each}
		</ul>
		<Pagination page={data.page} totalPages={data.totalPages} href={hrefFor} />
	{:else}
		<div class="empty-state paper-card">
			<Brand text="空" />
			<h3>未寻得诗人</h3>
			<p>换个名字或朝代试试</p>
		</div>
	{/if}
</div>

<style>
	.toolbar {
		background: var(--paper-deep);
		border-bottom: 1px solid var(--line);
		padding: 28px 0 0;
	}

	.toolbar-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20px;
		flex-wrap: wrap;
		padding-bottom: 20px;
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
	}

	.filter-form {
		display: flex;
		gap: 8px;
		width: min(100%, 360px);
	}

	.dynasty-filter {
		display: flex;
		gap: 4px;
		overflow-x: auto;
		scrollbar-width: none;
	}

	.dynasty-filter::-webkit-scrollbar {
		display: none;
	}

	.dynasty-filter a {
		flex: none;
		padding: 10px 13px;
		font-size: 14px;
		color: var(--ink-soft);
		border-bottom: 2px solid transparent;
		transition: color 0.2s;
	}

	.dynasty-filter a:hover,
	.dynasty-filter a.active {
		color: var(--cinnabar);
	}

	.dynasty-filter a.active {
		border-bottom-color: var(--cinnabar);
		font-weight: 600;
	}

	.author-content {
		padding-top: 28px;
	}

	.author-list {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
	}

	.author-card {
		display: flex;
		align-items: flex-start;
		gap: 16px;
		padding: 20px 22px;
	}

	.author-card:hover {
		border-color: var(--cinnabar);
		transform: translateY(-2px);
	}

	.author-avatar {
		width: 46px;
		height: 46px;
		flex: none;
		display: grid;
		place-items: center;
		border: 1px solid var(--cinnabar);
		border-radius: 3px;
		color: var(--cinnabar);
		font-size: 22px;
		transform: rotate(-3deg);
	}

	.author-info {
		min-width: 0;
	}

	.author-info h2 {
		font-size: 1.18rem;
		font-weight: 600;
		letter-spacing: 0.06em;
	}

	.author-info h2 small {
		margin-left: 10px;
		font-family: var(--font-sans);
		font-size: 11px;
		font-weight: 400;
		color: var(--ink-faint);
	}

	.dates {
		margin-top: 2px;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--jade);
	}

	.profiles {
		margin-top: 8px;
		font-size: 13px;
		line-height: 1.8;
		color: var(--ink-soft);
		display: -webkit-box;
		line-clamp: 2;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	@media (max-width: 820px) {
		.author-list {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 600px) {
		.toolbar {
			padding-top: 20px;
		}

		.filter-form {
			width: 100%;
		}
	}
</style>
