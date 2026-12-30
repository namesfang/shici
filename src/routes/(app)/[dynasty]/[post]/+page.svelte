<script lang="ts">
	import { deserialize } from '$app/forms';
	import { goto, refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import { ALargeSmall, Columns3, Copy, Flag, Heart, Search, Type } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import CorrectionModal from '#lib/components/(app)/CorrectionModal.svelte';
	import Seal from '#lib/components/Seal.svelte';
	import { Button, inject } from '#lib/components/ui';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const message = inject();
	let vertical = $state(false);
	let correctionOpen = $state(false);
	let favoritePending = $state(false);

	type PoemFont = 'song' | 'kai' | 'fang';
	const poemFonts: { value: PoemFont; label: string }[] = [
		{ value: 'song', label: '宋体' },
		{ value: 'kai', label: '楷体' },
		{ value: 'fang', label: '仿宋' }
	];
	let poemFont = $state<PoemFont>('song');
	let poemFontLabel = $derived(poemFonts.find((item) => item.value === poemFont)?.label ?? '宋体');

	type PoemSize = 'sm' | 'md' | 'lg';
	const poemSizes: { value: PoemSize; label: string }[] = [
		{ value: 'sm', label: '小字' },
		{ value: 'md', label: '中字' },
		{ value: 'lg', label: '大字' }
	];
	let poemSize = $state<PoemSize>('md');
	let poemSizeLabel = $derived(poemSizes.find((item) => item.value === poemSize)?.label ?? '中字');

	onMount(() => {
		// 首屏已由 app.html 内联脚本按 localStorage 写入 data-poem-font，这里同步按钮展示状态
		const saved = document.documentElement.dataset.poemFont;
		poemFont = saved === 'kai' || saved === 'fang' ? saved : 'song';
		const savedSize = document.documentElement.dataset.poemSize;
		poemSize = savedSize === 'sm' || savedSize === 'lg' ? savedSize : 'md';
	});

	function cyclePoemFont() {
		const index = poemFonts.findIndex((item) => item.value === poemFont);
		const next = poemFonts[(index + 1) % poemFonts.length] ?? poemFonts[0];
		poemFont = next.value;
		document.documentElement.dataset.poemFont = next.value;
		try {
			localStorage.setItem('shici-poem-font', next.value);
		} catch {
			// 隐私模式下忽略存储失败
		}
	}

	function cyclePoemSize() {
		const index = poemSizes.findIndex((item) => item.value === poemSize);
		const next = poemSizes[(index + 1) % poemSizes.length] ?? poemSizes[0];
		poemSize = next.value;
		document.documentElement.dataset.poemSize = next.value;
		try {
			localStorage.setItem('shici-poem-size', next.value);
		} catch {
			// 隐私模式下忽略存储失败
		}
	}

	async function handleFavorite() {
		if (favoritePending || !data.user) return;
		favoritePending = true;
		try {
			const response = await fetch('?/favorite', {
				method: 'POST',
				body: new FormData(),
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			if (result.type === 'success') {
				const msg = typeof result.data?.message === 'string' ? result.data.message : '';
				message.ok(msg || '操作成功');
				await refreshAll();
			} else if (result.type === 'failure') {
				const msg = typeof result.data?.message === 'string' ? result.data.message : '';
				message.fail(msg || '操作失败，请稍后重试');
			} else if (result.type === 'redirect') {
				await goto(result.location);
			} else {
				message.fail('操作失败，请稍后重试');
			}
		} catch {
			message.fail('网络异常，请稍后重试');
		} finally {
			favoritePending = false;
		}
	}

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
			message.ok('已复制全诗');
		} catch {
			message.fail('复制失败，请手动选择文本复制');
		}
	}

	let bodyEl = $state<HTMLElement | null>(null);
	let trackEl = $state<HTMLElement | null>(null);
	let trackWidth = $state(0);
	let contentWidth = $state(0);
	let viewportWidth = $state(0);
	let scrollOffset = $state(0);
	let dragging = $state(false);
	let dragStartX = 0;
	let dragStartOffset = 0;
	let panning = $state(false);
	let panPointerId: number | null = null;
	let panStartX = 0;
	let panStartOffset = 0;

	const lineTotal = $derived(data.couplets.reduce((total, couplet) => total + couplet.length, 0));
	const maxOffset = $derived(Math.max(0, contentWidth - viewportWidth));
	const canScroll = $derived(vertical && maxOffset > 1);
	const thumbWidth = $derived.by(() => {
		if (trackWidth <= 0) return 0;
		const ratio = viewportWidth / Math.max(contentWidth, viewportWidth);
		return Math.min(trackWidth, Math.max(36, trackWidth * ratio));
	});
	const thumbTravel = $derived(Math.max(0, trackWidth - thumbWidth));
	const thumbPos = $derived(
		maxOffset > 0 && thumbTravel > 0 ? (scrollOffset / maxOffset) * thumbTravel : 0
	);
	const scrollPercent = $derived(
		maxOffset > 0 ? Math.round((Math.min(scrollOffset, maxOffset) / maxOffset) * 100) : 0
	);

	function clamp(value: number, min: number, max: number) {
		return Math.min(max, Math.max(min, value));
	}

	// RTL 滚动容器：现代浏览器 scrollLeft 为 [-max, 0]，旧内核为 [0, max]，绝对值即距起点的偏移
	function readOffset(el: HTMLElement) {
		const max = Math.max(0, el.scrollWidth - el.clientWidth);
		return clamp(Math.abs(el.scrollLeft), 0, max);
	}

	function measure() {
		const el = bodyEl;
		if (!el) return;
		viewportWidth = el.clientWidth;
		contentWidth = el.scrollWidth;
		scrollOffset = readOffset(el);
	}

	function setOffset(offset: number) {
		const el = bodyEl;
		if (!el) return;
		const next = clamp(offset, 0, maxOffset);
		el.scrollLeft = -next;
		// 兼容旧内核（scrollLeft 取正值、0 为最右）
		if (next > 0 && Math.abs(el.scrollLeft) < 1) el.scrollLeft = next;
		scrollOffset = readOffset(el);
	}

	function handlePoemScroll() {
		if (!vertical || !bodyEl) return;
		scrollOffset = readOffset(bodyEl);
	}

	function handlePoemPointerDown(event: PointerEvent) {
		if (!canScroll || !bodyEl) return;
		if (event.pointerType === 'touch') return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		event.preventDefault();
		panning = true;
		panPointerId = event.pointerId;
		panStartX = event.clientX;
		panStartOffset = scrollOffset;
		bodyEl.setPointerCapture(event.pointerId);
	}

	function handlePoemPointerMove(event: PointerEvent) {
		if (!panning || event.pointerId !== panPointerId || !bodyEl) return;
		// 竖排 RTL：向左拖拽内容（clientX 变小）对应偏移量增大，读下一列
		setOffset(panStartOffset + (panStartX - event.clientX));
	}

	function handlePoemPointerUp(event: PointerEvent) {
		if (!panning || event.pointerId !== panPointerId) return;
		panning = false;
		panPointerId = null;
		if (bodyEl?.hasPointerCapture(event.pointerId)) {
			bodyEl.releasePointerCapture(event.pointerId);
		}
	}

	function handleTrackPointerDown(event: PointerEvent) {
		if (!canScroll || !trackEl || !bodyEl) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		event.preventDefault();
		const rect = trackEl.getBoundingClientRect();
		const x = event.clientX - rect.left;
		const thumbLeft = thumbTravel - thumbPos;
		const onThumb = x >= thumbLeft && x <= thumbLeft + thumbWidth;
		if (onThumb) {
			dragStartOffset = scrollOffset;
		} else {
			const fraction = clamp((trackWidth - x - thumbWidth / 2) / Math.max(thumbTravel, 1), 0, 1);
			dragStartOffset = fraction * maxOffset;
			setOffset(dragStartOffset);
		}
		dragStartX = event.clientX;
		dragging = true;
		trackEl.setPointerCapture(event.pointerId);
	}

	function handleTrackPointerMove(event: PointerEvent) {
		if (!dragging) return;
		const delta = (dragStartX - event.clientX) / Math.max(thumbTravel, 1);
		setOffset(dragStartOffset + delta * maxOffset);
	}

	function handleTrackPointerUp(event: PointerEvent) {
		if (!dragging) return;
		dragging = false;
		if (trackEl?.hasPointerCapture(event.pointerId)) {
			trackEl.releasePointerCapture(event.pointerId);
		}
	}

	function handleTrackKeydown(event: KeyboardEvent) {
		if (!canScroll) return;
		const step = Math.max(60, viewportWidth * 0.6);
		if (event.key === 'ArrowLeft') {
			event.preventDefault();
			setOffset(scrollOffset + step);
		} else if (event.key === 'ArrowRight') {
			event.preventDefault();
			setOffset(scrollOffset - step);
		} else if (event.key === 'Home') {
			event.preventDefault();
			setOffset(0);
		} else if (event.key === 'End') {
			event.preventDefault();
			setOffset(maxOffset);
		}
	}

	$effect(() => {
		if (!vertical || !bodyEl || lineTotal === 0) {
			scrollOffset = 0;
			return;
		}
		const el = bodyEl;
		const observer = new ResizeObserver(measure);
		observer.observe(el);
		const frame = requestAnimationFrame(measure);
		measure();
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
		};
	});

	$effect(() => {
		// 切换正文字体或字号后字形尺寸变化，竖排下需重新测量内容宽度与滑块位置
		const font = poemFont;
		const size = poemSize;
		if (!vertical || !font || !size) return;
		const frame = requestAnimationFrame(measure);
		return () => cancelAnimationFrame(frame);
	});

	$effect(() => {
		if (!vertical || !trackEl) {
			trackWidth = 0;
			return;
		}
		const el = trackEl;
		trackWidth = el.clientWidth;
		const observer = new ResizeObserver(() => {
			trackWidth = el.clientWidth;
		});
		observer.observe(el);
		return () => observer.disconnect();
	});
