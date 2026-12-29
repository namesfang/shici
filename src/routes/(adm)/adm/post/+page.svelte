<script lang="ts">
	import { Search } from '@lucide/svelte';
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import { tick } from 'svelte';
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
		inject,
		useFormMessage,
		type AutoCompleteFetcher,
		type AutoCompleteOption,
		type FormModel,
		type SelectValue
	} from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);
	const message = inject();

	function pagerHref(target: number): string {
		const url = new URL(page.url.href);
		url.searchParams.set('page', String(target));
		return `${url.pathname}${url.search}`;
	}
	const dynastyOptions = $derived(
		data.dynasties.map((d) => ({ value: String(d.id), label: d.name }))
	);
	const formOptions = $derived(data.forms.map((f) => ({ value: String(f.id), label: f.name })));

	const dynastyFilterOptions = $derived([
		{ value: 0, label: '全部朝代' },
		...data.dynasties.map((d) => ({ value: d.id, label: d.name }))
	]);
	const formFilterOptions = $derived([
		{ value: 0, label: '全部诗体' },
		...data.forms.map((f) => ({ value: f.id, label: f.name }))
	]);

	let searchForm: HTMLFormElement | undefined = $state();
	let dynastyFilter = $derived<SelectValue>(data.dynastyId);
	let formFilter = $derived<SelectValue>(data.formId);

	async function applyFilter() {
		await tick();
		searchForm?.requestSubmit();
	}

	interface PostModel extends FormModel {
		title: string;
		dynastyId: string;
		formId: string;
		authorId: number | null;
		authorName: string;
		visitCount: number | null;
	}

	function toNumber(value: number | string | null | undefined): number | null {
		if (value === null || value === undefined || value === '') return null;
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}

	function optionValue(
		raw: number | string | null | undefined,
		options: { value: string; label: string }[]
	): string {
		const value = raw === null || raw === undefined ? '' : String(raw);
		return options.some((option) => option.value === value) ? value : (options[0]?.value ?? '');
	}

	function buildModel(item: PageData['items'][number] | null): PostModel {
		return {
			title: item?.title ?? '',
			dynastyId: optionValue(item?.dynastyId ?? 6, dynastyOptions),
			formId: optionValue(item?.formId ?? 1, formOptions),
			authorId: toNumber(item?.authorId),
			authorName: item?.authorName ?? '',
			visitCount: toNumber(item?.visitCount ?? 0)
		};
	}

	const fetchAuthorOptions: AutoCompleteFetcher = async (keyword, { signal }) => {
		const response = await fetch(`/adm/post/authors?keyword=${encodeURIComponent(keyword)}`, {
			cache: 'no-store',
			signal
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const rows = (await response.json()) as { id: number; fullname: string; dynasty?: string }[];
		return rows.map((row) => ({
			value: row.id,
			label: row.fullname,
			description: row.dynasty ? `${row.dynasty} · #${row.id}` : `#${row.id}`
		}));
	};

	function handleAuthorSearch() {
		model.authorId = null;
	}

	function handleSelectAuthor(option: AutoCompleteOption) {
		const authorId = Number(option.value);
		if (!Number.isInteger(authorId) || authorId < 1) return;
		model.authorId = authorId;
		model.authorName = option.label;
	}

	let modalOpen = $state(false);
	let submitting = $state(false);
	let editing = $state<PageData['items'][number] | null>(null);
	let model = $state<PostModel>(buildModel(null));

	function openCreate() {
		editing = null;
		model = buildModel(null);
		modalOpen = true;
	}

	function openEdit(item: PageData['items'][number]) {
		editing = item;
		model = buildModel(item);
		modalOpen = true;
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
		<h1>诗词管理</h1>
		<p>维护 post 主表（诗句正文请前往「内容管理」）</p>
	</div>
	<Button type="primary" onclick={openCreate}>新增诗词</Button>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>诗词列表</span>
		<small>共 {data.total.toLocaleString('zh-CN')} 首</small>
	</div>
	<form method="GET" class="adm-toolbar" bind:this={searchForm}>
		<div class="adm-search">
			<Input
				name="keyword"
				value={data.keyword}
				placeholder="搜索标题"
				inputmode="search"
				class="adm-search-input"
			/>
			<Select
				name="dynasty"
				options={dynastyFilterOptions}
				value={dynastyFilter}
				ariaLabel="按朝代筛选"
				class="post-filter-select"
				onchange={(value: SelectValue | null) => {
					dynastyFilter = value ?? 0;
					void applyFilter();
				}}
			/>
			<Select
				name="form"
				options={formFilterOptions}
				value={formFilter}
				ariaLabel="按诗体筛选"
				class="post-filter-select"
				onchange={(value: SelectValue | null) => {
					formFilter = value ?? 0;
					void applyFilter();
				}}
			/>
			<Button type="primary" htmlType="submit" ariaLabel="筛选" title="筛选">
				{#snippet icon()}<Search size={15} strokeWidth={1.8} />{/snippet}
			</Button>
		</div>
	</form>
	{#if data.items.length > 0}
		<div class="adm-table-wrap">
			<table class="adm-table">
				<thead>
					<tr>
						<th>ID</th><th>标题</th><th>朝代</th><th>诗人</th><th>诗体</th><th>诗句</th><th>
							访问
						</th><th>操作</th>
					</tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td class="nowrap">#{item.id}</td>
							<td class="cell-limit">{item.title}</td>
							<td class="nowrap">{item.dynastyName}</td>
							<td class="nowrap">{item.authorName}</td>
							<td class="nowrap">{item.formName}</td>
							<td class="nowrap">
								<a href="/adm/content?postId={item.id}" class="adm-hint">{item.contentCount} 行</a>
							</td>
							<td class="nowrap">{item.visitCount}</td>
							<td>
								<div class="cell-actions">
									<Button size="small" onclick={() => openEdit(item)}>编辑</Button>
									<form method="POST" action="?/delete" {@attach enhance()}>
										<input type="hidden" name="id" value={item.id} />
										<Popconfirm
											title="确认删除该诗词？"
											description="删除后不可恢复；存在诗句时需先删除诗句。"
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
			<Empty
				description={data.keyword || data.dynastyId || data.formId
					? '未找到匹配的诗词'
					: '暂无诗词'}
			/>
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
	class="adm-modal"
	size="md"
	title={editing ? `编辑诗词 #${editing.id}` : '新增诗词'}
	description={editing ? '修改诗词的基础信息' : '录入一首新的诗词'}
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
		<div class="adm-form-grid">
			<Field name="title" label="标题" required class="adm-field-full">
				<Input name="title" bind:value={model.title} />
			</Field>
			<Field name="dynastyId" label="朝代" required>
				<Select
					name="dynastyId"
					options={dynastyOptions}
					value={model.dynastyId}
					placeholder="请选择朝代"
					onchange={(value: string | number | null) =>
						(model.dynastyId = value === null ? '' : String(value))}
				/>
			</Field>
			<Field name="formId" label="诗体" required>
				<Select
					name="formId"
					options={formOptions}
					value={model.formId}
					placeholder="请选择诗体"
					onchange={(value: string | number | null) =>
						(model.formId = value === null ? '' : String(value))}
				/>
			</Field>
			<Field name="authorName" label="诗人" required hint="输入诗人姓名或 ID 搜索并选择">
				<AutoComplete
					bind:value={model.authorName}
					fetchOptions={fetchAuthorOptions}
					onSelect={handleSelectAuthor}
					onSearch={handleAuthorSearch}
					placeholder="输入诗人姓名或 ID 搜索…"
					ariaLabel="搜索诗人"
				/>
			</Field>
			<Field name="visitCount" label="访问量">
				<InputNumber
					name="visitCount"
					value={model.visitCount}
					ariaLabel="访问量"
					onchange={(value: number | null) => (model.visitCount = value)}
				/>
			</Field>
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
	.adm-search :global(.post-filter-select) {
		width: 150px;
	}
</style>
