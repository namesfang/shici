<script lang="ts">
	import { applyAction, deserialize } from '$app/forms';
	import { invalidateAll, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Columns3, Copy, Flag, Heart, Search, X } from '@lucide/svelte';
	import {
		Brand,
		Button,
		Field,
		Form,
		Select,
		inject,
		type FormModel,
		type FormRules,
		type SelectOption
	} from '#lib/components/ui';
	import type { PageData } from './$types';

	interface CorrectionModel extends FormModel {
		type: string;
		content: string;
	}

	let { data }: { data: PageData } = $props();
	const message = inject();
	let vertical = $state(false);
	let authorExpanded = $state(false);
	let correctionOpen = $state(false);
	let submitting = $state(false);
	let favoritePending = $state(false);
	let correctionModel = $state<CorrectionModel>({ type: '2', content: '' });

	const correctionTypeOptions: SelectOption[] = [
		{ value: '2', label: '诗词内容' },
		{ value: '1', label: '诗人简介' }
	];

	const correctionRules: FormRules = {
		type: { required: true, message: '请选择纠错类型' },
		content: [
			{ required: true, message: '请填写问题描述' },
			{ max: 2000, message: '问题描述不能超过 2000 字' }
		]
	};

	function openCorrection() {
		correctionModel.type = '2';
		correctionModel.content = '';
		correctionOpen = true;
	}

	function closeCorrection() {
		correctionOpen = false;
	}

	async function handleCorrectionSubmit(values: FormModel) {
		if (submitting) return;
		submitting = true;
		try {
			const body = new FormData();
			for (const [key, value] of Object.entries(values)) {
				if (typeof value === 'string') body.set(key, value);
			}
			const response = await fetch('?/correction', {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			await applyAction(result);
			if (result.type === 'success') {
				const msg = typeof result.data?.message === 'string' ? result.data.message : '';
				correctionOpen = false;
				message.ok(msg || '纠错已提交，等待管理员处理');
			} else if (result.type === 'failure') {
				const msg = typeof result.data?.message === 'string' ? result.data.message : '';
				message.fail(msg || '提交失败，请稍后重试');
			} else {
				message.fail('提交失败，请稍后重试');
			}
		} catch {
			message.fail('网络异常，请稍后重试');
		} finally {
			submitting = false;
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
				await invalidateAll();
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

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && correctionOpen) closeCorrection();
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
				class={vertical ? 'is-active' : ''}
				onclick={() => (vertical = !vertical)}
				title="切换横排与竖排阅读"
			>
				{#snippet icon()}
					<Columns3 size={17} strokeWidth={1.6} />
				{/snippet}
				{vertical ? '横排' : '竖排'}
			</Button>
			<Button shape="round" type="text" onclick={openCorrection} title="提交纠错">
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
				<Button shape="round" ghost onclick={() => (authorExpanded = !authorExpanded)}>
					{authorExpanded ? '收起' : '展开'}
				</Button>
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

<svelte:window onkeydown={handleWindowKeydown} />

{#if correctionOpen}
	<div class="modal-layer">
		<button type="button" class="modal-backdrop" aria-label="关闭纠错弹窗" onclick={closeCorrection}
		></button>
		<div
			class="correction-modal paper-card"
			role="dialog"
			aria-modal="true"
			aria-labelledby="correction-title"
		>
			<div class="modal-head">
				<div>
					<p class="eyebrow">勘误</p>
					<h2 id="correction-title">提交纠错</h2>
				</div>
				<button type="button" class="modal-close" aria-label="关闭" onclick={closeCorrection}>
					<X size={18} strokeWidth={1.7} />
				</button>
			</div>
			<p class="modal-sub">《{data.detail.title}》 · {data.detail.author?.fullname ?? ''}</p>

			<div class="correction-form">
				<Form
					bind:model={correctionModel}
					rules={correctionRules}
					labelPosition="top"
					onsubmit={handleCorrectionSubmit}
				>
					<Field name="type" label="纠错类型">
						<Select
							bind:value={correctionModel.type}
							options={correctionTypeOptions}
							name="type"
							ariaLabel="纠错类型"
						/>
					</Field>
					<Field name="content" label="问题描述" hint="最多 2000 字">
						<textarea
							class="correction-textarea"
							name="content"
							rows="5"
							maxlength={2000}
							placeholder="请写明具体错字、缺句或修正建议"
							bind:value={correctionModel.content}></textarea>
					</Field>
					<div class="modal-actions">
						<Button shape="round" htmlType="button" onclick={closeCorrection}>取消</Button>
						<Button shape="round" type="primary" htmlType="submit" loading={submitting}>
							提交纠错
						</Button>
					</div>
				</Form>
			</div>
		</div>
	</div>
{/if}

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

	.poem-actions :global(.ui-btn-text) {
		color: var(--ink-soft);
	}

	.poem-actions :global(.ui-btn-text:hover:not(:disabled):not([aria-disabled='true'])),
	.poem-actions :global(.ui-btn.is-active) {
		color: var(--cinnabar);
		background: var(--cinnabar-wash);
	}

	.modal-layer {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: grid;
		place-items: center;
		padding: 20px;
	}

	.modal-backdrop {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		background: rgba(20, 17, 14, 0.52);
		cursor: default;
	}

	.correction-modal {
		--ui-color-primary: var(--cinnabar);
		--ui-color-primary-hover: var(--cinnabar-deep);
		--ui-color-primary-bg: var(--cinnabar-wash);
		--ui-color-error: var(--cinnabar);
		--ui-color-error-hover: var(--cinnabar-deep);
		--ui-color-error-bg: var(--cinnabar-wash);
		--ui-color-text: var(--ink);
		--ui-color-text-secondary: var(--ink-soft);
		--ui-color-text-tertiary: var(--ink-faint);
		--ui-color-text-inverse: var(--ink-inverse);
		--ui-color-bg: var(--paper-raised);
		--ui-color-bg-hover: var(--cinnabar-wash);
		--ui-color-border: var(--line);
		--ui-color-fill: var(--paper);
		--ui-color-split: var(--line-soft);
		--ui-radius: var(--radius);
		--ui-font: var(--font-sans);
		--ui-font-size: 13px;

		position: relative;
		width: min(100%, 520px);
		max-height: calc(100vh - 40px);
		padding: 26px 28px 24px;
		overflow-y: auto;
		box-shadow: var(--shadow-md);
	}

	.correction-modal:hover {
		box-shadow: var(--shadow-md);
	}

	.modal-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
	}

	.modal-head h2 {
		margin-top: 6px;
		font-size: 1.35rem;
		letter-spacing: 0.08em;
	}

	.modal-close {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 34px;
		height: 34px;
		border: 1px solid transparent;
		border-radius: var(--radius);
		color: var(--ink-soft);
		transition: all 0.2s;
	}

	.modal-close:hover {
		border-color: var(--line);
		background: var(--cinnabar-wash);
		color: var(--cinnabar);
	}

	.modal-sub {
		margin-top: 8px;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-faint);
	}

	.correction-form {
		margin-top: 18px;
	}

	.correction-textarea {
		display: block;
		width: 100%;
		min-height: 118px;
		padding: 8px 11px;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		color: var(--ui-color-text);
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		line-height: 1.7;
		resize: vertical;
		transition:
			border-color var(--ui-motion),
			box-shadow var(--ui-motion);
	}

	.correction-textarea::placeholder {
		color: var(--ui-color-text-tertiary);
	}

	.correction-textarea:hover {
		border-color: var(--ui-color-primary-hover);
	}

	.correction-textarea:focus {
		outline: none;
		border-color: var(--ui-color-primary);
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.correction-textarea:global([aria-invalid='true']) {
		border-color: var(--ui-color-error);
	}

	.correction-textarea:global([aria-invalid='true']):focus {
		border-color: var(--ui-color-error-hover);
		box-shadow: 0 0 0 2px var(--ui-color-error-bg);
	}

	.modal-actions {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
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

		.poem-body.vertical {
			max-height: 360px;
		}

		.author-card {
			padding: 18px;
		}

		.correction-modal {
			padding: 22px 20px 20px;
		}
	}
</style>