</script>

<svelte:head>
	<title>{data.detail.title} · {data.detail.author?.fullname ?? ''} · {data.env.TITLE}</title>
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
			<Seal text={data.detail.dynasty?.name?.[0] ?? '诗'} size="lg" />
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
			<div class="poem-reader">
				<section
					id="poem-body"
					bind:this={bodyEl}
					role="group"
					aria-label="诗词正文"
					class={[
						'poem-body',
						vertical && 'vertical',
						canScroll && 'is-pannable',
						panning && 'is-panning'
					]}
					onscroll={handlePoemScroll}
					onpointerdown={handlePoemPointerDown}
					onpointermove={handlePoemPointerMove}
					onpointerup={handlePoemPointerUp}
					onpointercancel={handlePoemPointerUp}
				>
					{#each data.couplets as couplet, ci (ci)}
						<p class="couplet">
							{#each couplet as line, li (li)}
								<span>{line}</span>
							{/each}
						</p>
					{/each}
				</section>
				{#if canScroll}
					<div class="poem-scrollbar">
						<div
							bind:this={trackEl}
							class={['poem-track', dragging && 'is-dragging']}
							role="scrollbar"
							tabindex="0"
							aria-controls="poem-body"
							aria-label="竖排横向滚动位置"
							aria-orientation="horizontal"
							aria-valuemin="0"
							aria-valuemax="100"
							aria-valuenow={scrollPercent}
							onpointerdown={handleTrackPointerDown}
							onpointermove={handleTrackPointerMove}
							onpointerup={handleTrackPointerUp}
							onpointercancel={handleTrackPointerUp}
							onkeydown={handleTrackKeydown}
						>
							<div
								class="poem-thumb"
								style:width="{thumbWidth}px"
								style:transform="translateX({thumbTravel - thumbPos}px)"
							></div>
						</div>
					</div>
				{/if}
			</div>
		{:else}
			<p class="no-body muted">此诗词正文暂缺，欢迎提交纠错补充。</p>
		{/if}

		<div class="ink-rule orn"><span>◎</span></div>

		<footer class="poem-actions">
			{#if data.user}
				<Button
					shape="round"
					type="text"
					class={data.favorited ? 'is-active' : ''}
					loading={favoritePending}
					onclick={handleFavorite}
					title={data.favorited ? '点击取消收藏' : '点击收藏'}
					ariaLabel={data.favorited ? '取消收藏' : '收藏'}
				>
					{#snippet icon()}
						<Heart size={17} strokeWidth={1.6} fill={data.favorited ? 'currentColor' : 'none'} />
					{/snippet}
					{data.favorited ? '已收藏' : '收藏'}
					{data.favCount > 0 ? `(${data.favCount})` : ''}
				</Button>
			{:else}
				<Button
					shape="round"
					href="/login?redirectTo={encodeURIComponent(page.url.pathname + page.url.search)}"
					type="text"
					title="登录后收藏"
				>
					{#snippet icon()}
						<Heart size={17} strokeWidth={1.6} />
					{/snippet}
					收藏 {data.favCount > 0 ? `(${data.favCount})` : ''}
				</Button>
			{/if}
			<Button shape="round" type="text" onclick={copyPoem}>
				{#snippet icon()}
					<Copy size={17} strokeWidth={1.6} />
				{/snippet}
				复制全诗
			</Button>
			<Button
				shape="round"
				type="text"
				onclick={cyclePoemFont}
				title="切换正文字体（宋体 / 楷体 / 仿宋）"
				ariaLabel={`切换正文字体，当前${poemFontLabel}`}
			>
				{#snippet icon()}
					<Type size={17} strokeWidth={1.6} />
				{/snippet}
				{poemFontLabel}
			</Button>
			<Button
				shape="round"
				type="text"
				onclick={cyclePoemSize}
				title="切换正文字号（小字 / 中字 / 大字）"
				ariaLabel={`切换正文字号，当前${poemSizeLabel}`}
			>
				{#snippet icon()}
					<ALargeSmall size={17} strokeWidth={1.6} />
				{/snippet}
				{poemSizeLabel}
			</Button>
			<Button
				shape="round"
				type="text"
				class={vertical ? 'is-active' : ''}
				onclick={() => (vertical = !vertical)}
				title="切换横排与竖排阅读"
			>
				{#snippet icon()}
					<Columns3 size={17} strokeWidth={1.6} />
				{/snippet}
				{vertical ? '横排' : '竖排'}
			</Button>
			<Button shape="round" type="text" onclick={() => (correctionOpen = true)} title="提交纠错">
				{#snippet icon()}
					<Flag size={17} strokeWidth={1.6} />
				{/snippet}
				纠错
			</Button>
			<Button
				shape="round"
				href="/search/content?keyword={encodeURIComponent(data.detail.title)}"
				type="text"
			>
				{#snippet icon()}
					<Search size={17} strokeWidth={1.6} />
				{/snippet}
				寻同类
			</Button>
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
			</div>
			<p class="profile-text">{data.detail.author.profiles}</p>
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

<CorrectionModal
	bind:open={correctionOpen}
	title={data.detail.title}
	author={data.detail.author?.fullname ?? ''}
/>

<style>
	.detail-wrap {
		--ui-color-primary: var(--cinnabar);
		--ui-color-primary-hover: var(--cinnabar-deep);
		--ui-color-primary-bg: var(--cinnabar-wash);
		--ui-color-text: var(--ink-soft);
		--ui-color-text-secondary: var(--ink-soft);
		--ui-color-text-tertiary: var(--ink-faint);
		--ui-color-text-inverse: var(--ink-inverse);
		--ui-color-bg: var(--paper-raised);
		--ui-color-bg-hover: var(--cinnabar-wash);
		--ui-color-border: var(--line);
		--ui-radius: var(--radius);
		--ui-font: var(--font-sans);
		--ui-font-size: 13px;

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

	.poem-reader {
		margin: clamp(34px, 5vw, 56px) auto;
	}

	.poem-body {
		margin: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: clamp(14px, 2.4vw, 24px);
		font-family: var(--font-serif);
		font-size: clamp(1.16rem, 2.3vw, 1.55rem);
		letter-spacing: 0.16em;
		line-height: 2.1;
	}

	/* 字体切换：由 html[data-poem-font] 驱动（首屏脚本见 src/app.html），作用于标题与诗词正文 */
	:global(html[data-poem-font='kai']) .poem-head h1,
	:global(html[data-poem-font='kai']) .poem-body {
		font-family: var(--font-kai);
	}

	:global(html[data-poem-font='fang']) .poem-head h1,
	:global(html[data-poem-font='fang']) .poem-body {
		font-family: var(--font-fang);
	}

	:global(html[data-poem-size='sm']) .poem-body {
		font-size: clamp(1rem, 2vw, 1.32rem);
	}

	:global(html[data-poem-size='lg']) .poem-body {
		font-size: clamp(1.34rem, 2.7vw, 1.82rem);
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

	/* 竖排：每句独立成列（writing-mode 只作用于句子），单行内从右向左排列，超出时横向滚动 */
	.poem-body.vertical {
		flex-direction: row;
		flex-wrap: nowrap;
		direction: rtl;
		align-items: flex-start;
		justify-content: safe center;
		column-gap: clamp(20px, 3vw, 36px);
		padding: 8px 2px;
		overflow-x: auto;
		overflow-y: hidden;
		scrollbar-width: none;
		-ms-overflow-style: none;
	}

	.poem-body.vertical::-webkit-scrollbar {
		display: none;
	}

	.poem-body.vertical.is-pannable {
		cursor: grab;
		user-select: none;
		-webkit-user-select: none;
	}

	.poem-body.vertical.is-pannable.is-panning {
		cursor: grabbing;
	}

	.poem-body.vertical .couplet {
		flex: none;
		flex-direction: row;
		direction: rtl;
		align-items: flex-start;
		gap: clamp(4px, 0.8vw, 10px);
	}

	.poem-body.vertical .couplet span {
		writing-mode: vertical-rl;
		direction: ltr;
		text-orientation: upright;
		letter-spacing: 0.22em;
		line-height: 1.8;
	}

	.poem-scrollbar {
		display: flex;
		justify-content: center;
		margin-top: 6px;
	}

	.poem-track {
		position: relative;
		width: min(100%, 360px);
		height: 18px;
		cursor: pointer;
		direction: ltr;
		touch-action: none;
		user-select: none;
	}

	.poem-track::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 7px;
		height: 4px;
		border-radius: 999px;
		background: var(--line);
	}

	.poem-track:focus-visible {
		outline: 2px solid var(--cinnabar);
		outline-offset: 3px;
		border-radius: 999px;
	}

	.poem-thumb {
		position: absolute;
		left: 0;
		top: 5px;
		height: 8px;
		border-radius: 999px;
		background: var(--ink-faint);
		cursor: grab;
		transition: background 0.2s;
	}

	.poem-track:hover .poem-thumb,
	.poem-track.is-dragging .poem-thumb {
		background: var(--cinnabar);
	}

	.poem-track.is-dragging .poem-thumb {
		cursor: grabbing;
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

	.poem-actions :global(.ui-btn-text) {
		color: var(--ink-soft);
	}

	.poem-actions :global(.ui-btn-text:hover:not(:disabled):not([aria-disabled='true'])),
	.poem-actions :global(.ui-btn.is-active) {
		color: var(--cinnabar);
		background: var(--cinnabar-wash);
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
		padding: 4px 0;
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
		transition: color 0.2s;
	}

	.near-link:hover span {
		color: var(--cinnabar);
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

		.author-card {
			padding: 18px;
		}
	}
</style>
