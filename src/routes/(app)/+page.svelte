<script lang="ts">
	import Brand from '#lib/components/Brand.svelte';
	import Seal from '#lib/components/Seal.svelte';
	import SearchMan from '#lib/components/SearchMan.svelte';
	import SiteNotice from '#lib/components/(app)/SiteNotice.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<meta
		name="description"
		content="{data.env
			.TITLE}收录 {data.postCount} 首诗词、{data.authorCount} 位诗人，按朝代、诗人、诗句检索，免费开放阅读。"
	/>
</svelte:head>

{#if data.notice}
	<div class="container notice-wrap">
		<SiteNotice text={data.notice} />
	</div>
{/if}

<section class="hero">
	<div class="container hero-inner">
		<div class="hero-mark" aria-hidden="true">
			<Brand solid />
			<span class="vertical-line"></span>
		</div>
		<p class="eyebrow">中华诗词 · 上至先秦 下至当代</p>
		<h1>一纸墨香<span class="dot">·</span>半部春秋</h1>
		<p class="hero-sub">
			收录 <strong>{data.postCount.toLocaleString('zh-CN')}</strong> 首诗词，
			<strong>{data.authorCount.toLocaleString('zh-CN')}</strong> 位诗人。<br />
			不必远求，且在此处，与古人共一轮明月。
		</p>
		<div class="hero-search">
			<SearchMan suggest />
		</div>
		<!-- <div class="hero-quick">
			<a href="/search/content?keyword=明月">明月</a>
			<a href="/search/content?keyword=春风">春风</a>
			<a href="/search/content?keyword=江南">江南</a>
			<a href="/search/author?keyword=李白">李白</a>
		</div> -->
	</div>
</section>

{#if data.today.length}
	<section class="section container">
		<div class="section-head">
			<div>
				<p class="eyebrow">今日读诗</p>
				<h2 class="section-title">拾一卷，静读片刻</h2>
			</div>
			<a href="/6">浏览唐代 →</a>
		</div>
		<div class="today-grid">
			{#each data.today as poem (poem.id)}
				<a class="poem-card paper-card" href="/{poem.dynastyId}/{poem.id}">
					<div class="poem-card-top">
						<span class="dynasty-tag">{poem.dynasty?.name ?? ''}</span>
						<Seal text="读" size="sm" />
					</div>
					<h3>{poem.title}</h3>
					<p class="author">{poem.author?.fullname ?? ''}</p>
					{#if poem.excerpt}
						<p class="excerpt">「{poem.excerpt}」</p>
					{/if}
				</a>
			{/each}
		</div>
	</section>
{/if}

<section class="section container">
	<div class="section-head">
		<div>
			<p class="eyebrow">朝代长卷</p>
			<h2 class="section-title">循时代而入</h2>
		</div>
		<a href="/author">诗人名录 →</a>
	</div>
	<div class="dynasty-grid">
		{#each data.dynasties as dynasty (dynasty.id)}
			<a href="/{dynasty.id}" class="dynasty-card paper-card">
				<span class="dynasty-index">{String(dynasty.id).padStart(2, '0')}</span>
				<strong>{dynasty.name}</strong>
				<small>{dynasty.postCount.toLocaleString('zh-CN')} 首</small>
			</a>
		{/each}
	</div>
</section>

{#if data.quotes.length}
	<section class="section container quotes-section">
		<div class="section-head">
			<div>
				<p class="eyebrow">名句拾遗</p>
				<h2 class="section-title">留一句在心上</h2>
			</div>
			<span class="quotes-hint">编者摘句 · 仅存出处</span>
		</div>
		<div class="quotes-grid">
			{#each data.quotes as quote (quote.id)}
				<figure class="quote-card paper-card">
					<span class="quote-mark" aria-hidden="true">“</span>
					<blockquote>
						{#each quote.text as line, lineIndex (lineIndex)}
							<span class="quote-line">{line}</span>
						{/each}
					</blockquote>
					{#if quote.remark}
						<p class="quote-remark">{quote.remark}</p>
					{/if}
					<figcaption>
						<a href="/{quote.dynastyId}/{quote.postId}">
							——{quote.title} · {quote.dynastyName}{quote.authorName}
						</a>
					</figcaption>
				</figure>
			{/each}
		</div>
	</section>
{/if}

{#if data.popular.length}
	<section class="section container popular-section">
		<div class="section-head">
			<div>
				<p class="eyebrow">传世名篇</p>
				<h2 class="section-title">最常被人寻访</h2>
			</div>
			<a href="/search/title?keyword=明月">更多诗题 →</a>
		</div>
		<ul>
			{#each data.popular as poem, i (poem.id)}
				<li>
					<a href="/{poem.dynastyId}/{poem.id}">
						<span class="rank">{String(i + 1).padStart(2, '0')}</span>
						<span class="title">{poem.title}</span>
						<span class="meta">{poem.dynasty?.name ?? ''} · {poem.author?.fullname ?? ''}</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if data.forms.length}
	<section class="section container forms-section">
		<div class="section-head">
			<div>
				<p class="eyebrow">诗体</p>
				<h2 class="section-title">格律与体裁</h2>
			</div>
		</div>
		<div class="form-row">
			{#each data.forms as form (form.id)}
				<span class="form-chip">{form.name}</span>
			{/each}
		</div>
	</section>
{/if}

<div class="container closing">
	<div class="ink-rule"><span>诗言志 · 歌永言</span></div>
</div>

<style>
	.notice-wrap {
		margin-top: 24px;
	}

	.hero {
		padding: 76px 0 64px;
		text-align: center;
		position: relative;
	}

	.hero-mark {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14px;
		margin-bottom: 26px;
	}

	.vertical-line {
		width: 1px;
		height: 42px;
		background: linear-gradient(var(--cinnabar), transparent);
	}

	.hero h1 {
		margin: 18px 0 18px;
		font-size: clamp(1.55rem, 7.2vw, 4.2rem);
		font-weight: 600;
		letter-spacing: 0.08em;
		line-height: 1.3;
	}

	.hero h1 .dot {
		color: var(--cinnabar);
		margin: 0 0.12em;
	}

	.hero-sub {
		font-size: clamp(0.98rem, 1.6vw, 1.1rem);
		color: var(--ink-soft);
		line-height: 2;
	}

	.hero-sub strong {
		color: var(--cinnabar);
		font-weight: 600;
	}

	.hero-search {
		display: flex;
		justify-content: center;
		margin-top: 34px;
	}

/* 	
	.hero-quick {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 18px;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-faint);
	}

	.hero-quick a {
		padding: 3px 11px;
		border: 1px solid var(--line);
		border-radius: 999px;
		color: var(--ink-soft);
		transition: all 0.2s;
	}

	.hero-quick a:hover {
		border-color: var(--cinnabar);
		color: var(--cinnabar);
		background: var(--cinnabar-wash);
	} */

	.section {
		margin-top: 68px;
	}

	.today-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 18px;
	}

	.poem-card {
		display: flex;
		flex-direction: column;
		padding: 22px 22px 24px;
		min-height: 210px;
	}

	.poem-card:hover {
		transform: translateY(-3px);
	}

	.poem-card-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.dynasty-tag {
		font-family: var(--font-sans);
		font-size: 11px;
		letter-spacing: 0.16em;
		color: var(--jade);
	}

	.poem-card h3 {
		margin-top: 18px;
		font-size: 1.25rem;
		font-weight: 600;
		letter-spacing: 0.06em;
	}

	.poem-card .author {
		margin-top: 4px;
		font-size: 13px;
		color: var(--ink-faint);
	}

	.poem-card .excerpt {
		margin-top: auto;
		padding-top: 18px;
		font-size: 14px;
		color: var(--ink-soft);
		line-height: 1.8;
		display: -webkit-box;
		line-clamp: 2;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.dynasty-grid {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 14px;
	}

	.dynasty-card {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding: 20px 18px;
		overflow: hidden;
	}

	.dynasty-card:hover {
		border-color: var(--cinnabar);
		transform: translateY(-2px);
	}

	.dynasty-index {
		font-family: var(--font-sans);
		font-size: 11px;
		letter-spacing: 0.14em;
		color: var(--cinnabar);
	}

	.dynasty-card strong {
		margin-top: 8px;
		font-size: 1.12rem;
		font-weight: 600;
		letter-spacing: 0.06em;
	}

	.dynasty-card small {
		margin-top: 4px;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}

	.quotes-section {
		position: relative;
	}

	.quotes-hint {
		font-family: var(--font-sans);
		font-size: 12px;
		letter-spacing: 0.08em;
		color: var(--ink-faint);
	}

	.quotes-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18px;
	}

	.quote-card {
		position: relative;
		display: flex;
		flex-direction: column;
		min-height: 190px;
		padding: 26px 26px 22px;
		overflow: hidden;
	}

	.quote-card::after {
		content: '';
		position: absolute;
		top: 12px;
		bottom: 12px;
		left: 0;
		width: 2px;
		background: linear-gradient(var(--cinnabar), transparent);
		opacity: 0.7;
	}

	.quote-mark {
		position: absolute;
		top: -12px;
		right: 16px;
		font-family: var(--font-serif);
		font-size: 88px;
		line-height: 1;
		color: var(--cinnabar);
		opacity: 0.1;
		pointer-events: none;
	}

	.quote-card blockquote {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding-left: 12px;
		font-size: clamp(1rem, 2vw, 1.18rem);
		letter-spacing: 0.07em;
		line-height: 1.9;
		color: var(--ink);
	}

	.quote-remark {
		margin-top: 12px;
		padding-left: 12px;
		font-family: var(--font-sans);
		font-size: 12px;
		line-height: 1.7;
		color: var(--ink-faint);
	}

	.quote-card figcaption {
		margin-top: auto;
		padding: 14px 12px 0;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-soft);
	}

	.quote-card figcaption a {
		transition: color 0.2s;
	}

	.quote-card figcaption a:hover {
		color: var(--cinnabar);
	}

	.popular-section ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 36px;
	}

	.popular-section li a {
		display: flex;
		align-items: baseline;
		gap: 14px;
		padding: 13px 4px;
		transition:
			padding-left 0.2s,
			color 0.2s;
	}

	.popular-section li a:hover {
		padding-left: 10px;
		color: var(--cinnabar);
	}

	.rank {
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--cinnabar);
	}

	.title {
		flex: 1;
		font-size: 15px;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.meta {
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
		white-space: nowrap;
	}

	.form-row {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.form-chip {
		padding: 7px 18px;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--paper-raised);
		font-size: 14px;
		color: var(--ink-soft);
	}

	.closing {
		margin-top: 72px;
		font-size: 13px;
		letter-spacing: 0.32em;
		color: var(--ink-faint);
	}

	@media (max-width: 1024px) {
		.today-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.dynasty-grid {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}

		.quotes-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 720px) {
		.notice-wrap {
			margin-top: 16px;
		}

		.hero {
			padding: 52px 0 40px;
		}

		.today-grid {
			grid-template-columns: 1fr;
			gap: 12px;
		}

		.poem-card {
			min-height: auto;
			padding: 18px;
		}

		.dynasty-grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 10px;
		}

		.dynasty-card {
			padding: 14px 12px;
		}

		.popular-section ul {
			grid-template-columns: 1fr;
		}

		.quote-card {
			min-height: auto;
			padding: 20px 18px 18px;
		}

		.quotes-hint {
			display: none;
		}

		.meta {
			display: none;
		}

		.section {
			margin-top: 48px;
		}
	}

	@media (max-width: 420px) {
		.dynasty-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
