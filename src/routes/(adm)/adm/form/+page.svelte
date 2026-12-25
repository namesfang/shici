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
		inject,
		useFormMessage,
		type FormInstance,
		type FormModel
	} from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);
	const message = inject();
	const editing = $derived(
		data.items.find((item) => String(item.id) === page.url.searchParams.get('edit')) ?? null
	);

	interface FormTypeModel extends FormModel {
		name: string;
	}

	function buildModel(item: PageData['items'][number] | null): FormTypeModel {
		return { name: item?.name ?? '' };
	}

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let model = $state<FormTypeModel>(buildModel(untrack(() => editing)));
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
		<h1>诗体管理</h1>
		<p>维护 form 表（五绝、七律、词等），关联诗词的 form_id</p>
	</div>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑诗体 #${editing.id}` : '新增诗体'}</span>
		{#if editing}<a href="/adm/form" class="adm-hint">取消编辑</a>{/if}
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
			<Field name="name" label="诗体名称" required>
				<Input name="name" bind:value={model.name} placeholder="如：五言绝句" />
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
		<span>诗体列表</span>
		<small>共 {data.items.length} 项</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<input
				class="field"
				type="search"
				name="keyword"
				value={data.keyword}
				placeholder="搜索诗体"
			/>
			<button type="submit" class="adm-btn">搜索</button>
		</div>
	</form>
	<div class="adm-table-wrap">
		<table class="adm-table">
			<thead>
				<tr><th>ID</th><th>名称</th><th>诗词数</th><th>操作</th></tr>
			</thead>
			<tbody>
				{#each data.items as item (item.id)}
					<tr>
						<td class="nowrap">#{item.id}</td>
						<td>{item.name}</td>
						<td class="nowrap">{item.postCount.toLocaleString('zh-CN')}</td>
						<td>
							<div class="cell-actions">
								<a href="/adm/form?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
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
</div>
