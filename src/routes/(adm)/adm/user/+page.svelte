<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import { page } from '$app/state';
	import AdminForm from '#lib/components/AdminForm.svelte';
	import AdminPager from '#lib/components/AdminPager.svelte';
	import { formatDate } from '#lib/format.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const editing = $derived(
		data.items.find((item) => String(item.id) === page.url.searchParams.get('edit')) ?? null
	);
	const groupOptions = $derived([
		{ value: '', label: '（未分组）' },
		...data.groups.map((g) => ({ value: String(g.id), label: g.name }))
	]);
</script>

<div class="adm-page-head">
	<div>
		<h1>用户管理</h1>
		<p>维护 user 表、冻结状态与所属分组；新增留空或重置密码时直接使用系统默认密码哈希</p>
	</div>
</div>

{#if form?.message}
	<p
		class={[
			'adm-flash',
			!form.message.includes('已') && !form.message.includes('密码已重置') && 'error'
		]}
	>
		{form.message}
	</p>
{/if}

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑用户 #${editing.id}` : '新增用户'}</span>
		{#if editing}<a href="/adm/user" class="adm-hint">取消编辑</a>{/if}
	</div>
	<AdminForm
		action="?/save"
		hidden={editing ? [{ name: 'id', value: editing.id }] : []}
		fields={[
			{ name: 'name', label: '账号', value: editing?.name ?? '', required: true },
			{
				name: 'email',
				label: '邮箱',
				value: editing?.email ?? '',
				placeholder: '用于密码找回',
				hint: '选填；填写后可用于找回密码与接收注册通知'
			},
			{
				name: 'password',
				label: editing ? '重设密码（留空不改）' : '密码（留空使用默认密码）',
				type: 'text'
			},
			{
				name: 'groupId',
				label: '所属分组',
				type: 'select',
				value: editing?.groupId ?? '',
				options: groupOptions
			},
			{ name: 'disabled', label: '冻结账号', type: 'checkbox', value: editing?.disabled ?? false }
		]}
		submitLabel={editing ? '更新' : '新增'}
	/>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>用户列表</span>
		<small>共 {data.total} 人</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<input
				class="field"
				type="search"
				name="keyword"
				value={data.keyword}
				placeholder="搜索账号"
			/>
			<button type="submit" class="adm-btn">筛选</button>
		</div>
	</form>
	<div class="adm-table-wrap">
		<table class="adm-table">
			<thead>
				<tr>
					<th>ID</th><th>账号</th><th>邮箱</th><th>分组</th><th>状态</th><th>收藏</th><th>
						纠错
					</th><th> 注册时间 </th><th> 操作 </th>
				</tr>
			</thead>
			<tbody>
				{#each data.items as item (item.id)}
					<tr>
						<td class="nowrap">#{item.id}</td>
						<td>{item.name}</td>
						<td>{item.email || '—'}</td>
						<td class="nowrap">{item.groupName}</td>
						<td>
							<span
								class={[
									'adm-badge',
									!item.disabled && 'adm-badge-ok',
									item.disabled && 'adm-badge-warn'
								]}
							>
								{item.disabled ? '已冻结' : '正常'}
							</span>
						</td>
						<td class="nowrap">{item.favoriteCount}</td>
						<td class="nowrap">{item.correctionCount}</td>
						<td class="nowrap">{formatDate(item.createdAt)}</td>
						<td>
							<div class="cell-actions">
								<a href="/adm/user?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
								<form method="POST" action="?/resetPassword" {@attach enhanceAttach}>
									<input type="hidden" name="id" value={item.id} />
									<button type="submit" class="adm-btn adm-btn-sm">重置密码</button>
								</form>
								{#if item.id !== data.currentUserId}
									<form method="POST" action="?/delete" {@attach enhanceAttach}>
										<input type="hidden" name="id" value={item.id} />
										<button type="submit" class="adm-btn adm-btn-danger">删除</button>
									</form>
								{/if}
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<AdminPager page={data.page} totalPages={data.totalPages} total={data.total} size={data.size} />
</div>
