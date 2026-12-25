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

	interface ContentModel extends FormModel {
		postId: number | null;
		content: string;
	}

	function toNumber(value: number | string | null | undefined): number | null {
		if (value === null || value === undefined || value === '') return null;
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}

	function buildModel(item: PageData['items'][number] | null): ContentModel {
		return {
			postId: toNumber(item?.postId ?? data.postId),
			content: item?.content ?? ''
		};
	}

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let model = $state<ContentModel>(buildModel(untrack(() => editing)));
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
		<h1>内容管理</h1>
		<p>维护 content 表（诗句行）；当前全库共 {data.contentTotal.toLocaleString('zh-CN')} 行</p>
	</div>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑诗句 #${editing.id}` : '新增诗句'}</span>
		{#if editing}<a href="/adm/content" class="adm-hint">取消编辑</a>{/if}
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
			<Field name="postId" label="诗词 ID" required>
				<InputNumber
					name="postId"
					value={model.postId}
					ariaLabel="诗词 ID"
					onchange={(value: number | null) => (model.postId = value)}
				/>
			</Field>
			<Field name="content" label="诗句内容" required class="adm-field-full">
				<Input name="content" bind:value={model.content} placeholder="如：床前明月光，" />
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
		<span>诗句列表</span>
		<small>按 id 排序（决定诗句顺序）</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<input
				class="field"
				type="search"
				name="keyword"
				value={data.keyword}
				placeholder="搜索诗句"
			/>
			<input
				class="field"
				type="number"
				name="postId"
				value={data.postId || ''}
				placeholder="按诗词 ID 筛选"
			/>
			<button type="submit" class="adm-btn">筛选</button>
			{#if data.keyword || data.postId}
				<a href="/adm/content" class="adm-btn">清除</a>
			{/if}
		</div>
	</form>
	<div class="adm-table-wrap">
		<table class="adm-table">
			<thead>
				<tr><th>ID</th><th>诗词</th><th>诗句</th><th>操作</th></tr>
			</thead>
			<tbody>
				{#each data.items as item (item.id)}
					<tr>
						<td class="nowrap">#{item.id}</td>
						<td class="nowrap">#{item.postId} · {item.postTitle}</td>
						<td>{item.content}</td>
						<td>
							<div class="cell-actions">
								<a href="/adm/content?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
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
