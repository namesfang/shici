<script lang="ts">
	import Pagination from '#lib/components/Pagination.svelte';
	import { Brand } from '#lib/components/ui';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<meta name="description" content="{data.author.fullname}：{data.author.profiles || '诗人小传'}" />
</svelte:head>

<div class="container author-wrap">
	<nav class="breadcrumb" aria-label="面包屑">
		<a href="/">首页</a>
		<span>/</span>
		<a href="/author">诗人名录</a>
		<span>/</span>
		<span class="current">{data.author.fullname}</span>
	</nav>

	<section class="author-hero paper-card">
		<div class="hero-seal" aria-hidden="true">
			<Brand text={data.author.fullname.slice(0, 1) || '诗'} solid />
		</div>
		<div class="hero-info">
			<p class="eyebrow">{data.author.dynasty?.name ?? '诗人'}</p>
			<h1>{data.author.fullname}</h1>
			{#if data.author.courtesy || data.author.pseudonym || data.author.birth || data.author.death}
				<p class="meta">
					{#if data.author.courtesy}<span>字 {data.author.courtesy}</span>{/if}
					{#if data.author.pseudonym}<span>号 {data.author.pseudonym}</span>{/if}
					{#if data.author.birth || data.author.death}
						<span>{data.author.birth || '?'} — {data.author.death || '?'}</span>
					{/if}
				</p>
			{/if}
			{#if data.author.profiles}
				<p class="bio">{data.author.profiles}</p>
			{/if}
		</div>
	</section>

	<section class="works">
		<div class="section-head">
			<div>
				<p class="eyebrow">作品</p>
				<h2 class="section-title">共 {data.total.toLocaleString('zh-CN')} 首</h2>
			</div>
		</div>
		{#if data.posts.length}
			<ul class="post-list">
				{#each data.posts as post (post.id)}
					<li><a href="/{post.dynastyId}/{post.id}">{post.title}</a></li>
				{/each}
			</ul>
			<Pagination
				page={data.page}
				totalPages={data.totalPages}
				href={(p) => `/author/${data.author.id}${p > 1 ? `?page=${p}` : ''}`}
			/>
		{:else}
			<div class="empty-state paper-card">
				<Brand text="空" />
				<h3>暂无收录作品</h3>
			</div>
		{/if}
	</section>
</div>

<style>
	.author-wrap {
		padding-top: 30px;
	}

	.breadcrumb {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
		margin-bottom: 22px;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}

	.breadcrumb a:hover {
		color: var(--cinnabar);
	}

	.author-hero {
		display: flex;
		align-items: flex-start;
		gap: 26px;
		padding: clamp(26px, 4vw, 44px);
	}

	.hero-info {
		min-width: 0;
	}

	.author-hero h1 {
		margin-top: 10px;
		font-size: clamp(1.9rem, 4vw, 2.6rem);
		letter-spacing: 0.12em;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		gap: 16px;
		margin-top: 10px;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--jade);
	}

	.bio {
		margin-top: 18px;
		padding-top: 16px;
		border-top: 1px solid var(--line-soft);
		font-size: 15px;
		line-height: 2;
		color: var(--ink-soft);
		white-space: pre-wrap;
	}

	.works {
		margin-top: 48px;
	}

	.post-list {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 10px 20px;
	}

	.post-list a {
		display: block;
		padding: 11px 12px;
		border-bottom: 1px solid var(--line-soft);
		font-size: 15px;
		transition: all 0.18s;
	}

	.post-list a:hover {
		padding-left: 18px;
		color: var(--cinnabar);
		background: var(--cinnabar-wash);
	}

	@media (max-width: 800px) {
		.post-list {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 600px) {
		.author-hero {
			gap: 16px;
		}

		.post-list {
			grid-template-columns: 1fr;
		}
	}
</style>
