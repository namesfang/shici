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
		<h1>诗体管理</h1>
		<p>维护 form 表（五绝、七律、词等），关联诗词的 form_id</p>
	</div>
</div>

{#if form?.message}
	<p class={['adm-flash', !form.message.includes('已') && 'error']}>{form.message}</p>
{/if}

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑诗体 #${editing.id}` : '新增诗体'}</span>
		{#if editing}<a href="/adm/form" class="adm-hint">取消编辑</a>{/if}
	</div>
	<AdminForm
		action="?/save"
		hidden={editing ? [{ name: 'id', value: editing.id }] : []}
		fields={[
			{
				name: 'name',
				label: '诗体名称',
				value: editing?.name ?? '',
				required: true,
				placeholder: '如：五言绝句'
			},
			{ name: 'visited', label: '访问量基数', type: 'number', value: editing?.visited ?? 0 }
		]}
		submitLabel={editing ? '更新' : '新增'}
	/>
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
				<tr><th>ID</th><th>名称</th><th>诗词数</th><th>访问量</th><th>操作</th></tr>
			</thead>
			<tbody>
				{#each data.items as item (item.id)}
					<tr>
						<td class="nowrap">#{item.id}</td>
						<td>{item.name}</td>
						<td class="nowrap">{item.postCount.toLocaleString('zh-CN')}</td>
						<td class="nowrap">{item.visited}</td>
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
