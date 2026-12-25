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
	const editing = $derived(
		data.items.find((item) => String(item.id) === page.url.searchParams.get('edit')) ?? null
	);

	interface QuoteModel extends FormModel {
		postId: number | null;
		startId: number | null;
		endId: number | null;
		weight: number | null;
		status: number | null;
		remark: string;
	}

	function toNumber(value: number | string | null | undefined): number | null {
		if (value === null || value === undefined || value === '') return null;
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}

	function buildModel(item: PageData['items'][number] | null): QuoteModel {
		return {
			postId: toNumber(item?.postId),
			startId: toNumber(item?.startId),
			endId: toNumber(item?.endId),
			weight: toNumber(item?.weight ?? 0),
			status: toNumber(item?.status ?? 1),
			remark: item?.remark ?? ''
		};
	}

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let model = $state<QuoteModel>(buildModel(untrack(() => editing)));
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
		<h1>名句管理</h1>
		<p>维护 quote 表，通过 content 的 [start_id, end_id] 区间引用名句文本</p>
	</div>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑名句 #${editing.id}` : '新增名句'}</span>
		{#if editing}<a href="/adm/quote" class="adm-hint">取消编辑</a>{/if}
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
			<Field name="startId" label="起始句 ID" required>
				<InputNumber
					name="startId"
					value={model.startId}
					ariaLabel="起始句 ID"
					onchange={(value: number | null) => (model.startId = value)}
				/>
			</Field>
			<Field name="endId" label="结束句 ID" required>
				<InputNumber
					name="endId"
					value={model.endId}
					ariaLabel="结束句 ID"
					onchange={(value: number | null) => (model.endId = value)}
				/>
			</Field>
			<Field name="weight" label="排序权重">
				<InputNumber
					name="weight"
					value={model.weight}
					ariaLabel="排序权重"
					onchange={(value: number | null) => (model.weight = value)}
				/>
			</Field>
			<Field name="status" label="状态（1 上架 / 0 下架）">
				<InputNumber
					name="status"
					value={model.status}
					ariaLabel="状态（1 上架 / 0 下架）"
					onchange={(value: number | null) => (model.status = value)}
				/>
			</Field>
			<Field name="remark" label="短评 / 出处说明" class="adm-field-full">
				<Input name="remark" bind:value={model.remark} />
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
		<span>名句列表</span>
		<small>共 {data.total} 条</small>
	</div>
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
								<a href="/adm/quote?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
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
