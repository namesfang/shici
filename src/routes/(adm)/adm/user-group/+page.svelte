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

	interface GroupModel extends FormModel {
		name: string;
		code: string;
		remark: string;
	}

	function buildModel(item: PageData['items'][number] | null): GroupModel {
		return {
			name: item?.name ?? '',
			code: item?.code ?? '',
			remark: item?.remark ?? ''
		};
	}

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let model = $state<GroupModel>(buildModel(untrack(() => editing)));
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
		<h1>分组管理</h1>
		<p>维护 user_group；管理员组由系统配置 admin_group_id 指定，组内成员即为超级管理员</p>
	</div>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑分组 #${editing.id}` : '新增分组'}</span>
		{#if editing}<a href="/adm/user-group" class="adm-hint">取消编辑</a>{/if}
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
			<Field name="name" label="分组名称" required>
				<Input name="name" bind:value={model.name} />
			</Field>
			<Field name="code" label="分组标识">
				<Input name="code" bind:value={model.code} placeholder="如 editor" />
			</Field>
			<Field name="remark" label="备注" class="adm-field-full">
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
		<span>用户分组</span>
		<small>共 {data.items.length} 组</small>
	</div>
	<div class="adm-table-wrap">
		<table class="adm-table">
			<thead>
				<tr><th>ID</th><th>名称</th><th>标识</th><th>成员</th><th>操作</th></tr>
			</thead>
			<tbody>
				{#each data.items as item (item.id)}
					<tr>
						<td class="nowrap">#{item.id}</td>
						<td>
							{item.name}
							{#if item.id === data.adminGroupId}<span class="adm-badge">管理员组</span>{/if}
						</td>
						<td class="nowrap">{item.code || '—'}</td>
						<td class="nowrap">{item.userCount}</td>
						<td>
							<div class="cell-actions">
								<a href="/adm/user-group?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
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
