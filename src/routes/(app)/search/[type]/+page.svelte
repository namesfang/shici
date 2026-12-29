<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Pagination from '#lib/components/(app)/Pagination.svelte';
	import Seal from '#lib/components/Seal.svelte';
	import SearchMan from '#lib/components/SearchMan.svelte';
	import { highlightParts } from '#lib/highlight.js';
	import type { PageData } from './$types';

	type SearchType = 'title' | 'author' | 'content';

	interface SearchPost {
		id: number;
		dynastyId: number;
		title: string;
		authorName: string;
		matched: string;
	}

	interface SearchView {
		type: SearchType;
		keyword: string;
		total: number;
		page: number;
		totalPages: number;
		posts: SearchPost[];
	}

	let { data }: { data: PageData } = $props();

	const tabs = [
		{ value: 'title', label: '诗词标题' },
		{ value: 'author', label: '诗词作者' },
		{ value: 'content', label: '诗词内容' }
	];

	const LIVE_DEBOUNCE = 260;
	const KEYWORD_MAX = 80;

	// 输入框文本与结果视图由本地状态驱动，输入即动态刷新列表
	let keyword = $state(untrack(() => data.keyword));
	let view = $state<SearchView>(
		untrack(() => ({
			type: data.type,
			keyword: data.keyword,
			total: data.total,
			page: data.page,
			totalPages: data.totalPages,
			posts: data.posts
		}))
	);
	let pending = $state(false);
	let failed = $state(false);

	let timer: ReturnType<typeof setTimeout> | undefined;
	let controller: AbortController | undefined;

	let displayKeyword = $derived(keyword.trim().slice(0, KEYWORD_MAX));

	// 路由数据真正变化（翻页、切换 tab、外链进入、后退）时同步本地视图；
	// 浅层路由只改 URL，不会让这里的 key 变化，避免覆盖实时结果。
	let loadedKey = '';
	$effect(() => {
		const key = `${data.type}|${data.keyword}|${data.page}|${data.total}`;
		if (key === loadedKey) return;
		loadedKey = key;
		keyword = data.keyword;
		view = {
			type: data.type,
			keyword: data.keyword,
			total: data.total,
			page: data.page,
			totalPages: data.totalPages,
			posts: data.posts
		};
		pending = false;
		failed = false;
	});

	function cancelLive() {
		if (timer !== undefined) {
			clearTimeout(timer);
			timer = undefined;
		}
		controller?.abort();
		controller = undefined;
	}

	$effect(() => {
		return () => cancelLive();
	});

	function searchHref(type: string, kw: string): string {
		const trimmed = kw.trim().slice(0, KEYWORD_MAX);
		return trimmed ? `/search/${type}?keyword=${encodeURIComponent(trimmed)}` : `/search/${type}`;
	}

	function syncUrl(kw: string) {
		const target = new URL(`/search/${data.type}`, page.url.origin);
		if (kw) target.searchParams.set('keyword', kw);
		if (target.href === page.url.href) return;
		void goto(target, { shallow: true, replace: true, state: page.state });
	}

	function handleInput(value: string) {
		keyword = value;
		failed = false;
		cancelLive();

		const kw = value.trim().slice(0, KEYWORD_MAX);
		if (kw === view.keyword && view.page === 1) {
			pending = false;
			syncUrl(kw);
			return;
		}

		if (!kw) {
			pending = false;
			view = {
				type: data.type,
				keyword: '',
				total: 0,
				page: 1,
				totalPages: 1,
				posts: []
			};
			syncUrl('');
			return;
		}

		pending = true;
		timer = setTimeout(() => {
			timer = undefined;
			void runLive(kw);
		}, LIVE_DEBOUNCE);
	}

	async function runLive(kw: string) {
		const next = new AbortController();
		controller = next;
		try {
			const response = await fetch(
				`/api/search/${data.type}?keyword=${encodeURIComponent(kw)}&page=1`,
				{ signal: next.signal }
			);
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const payload = (await response.json()) as Partial<SearchView>;
			if (next.signal.aborted) return;
			view = {
				type: data.type,
				keyword: typeof payload.keyword === 'string' ? payload.keyword : kw,
				total: typeof payload.total === 'number' ? payload.total : 0,
				page: 1,
				totalPages: typeof payload.totalPages === 'number' ? payload.totalPages : 1,
				posts: Array.isArray(payload.posts) ? payload.posts : []
			};
			failed = false;
			syncUrl(view.keyword);
		} catch {
			if (next.signal.aborted) return;
			failed = true;
		} finally {
			if (controller === next) {
				controller = undefined;
				pending = false;
			}
		}
	}

	function retry() {
		const kw = keyword.trim().slice(0, KEYWORD_MAX);
		if (!kw) return;
		cancelLive();
		failed = false;
		pending = true;
		void runLive(kw);
	}
