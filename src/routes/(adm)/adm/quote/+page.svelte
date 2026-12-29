<script lang="ts">
	import { Search } from '@lucide/svelte';
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import {
		AutoComplete,
		Button,
		Popconfirm,
		Empty,
		Field,
		Form,
		Input,
		InputNumber,
		Modal,
		Pagination,
		Select,
		Switch,
		Textarea,
		inject,
		useFormMessage,
		type AutoCompleteFetcher,
		type AutoCompleteOption,
		type FormModel
	} from '#lib/components/ui';
	import { formatDate } from '#lib/format.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);
	const message = inject();

	function pagerHref(target: number): string {
		const url = new URL(page.url.href);
		url.searchParams.set('page', String(target));
		return `${url.pathname}${url.search}`;
	}

	const statusOptions = [
		{ value: '', label: '全部状态' },
		{ value: '1', label: '上架' },
		{ value: '0', label: '下架' }
	];

	interface QuoteModel extends FormModel {
		postId: number | null;
		postTitle: string;
		startId: number | null;
		endId: number | null;
		weight: number | null;
		status: number | null;
		remark: string;
	}

	interface QuoteLine {
		id: number;
		content: string;
	}

	function toNumber(value: number | string | null | undefined): number | null {
		if (value === null || value === undefined || value === '') return null;
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}

	function buildModel(item: PageData['items'][number] | null): QuoteModel {
		return {
			postId: toNumber(item?.postId),
			postTitle: item?.postTitle ?? '',
			startId: toNumber(item?.startId),
			endId: toNumber(item?.endId),
			weight: toNumber(item?.weight ?? 0),
			status: toNumber(item?.status ?? 1),
			remark: item?.remark ?? ''
		};
	}

	let modalOpen = $state(false);
	let submitting = $state(false);
	let editing = $state<PageData['items'][number] | null>(null);
	let model = $state<QuoteModel>(buildModel(null));

	let lines = $state<QuoteLine[]>([]);
	let linesLoading = $state(false);
	let linesFailed = $state(false);
	let selectedLineIds = $state<number[]>([]);
	let contentRequest = 0;
	let contentController: AbortController | undefined;

	let switchOnLabel = $derived(
		data.switchOptions.find((option) => option.value === '1')?.label ?? '开启'
	);
	let switchOffLabel = $derived(
		data.switchOptions.find((option) => option.value === '0')?.label ?? '关闭'
	);
	let selectedLines = $derived(lines.filter((line) => selectedLineIds.includes(line.id)));

	function cancelContentLoad() {
		contentController?.abort();
		contentController = undefined;
		contentRequest++;
		linesLoading = false;
	}

	function clearLines() {
		cancelContentLoad();
		lines = [];
		selectedLineIds = [];
		linesFailed = false;
		model.startId = null;
		model.endId = null;
	}

	function syncRangeToModel() {
		const selected = lines.filter((line) => selectedLineIds.includes(line.id));
		model.startId = selected.length > 0 ? selected[0].id : null;
		model.endId = selected.length > 0 ? selected[selected.length - 1].id : null;
	}

	async function loadPostContents(postId: number, range?: { startId: number; endId: number }) {
		cancelContentLoad();
		const requestId = contentRequest;
		const controller = new AbortController();
		contentController = controller;
		lines = [];
		selectedLineIds = [];
		linesFailed = false;
		linesLoading = true;
		model.startId = null;
		model.endId = null;
		try {
			const response = await fetch(`/adm/quote/contents?postId=${postId}`, {
				cache: 'no-store',
				signal: controller.signal
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const payload = (await response.json()) as {
				post?: { id: number; title: string };
				items?: QuoteLine[];
			};
			if (requestId !== contentRequest) return;
			const items = Array.isArray(payload.items) ? payload.items : [];
			lines = items;
			if (payload.post?.title && model.postId === postId) model.postTitle = payload.post.title;
			if (range) {
				selectedLineIds = items
					.filter((line) => line.id >= range.startId && line.id <= range.endId)
					.map((line) => line.id);
			}
			syncRangeToModel();
		} catch {
			if (requestId !== contentRequest || controller.signal.aborted) return;
			lines = [];
			selectedLineIds = [];
			linesFailed = true;
			syncRangeToModel();
		} finally {
			if (requestId === contentRequest) {
				linesLoading = false;
				if (contentController === controller) contentController = undefined;
			}
		}
	}

	const fetchPostOptions: AutoCompleteFetcher = async (keyword, { signal }) => {
		const response = await fetch(`/adm/quote/posts?keyword=${encodeURIComponent(keyword)}`, {
			cache: 'no-store',
			signal
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const rows = (await response.json()) as { id: number; title: string; author?: string }[];
		return rows.map((row) => ({
			value: row.id,
			label: row.title,
			description: row.author ? `${row.author} · #${row.id}` : `#${row.id}`
		}));
	};

	function handleTitleSearch() {
		if (
			model.postId === null &&
			lines.length === 0 &&
			!linesLoading &&
			model.startId === null &&
			model.endId === null
		) {
			return;
		}
		model.postId = null;
		clearLines();
	}

	function handleSelectPost(option: AutoCompleteOption) {
		const postId = Number(option.value);
		if (!Number.isInteger(postId) || postId < 1) return;
		model.postId = postId;
		model.postTitle = option.label;
		void loadPostContents(postId);
	}

	function toggleLine(id: number) {
		selectedLineIds = selectedLineIds.includes(id)
			? selectedLineIds.filter((item) => item !== id)
			: [...selectedLineIds, id];
		syncRangeToModel();
	}

	function openCreate() {
		editing = null;
		model = buildModel(null);
		clearLines();
		modalOpen = true;
	}

	function openEdit(item: PageData['items'][number]) {
		editing = item;
		model = buildModel(item);
		modalOpen = true;
		void loadPostContents(item.postId, { startId: item.startId, endId: item.endId });
	}

	function handleModalClose() {
		cancelContentLoad();
	}

	async function handleSubmit(values: FormModel) {
		if (submitting) return;
		submitting = true;
		try {
			const body = new FormData();
			if (editing) body.set('id', String(editing.id));
			for (const [key, value] of Object.entries(values)) {
				body.set(
					key,
					typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
						? String(value)
						: ''
				);
			}
			const response = await fetch('?/save', {
				method: 'POST',
				body,
				cache: 'no-store',
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			if (result.type === 'success') {
				await refreshAll();
				modalOpen = false;
			}
			await applyAction(result);
		} catch {
			message.fail('网络异常，请稍后重试');
		} finally {
			submitting = false;
		}
	}
</script>

<div class="adm-page-head">
	<div>
		<h1>名句管理</h1>
		<p>维护 quote 表，通过 content 的 [start_id, end_id] 区间引用名句文本</p>
	</div>
	<Button type="primary" onclick={openCreate}>新增名句</Button>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>名句列表</span>
		<small>共 {data.total.toLocaleString('zh-CN')} 条</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<Input
				name="keyword"
				value={data.keyword}
				placeholder="搜索短评 / 出处说明"
				inputmode="search"
				class="adm-search-input"
			/>
			<Select
				name="status"
				options={statusOptions}
				value={data.status}
				ariaLabel="按状态筛选"
				class="quote-status-select"
			/>
			<Button type="primary" htmlType="submit" ariaLabel="筛选" title="筛选">
				{#snippet icon()}<Search size={15} strokeWidth={1.8} />{/snippet}
			</Button>
			{#if data.keyword || data.status}
				<Button href="/adm/quote">清除</Button>
			{/if}
		</div>
	</form>
	{#if data.items.length > 0}
		<div class="adm-table-wrap">
			<table class="adm-table">
				<thead>
					<tr>
						<th>ID</th><th>名句</th><th>出处</th><th>区间</th><th>权重</th><th>状态</th><th>
							短评
						</th><th>创建时间</th><th>操作</th>
					</tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td class="nowrap">#{item.id}</td>
							<td class="cell-limit">{item.text}</td>
							<td class="nowrap">#{item.postId} · {item.postTitle}</td>
							<td class="nowrap">{item.startId}–{item.endId}</td>
							<td class="nowrap">{item.weight}</td>
							<td>
								<span class={['adm-badge', item.status === 1 && 'adm-badge-ok']}>
									{item.status === 1 ? '上架' : '下架'}
								</span>
							</td>
							<td class="cell-limit">{item.remark || '—'}</td>
							<td class="nowrap">{formatDate(item.createdAt)}</td>
							<td>
								<div class="cell-actions">
									<Button size="small" onclick={() => openEdit(item)}>编辑</Button>
									<form method="POST" action="?/delete" {@attach enhance()}>
										<input type="hidden" name="id" value={item.id} />
										<Popconfirm
											title="确认删除该名句？"
											description="删除后不可恢复。"
											okText="删除"
											danger
										>
											<Button htmlType="submit" type="text" size="small" danger>删除</Button>
										</Popconfirm>
									</form>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<div class="adm-empty">
			<Empty description={data.keyword || data.status ? '未找到匹配的名句' : '暂无名句'}>
				{#if !data.keyword && !data.status}
					<Button type="primary" size="small" onclick={openCreate}>新增名句</Button>
				{/if}
			</Empty>
		</div>
	{/if}
	<Pagination
		current={data.page}
		totalPages={data.totalPages}
		total={data.total}
		pageSize={data.size}
		href={pagerHref}
		showTotal={(total: number) =>
			`共 ${total.toLocaleString('zh-CN')} 条 · 每页 ${data.size} 条 · 第 ${data.page} / ${data.totalPages} 页`}
		hideOnSinglePage={data.total <= 0}
		class="adm-pager"
	/>
</div>

<Modal
	bind:open={modalOpen}
	class="adm-modal quote-modal"
	size="lg"
	title={editing ? `编辑名句 #${editing.id}` : '新增名句'}
	description={editing ? '修改名句的引用区间与展示信息' : '选择诗词并勾选名句的起止诗句'}
	onclose={handleModalClose}
>
	<Form
		bind:model
		labelPosition="top"
		scrollToError
		method="POST"
		action="?/save"
		class="adm-form"
		onsubmit={handleSubmit}
	>
		{#if editing}<input type="hidden" name="id" value={editing.id} />{/if}
		<div class="quote-form-layout">
			<section class="quote-left">
				<Field name="postTitle" label="诗词" required hint="输入标题或诗人名称搜索并选择一首诗词">
					<AutoComplete
						bind:value={model.postTitle}
						fetchOptions={fetchPostOptions}
						onSelect={handleSelectPost}
						onSearch={handleTitleSearch}
						placeholder="输入诗词标题或诗人名称搜索…"
						ariaLabel="搜索诗词标题或诗人名称"
					/>
				</Field>
				{#if model.postId !== null}
					<div class="quote-content-head">
						<span>诗句范围</span>
						{#if selectedLines.length > 0}
							<small>
								已选 {selectedLines.length} 句 · start_id={model.startId} · end_id={model.endId}
							</small>
						{:else}
							<small>第一条选中为 start_id，最后一条选中为 end_id</small>
						{/if}
					</div>
					{#if linesLoading}
						<div class="quote-lines-state">正在加载诗句…</div>
					{:else if linesFailed}
						<div class="quote-lines-state is-error">诗句加载失败，请重新选择诗词</div>
					{:else if lines.length === 0}
						<div class="quote-lines-state">该诗词暂无诗句</div>
					{:else}
						<div class="quote-lines" role="group" aria-label="选择名句起止诗句">
							{#each lines as line (line.id)}
								<label class={['quote-line', selectedLineIds.includes(line.id) && 'is-selected']}>
									<input
										type="checkbox"
										checked={selectedLineIds.includes(line.id)}
										onchange={() => toggleLine(line.id)}
									/>
									<span class="quote-line-id">#{line.id}</span>
									<span class="quote-line-text">{line.content}</span>
								</label>
							{/each}
						</div>
					{/if}
				{:else}
					<div class="quote-lines-state quote-lines-placeholder">
						选择诗词后，在此勾选名句的第一句与最后一句
					</div>
				{/if}
			</section>
			<section class="quote-right">
				<Field name="weight" label="排序权重" hint="数值越大越靠前">
					<InputNumber
						name="weight"
						value={model.weight}
						ariaLabel="排序权重"
						onchange={(value: number | null) => (model.weight = value)}
					/>
				</Field>
				<Field name="status" label="状态" hint={`${switchOnLabel}即上架，${switchOffLabel}即下架`}>
					<Switch
						name="status"
						checked={model.status === 1}
						checkedChildren={switchOnLabel}
						unCheckedChildren={switchOffLabel}
						ariaLabel="状态"
						onchange={(checked) => (model.status = checked ? 1 : 0)}
					/>
				</Field>
				<Field name="remark" label="短评 / 出处说明">
					<Textarea
						name="remark"
						bind:value={model.remark}
						rows={6}
						placeholder="选填：名句的编者短评或出处说明"
					/>
				</Field>
			</section>
		</div>
		<div class="adm-form-actions">
			<Button type="primary" htmlType="submit" loading={submitting}>
				{editing ? '更新' : '新增'}
			</Button>
			<Button htmlType="button" onclick={() => (modalOpen = false)} disabled={submitting}>
				取消
			</Button>
		</div>
	</Form>
</Modal>

<style>
	.adm-search :global(.quote-status-select) {
		width: 150px;
	}

	:global(.quote-modal .ui-modal) {
		width: min(100%, 880px);
	}

	.quote-form-layout {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(220px, 0.8fr);
		gap: 20px;
		align-items: start;
	}

	.quote-left,
	.quote-right {
		min-width: 0;
	}

	.quote-left :global(.ui-form-item) {
		margin-bottom: 12px;
	}

	.quote-right {
		display: flex;
		flex-direction: column;
	}

	.quote-right :global(.ui-form-item) {
		margin-bottom: 14px;
	}

	.quote-right :global(.ui-form-item:last-child) {
		margin-bottom: 0;
	}

	.quote-content-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 10px;
		margin: 2px 0 8px;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-soft);
	}

	.quote-content-head small {
		font-size: 11px;
		color: var(--ink-faint);
		text-align: right;
	}

	.quote-lines {
		display: flex;
		flex-direction: column;
		gap: 4px;
		max-height: 360px;
		padding: 8px;
		overflow-y: auto;
		border-radius: var(--radius);
		background: var(--paper-raised);
	}

	.quote-line {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		padding: 7px 8px;
		border-radius: 6px;
		color: var(--ink);
		font-family: var(--font-sans);
		font-size: 13px;
		line-height: 1.6;
		cursor: pointer;
		transition: background 0.16s;
	}

	.quote-line:hover {
		background: var(--cinnabar-wash);
	}

	.quote-line.is-selected {
		background: var(--cinnabar-wash);
	}

	.quote-line input[type='checkbox'] {
		flex: none;
		width: 15px;
		height: 15px;
		margin: 4px 0 0;
		accent-color: var(--cinnabar);
		cursor: pointer;
	}

	.quote-line-id {
		flex: none;
		min-width: 34px;
		padding-top: 1px;
		color: var(--ink-faint);
		font-size: 11px;
	}

	.quote-line-text {
		min-width: 0;
		word-break: break-word;
	}

	.quote-lines-state {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 96px;
		padding: 16px;
		border: 1px dashed var(--line);
		border-radius: var(--radius);
		background: var(--paper-raised);
		color: var(--ink-faint);
		font-family: var(--font-sans);
		font-size: 12px;
		text-align: center;
	}

	.quote-lines-state.is-error {
		color: var(--cinnabar);
	}

	@media (max-width: 680px) {
		.quote-form-layout {
			grid-template-columns: 1fr;
		}

		.quote-lines {
			max-height: 240px;
		}
	}
</style>
