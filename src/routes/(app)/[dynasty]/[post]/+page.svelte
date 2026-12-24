<script lang="ts">
	import { Columns3, Copy, Heart, Search } from '@lucide/svelte';
	import { Brand } from '#lib/components/ui';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let vertical = $state(false);
	let copied = $state(false);
	let authorExpanded = $state(false);

	let plainText = $derived(
		[
			data.detail.title,
			`${data.detail.dynasty?.name ?? ''} · ${data.detail.author?.fullname ?? ''}`
		]
			.concat(data.couplets.map((couplet) => couplet.join('')))
			.join('\n')
	);

	async function copyPoem() {
		try {
			await navigator.clipboard.writeText(plainText);
			copied = true;
			setTimeout(() => (copied = false), 1800);
		} catch {
			copied = false;
		}
	}
</script>

<svelte:head>
	<title>{data.detail.title} · {data.detail.author?.fullname ?? ''} · 中华诗词网</title>
	<meta
		name="description"
		content="{data.detail.title}，{data.detail.dynasty?.name ?? ''}·{data.detail.author?.fullname ??
			''}：{data.couplets.flat().join('')}"
	/>
</svelte:head>

<div class="container detail-wrap">
	<nav class="breadcrumb" aria-label="面包屑">
		<a href="/">首页</a>
		<span>/</span>
		<a href="/{data.detail.dynastyId}">{data.detail.dynasty?.name}</a>
		<span>/</span>
		<a href="/author/{data.detail.authorId}">{data.detail.author?.fullname}</a>
		<span>/</span>
		<span class="current">{data.detail.title}</span>
	</nav>

	<article class="poem-sheet paper-card">
		<div class="sheet-corner" aria-hidden="true">
			<Brand text={data.detail.dynasty?.name?.[0] ?? '诗'} size="sm" />
		</div>

		<header class="poem-head">
			<h1>{data.detail.title}</h1>
			<p class="byline">
				<a href="/{data.detail.dynastyId}">{data.detail.dynasty?.name}</a>
				<span class="dot">·</span>
				<a href="/author/{data.detail.authorId}">{data.detail.author?.fullname}</a>
				{#if data.detail.form?.name}
					<span class="form-tag">{data.detail.form.name}</span>
				{/if}
			</p>
		</header>

		{#if data.couplets.length}
			<section class={['poem-body', vertical && 'vertical']}>
				{#each data.couplets as couplet, ci (ci)}
					<p class="couplet">
						{#each couplet as line, li (li)}
							<span>{line}</span>
						{/each}
					</p>
				{/each}
			</section>
		{:else}
			<p class="no-body muted">此诗词正文暂缺，欢迎提交纠错补充。</p>
		{/if}

		<div class="ink-rule orn"><span>◎</span></div>

		<footer class="poem-actions">
			<a class="action" href="/login" title="登录后收藏">
				<Heart size={17} strokeWidth={1.6} />
				<span>收藏 {data.favCount > 0 ? `(${data.favCount})` : ''}</span>
			</a>
			<button type="button" class="action" onclick={copyPoem}>
				<Copy size={17} strokeWidth={1.6} />
				<span>{copied ? '已复制' : '复制全诗'}</span>
			</button>
			<button
				type="button"
				class={['action', vertical && 'active']}
				onclick={() => (vertical = !vertical)}
				title="切换横排与竖排阅读"
			>
				<Columns3 size={17} strokeWidth={1.6} />
				<span>{vertical ? '横排' : '竖排'}</span>
			</button>
			<a class="action" href="/search/content?keyword={encodeURIComponent(data.detail.title)}">
				<Search size={17} strokeWidth={1.6} />
				<span>寻同类</span>
			</a>
		</footer>
	</article>

	{#if data.detail.author?.profiles}
		<section class="author-card paper-card">
			<div class="author-head">
				<div>
					<p class="eyebrow">诗人小传</p>
					<h2>
						<a href="/author/{data.detail.authorId}">{data.detail.author.fullname}</a>
					</h2>
				</div>
				<button
					type="button"
					class="btn btn-ghost"
					onclick={() => (authorExpanded = !authorExpanded)}
				>
					{authorExpanded ? '收起' : '展开'}
				</button>
			</div>
			<p class={['profile-text', !authorExpanded && 'clamped']}>{data.detail.author.profiles}</p>
		</section>
	{/if}

	<nav class="nearby" aria-label="上下篇导航">
		{#if data.prev}
			<a href="/{data.detail.dynastyId}/{data.prev.id}" class="near-link prev">
				<small>← 上一篇</small>
				<span>{data.prev.title}</span>
			</a>
		{:else}
			<span></span>
		{/if}
		{#if data.next}
			<a href="/{data.detail.dynastyId}/{data.next.id}" class="near-link next">
				<small>下一篇 →</small>
				<span>{data.next.title}</span>
			</a>
		{/if}
	</nav>

	{#if data.authorPosts.length}
		<section class="more-section">
			<div class="section-head">
				<div>
					<p class="eyebrow">同作者</p>
					<h2 class="section-title">{data.detail.author?.fullname} 的其他作品</h2>
				</div>
				<a href="/author/{data.detail.authorId}">全部作品 →</a>
			</div>
			<ul class="more-list">
				{#each data.authorPosts as item (item.id)}
					<li><a href="/{item.dynastyId}/{item.id}">{item.title}</a></li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

<style>
	.detail-wrap {
		padding-top: 30px;
	}

	.breadcrumb {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 22px;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}

	.breadcrumb a:hover {
		color: var(--cinnabar);
	}

	.breadcrumb .current {
		color: var(--ink-soft);
	}

	.poem-sheet {
		position: relative;
		padding: clamp(36px, 6vw, 72px) clamp(24px, 8vw, 110px) 28px;
		text-align: center;
		overflow: hidden;
	}

	.sheet-corner {
		position: absolute;
		top: 26px;
		right: 26px;
	}

	.poem-head h1 {
		font-size: clamp(1.9rem, 4vw, 2.7rem);
		font-weight: 600;
		letter-spacing: 0.14em;
		line-height: 1.4;
	}

	.byline {
		margin-top: 12px;
		font-size: 14px;
		color: var(--ink-soft);
		letter-spacing: 0.08em;
	}

	.byline a:hover {
		color: var(--cinnabar);
	}

	.byline .dot {
		margin: 0 8px;
		color: var(--cinnabar);
	}

	.form-tag {
		margin-left: 12px;
		padding: 2px 10px;
		border: 1px solid var(--line);
		border-radius: 999px;
		font-family: var(--font-sans);
		font-size: 11px;
		color: var(--jade);
	}

	.poem-body {
		margin: clamp(34px, 5vw, 56px) auto;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: clamp(14px, 2.4vw, 24px);
		font-size: clamp(1.16rem, 2.3vw, 1.55rem);
		letter-spacing: 0.16em;
		line-height: 2.1;
	}

	.couplet {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
	}

	.couplet span {
		white-space: pre-wrap;
	}

	.poem-body.vertical {
		writing-mode: vertical-rl;
		text-orientation: upright;
		max-height: 480px;
		flex-direction: row;
		align-items: flex-start;
		justify-content: center;
		gap: clamp(18px, 3vw, 34px);
		letter-spacing: 0.22em;
		line-height: 2;
		padding: 8px 0;
		overflow-x: auto;
	}

	.poem-body.vertical .couplet {
		flex-direction: row;
		gap: 0;
	}

	.no-body {
		padding: 40px 0;
	}

	.orn {
		max-width: 260px;
		margin: 0 auto;
		font-size: 12px;
		color: var(--cinnabar);
	}

	.poem-actions {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 22px;
	}

	.action {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		padding: 8px 15px;
		border: 1px solid transparent;
		border-radius: var(--radius);
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-soft);
		transition: all 0.2s;
	}

	.action:hover,
	.action.active {
		border-color: var(--line);
		background: var(--cinnabar-wash);
		color: var(--cinnabar);
	}

	.author-card {
		margin-top: 24px;
		padding: 24px 28px;
	}

	.author-head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px;
	}

	.author-head h2 {
		margin-top: 6px;
		font-size: 1.25rem;
	}

	.author-head h2 a:hover {
		color: var(--cinnabar);
	}

	.profile-text {
		margin-top: 14px;
		font-size: 14px;
		line-height: 2;
		color: var(--ink-soft);
		white-space: pre-wrap;
	}

	.profile-text.clamped {
		display: -webkit-box;
		line-clamp: 3;
		-webkit-line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.nearby {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		margin-top: 24px;
	}

	.near-link {
		display: flex;
		flex-direction: column;
		gap: 2px;
		max-width: 45%;
		padding: 12px 16px;
		border: 1px solid var(--line-soft);
		border-radius: var(--radius);
		background: var(--paper-raised);
		transition: border-color 0.2s;
	}

	.near-link:hover {
		border-color: var(--cinnabar);
	}

	.near-link small {
		font-family: var(--font-sans);
		font-size: 11px;
		color: var(--ink-faint);
	}

	.near-link span {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.near-link.next {
		text-align: right;
		margin-left: auto;
	}

	.more-section {
		margin-top: 56px;
	}

	.more-list {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	.more-list a {
		padding: 7px 16px;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--paper-raised);
		font-size: 14px;
		color: var(--ink-soft);
		transition: all 0.2s;
	}

	.more-list a:hover {
		border-color: var(--cinnabar);
		color: var(--cinnabar);
	}

	@media (max-width: 600px) {
		.poem-sheet {
			padding: 40px 20px 20px;
		}

		.sheet-corner {
			top: 14px;
			right: 14px;
		}

		.poem-body.vertical {
			max-height: 360px;
		}

		.author-card {
			padding: 18px;
		}
	}
</style>