</script>

<section class="toolbar">
	<div class="container toolbar-inner">
		<div>
			<p class="eyebrow">寻诗</p>
			<h1>{displayKeyword ? `“${displayKeyword}”的搜索结果` : '搜索诗词'}</h1>
			{#if displayKeyword}
				<p class="muted">
					{#if pending}
						正在寻诗…
					{:else if failed}
						搜索未完成
					{:else}
						共寻得 {view.total.toLocaleString('zh-CN')} 首相关诗词
					{/if}
				</p>
			{/if}
		</div>
		<SearchMan type={data.type} {keyword} compact busy={pending} oninput={handleInput} />
	</div>
	<div class="container tabs">
		{#each tabs as tab (tab.value)}
			<a href={searchHref(tab.value, keyword)} class={{ active: data.type === tab.value }}>
				{tab.label}
			</a>
		{/each}
	</div>
</section>

<div class={['container results', pending && 'is-refreshing']} aria-busy={pending}>
	{#if failed}
		<div class="live-notice paper-card" role="alert">
			<span>实时搜索暂时不可用，请稍后重试。</span>
			<button type="button" class="retry" onclick={retry}>重试</button>
		</div>
	{/if}

	{#if view.posts.length}
		<ul class="result-list">
			{#each view.posts as post, i (post.id)}
				<li>
					<a href="/{post.dynastyId}/{post.id}">
						<span class="num">{String((view.page - 1) * 50 + i + 1).padStart(3, '0')}</span>
						<div class="body">
							<p class="line">
								<span class="author">{post.authorName}</span>
								<span class="sep">•</span>
								{#each highlightParts(post.title, view.keyword) as part, i (i)}
									{#if part.hit}<em class="hl">{part.text}</em>{:else}{part.text}{/if}
								{/each}
							</p>
							{#if view.type === 'content' && post.matched && post.matched !== post.title}
								<p class="snippet">
									{#each highlightParts(post.matched, view.keyword) as part, i (i)}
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
			page={view.page}
			totalPages={view.totalPages}
			href={(p) => `/search/${view.type}?keyword=${encodeURIComponent(view.keyword)}&page=${p}`}
		/>
	{:else if pending}
		<div class="empty-state paper-card">
			<Seal text="觅" />
			<h3>正在寻诗…</h3>
			<p>片刻即得结果</p>
		</div>
	{:else}
		<div class="empty-state paper-card">
			<Seal text="觅" />
			<h3>{displayKeyword ? '未寻得对应诗词' : '输入关键字开始寻诗'}</h3>
			<p>{displayKeyword ? '可切换搜索范围，或换一个意象试试' : '支持按标题、作者、诗句检索'}</p>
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
		transition: opacity 0.15s;
	}

	.results.is-refreshing .result-list,
	.results.is-refreshing :global(.pagination) {
		opacity: 0.45;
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

	.live-notice {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 16px;
		padding: 12px 16px;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-soft);
	}

	.retry {
		flex: none;
		padding: 6px 14px;
		border: 1px solid var(--cinnabar);
		border-radius: var(--radius);
		background: transparent;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--cinnabar);
		transition:
			background 0.18s,
			color 0.18s;
	}

	.retry:hover {
		background: var(--cinnabar);
		color: var(--ink-inverse);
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
