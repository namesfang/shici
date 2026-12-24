<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import { page } from '$app/state';
	import AdminForm from '#lib/components/AdminForm.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const editing = $derived(
		data.items.find((item) => String(item.id) === page.url.searchParams.get('edit')) ?? null
	);
	const parentOptions = $derived([
		{ value: '', label: '（顶级）' },
		...data.items
			.filter((item) => item.id !== editing?.id)
			.map((item) => ({ value: String(item.id), label: `${item.label} (${item.key})` }))
	]);
</script>

<div class="adm-page-head">
	<div>
		<h1>字典管理</h1>
		<p>维护 dict 表，供前台搜索范围、纠错类型等业务枚举使用</p>
	</div>
</div>

{#if form?.message}
	<p class={['adm-flash', !form.message.includes('已') && 'error']}>{form.message}</p>
{/if}

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑字典项 #${editing.id}` : '新增字典项'}</span>
		{#if editing}<a href="/adm/dict" class="adm-hint">取消编辑</a>{/if}
	</div>
	<AdminForm
		action="?/save"
		hidden={editing ? [{ name: 'id', value: editing.id }] : []}
		fields={[
			{
				name: 'key',
				label: '分组 key',
				value: editing?.key ?? '',
				required: true,
				placeholder: '如 correction_type'
			},
			{ name: 'label', label: '显示名称', value: editing?.label ?? '', required: true },
			{ name: 'value', label: '值 value', value: editing?.value ?? '' },
			{ name: 'value2', label: '备用值 value2', value: editing?.value2 ?? '' },
			{ name: 'orderNumber', label: '排序号', type: 'number', value: editing?.orderNumber ?? 99 },
			{
				name: 'parentId',
				label: '父级',
				type: 'select',
				value: editing?.parentId ?? '',
				options: parentOptions
			},
			{
				name: 'disabled',
				label: '禁用',
				type: 'checkbox',
				value: editing?.disabled ?? false,
				hint: '禁用后不下发到前台'
			},
			{
				name: 'isClassified',
				label: '涉密',
				type: 'checkbox',
				value: editing?.isClassified ?? false,
				hint: '涉密项不下发到前台'
			}
		]}
		submitLabel={editing ? '更新' : '新增'}
	/>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>字典列表</span>
		<small>共 {data.items.length} 项</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<input
				class="field"
				type="search"
				name="keyword"
				value={data.keyword}
				placeholder="搜索 key"
			/>
			<button type="submit" class="adm-btn">搜索</button>
		</div>
	</form>
	<div class="adm-table-wrap">
		<table class="adm-table">
			<thead>
				<tr>
					<th>ID</th><th>key</th><th>名称</th><th>值</th><th>备用值</th><th>父级</th><th>
						排序
					</th><th> 状态 </th><th>操作</th>
				</tr>
			</thead>
			<tbody>
				{#each data.items as item (item.id)}
					<tr>
						<td class="nowrap">#{item.id}</td>
						<td class="nowrap">{item.key}</td>
						<td>{item.label}</td>
						<td class="nowrap">{item.value || '—'}</td>
						<td class="nowrap">{item.value2 || '—'}</td>
						<td class="nowrap">{item.parentLabel}</td>
						<td class="nowrap">{item.orderNumber}</td>
						<td class="nowrap">
							<span class={['adm-badge', !item.disabled && 'adm-badge-ok']}>
								{item.disabled ? '禁用' : '启用'}
							</span>
							{#if item.isClassified}<span class="adm-badge adm-badge-warn">涉密</span>{/if}
						</td>
						<td>
							<div class="cell-actions">
								<a href="/adm/dict?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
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
