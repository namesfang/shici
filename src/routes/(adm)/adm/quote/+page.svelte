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
</script>

<div class="adm-page-head">
	<div>
		<h1>名句管理</h1>
		<p>维护 quote 表，通过 content 的 [start_id, end_id] 区间引用名句文本</p>
	</div>
</div>

{#if form?.message}
	<p class={['adm-flash', !form.message.includes('已') && 'error']}>{form.message}</p>
{/if}

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑名句 #${editing.id}` : '新增名句'}</span>
		{#if editing}<a href="/adm/quote" class="adm-hint">取消编辑</a>{/if}
	</div>
	<AdminForm
		action="?/save"
		hidden={editing ? [{ name: 'id', value: editing.id }] : []}
		fields={[
			{
				name: 'postId',
				label: '诗词 ID',
				type: 'number',
				value: editing?.postId ?? '',
				required: true
			},
			{
				name: 'startId',
				label: '起始句 ID',
				type: 'number',
				value: editing?.startId ?? '',
				required: true
			},
			{
				name: 'endId',
				label: '结束句 ID',
				type: 'number',
				value: editing?.endId ?? '',
				required: true
			},
			{ name: 'weight', label: '排序权重', type: 'number', value: editing?.weight ?? 0 },
			{
				name: 'status',
				label: '状态（1 上架 / 0 下架）',
				type: 'number',
				value: editing?.status ?? 1
			},
			{ name: 'remark', label: '短评 / 出处说明', value: editing?.remark ?? '', full: true }
		]}
		submitLabel={editing ? '更新' : '新增'}
	/>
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
	<AdminPager page={data.page} totalPages={data.totalPages} total={data.total} size={data.size} />
</div>
