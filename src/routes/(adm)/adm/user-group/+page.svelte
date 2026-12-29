<script lang="ts">
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { enhance } from '$app/forms';
	import {
		Button,
		Popconfirm,
		Empty,
		Field,
		Form,
		Input,
		Modal,
		inject,
		useFormMessage,
		type FormModel
	} from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);
	const message = inject();

	let modalOpen = $state(false);
	let submitting = $state(false);
	let editing = $state<PageData['items'][number] | null>(null);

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

	let model = $state<GroupModel>(buildModel(null));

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
		<h1>分组管理</h1>
		<p>维护 user_group；管理员组由系统配置 admin_group_id 指定，组内成员即为超级管理员，不可编辑或删除</p>
	</div>
	<Button type="primary" onclick={openCreate}>新增分组</Button>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>用户分组</span>
		<small>共 {data.items.length} 组</small>
	</div>
	{#if data.items.length > 0}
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
								{#if item.id === data.adminGroupId}
									<span>—</span>
								{:else}
									<div class="cell-actions">
										<Button size="small" onclick={() => openEdit(item)}>编辑</Button>
										<form method="POST" action="?/delete" {@attach enhance()}>
											<input type="hidden" name="id" value={item.id} />
											<Popconfirm
												title="确认删除该用户分组？"
												description="删除后不可恢复；分组下仍有用户时无法删除。"
												okText="删除"
												danger
											>
												<Button htmlType="submit" type="text" size="small" danger>删除</Button>
											</Popconfirm>
										</form>
									</div>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<div class="adm-empty">
			<Empty description="暂无分组" />
		</div>
	{/if}
</div>

<Modal
	bind:open={modalOpen}
	class="adm-modal"
	size="sm"
	title={editing ? `编辑分组 #${editing.id}` : '新增分组'}
	description={editing ? '修改分组信息' : '添加新的用户分组'}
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
			<Button htmlType="button" onclick={() => (modalOpen = false)} disabled={submitting}>
				取消
			</Button>
		</div>
	</Form>
</Modal>
