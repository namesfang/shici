<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import { page } from '$app/state';
	import AdminForm from '#lib/components/AdminForm.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const editing = $derived(
		data.items.find((item) => String(item.id) === page.url.searchParams.get('edit')) ?? null
	);
</script>

<div class="adm-page-head">
	<div>
		<h1>分组管理</h1>
		<p>维护 user_group；管理员组由系统配置 admin_group_id 指定，组内成员即为超级管理员</p>
	</div>
</div>

{#if form?.message}
	<p class={['adm-flash', !form.message.includes('已') && 'error']}>{form.message}</p>
{/if}

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑分组 #${editing.id}` : '新增分组'}</span>
		{#if editing}<a href="/adm/user-group" class="adm-hint">取消编辑</a>{/if}
	</div>
	<AdminForm
		action="?/save"
		hidden={editing ? [{ name: 'id', value: editing.id }] : []}
		fields={[
			{ name: 'name', label: '分组名称', value: editing?.name ?? '', required: true },
			{ name: 'code', label: '分组标识', value: editing?.code ?? '', placeholder: '如 editor' },
			{ name: 'remark', label: '备注', value: editing?.remark ?? '', full: true }
		]}
		submitLabel={editing ? '更新' : '新增'}
	/>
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
