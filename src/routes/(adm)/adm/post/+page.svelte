<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import {
		Button,
		Field,
		Form,
		Input,
		InputNumber,
		Pagination,
		Select,
		inject,
		useFormMessage,
		type FormInstance,
		type FormModel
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
	const editing = $derived(
		data.items.find((item) => String(item.id) === page.url.searchParams.get('edit')) ?? null
	);
	const dynastyOptions = $derived(
		data.dynasties.map((d) => ({ value: String(d.id), label: d.name }))
	);
	const formOptions = $derived(data.forms.map((f) => ({ value: String(f.id), label: f.name })));

	interface PostModel extends FormModel {
		title: string;
		dynastyId: string;
		formId: string;
		authorId: number | null;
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
			visitCount: toNumber(item?.visitCount ?? 0)
		};
	}

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let model = $state<PostModel>(buildModel(untrack(() => editing)));
	let lastEditingId = untrack(() => editing?.id ?? null);

	$effect(() => {
		const id = editing?.id ?? null;
		if (id === lastEditingId) return;
		lastEditingId = id;
		untrack(() => {
			model = buildModel(editing);
		});
	});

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
				await tick();
				model = buildModel(editing);
				formRef?.clearValidate();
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
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑诗词 #${editing.id}` : '新增诗词'}</span>
		{#if editing}<a href="/adm/post" class="adm-hint">取消编辑</a>{/if}
	</div>
	<Form
		bind:this={formRef}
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
			<Field name="authorId" label="诗人 ID" required hint="填写 author.id">
				<InputNumber
					name="authorId"
					value={model.authorId}
					ariaLabel="诗人 ID"
					onchange={(value: number | null) => (model.authorId = value)}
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
		</div>
	</Form>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>诗词列表</span>
		<small>共 {data.total.toLocaleString('zh-CN')} 首</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<input
				class="field"
				type="search"
				name="keyword"
				value={data.keyword}
				placeholder="搜索标题"
			/>
			<select class="field" name="dynasty">
				<option value="0">全部朝代</option>
				{#each data.dynasties as d (d.id)}
					<option value={d.id} selected={data.dynastyId === d.id}>{d.name}</option>
				{/each}
			</select>
			<select class="field" name="form">
				<option value="0">全部诗体</option>
				{#each data.forms as f (f.id)}
					<option value={f.id} selected={data.formId === f.id}>{f.name}</option>
				{/each}
			</select>
			<button type="submit" class="adm-btn">筛选</button>
		</div>
	</form>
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
								<a href="/adm/post?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
								<form method="POST" action="?/delete" {@attach enhanceAttach}>
									<input type="hidden" name="id" value={item.id} />
									<button type="submit" class="adm-btn adm-btn-danger">删除</button>
								</form>
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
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
