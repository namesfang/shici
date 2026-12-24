<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import { page } from '$app/state';
	import AdminForm from '#lib/components/AdminForm.svelte';
	import AdminPager from '#lib/components/AdminPager.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const editing = $derived(
		data.items.find((item) => String(item.id) === page.url.searchParams.get('edit')) ?? null
	);
</script>

<div class="adm-page-head">
	<div>
		<h1>内容管理</h1>
		<p>维护 content 表（诗句行）；当前全库共 {data.contentTotal.toLocaleString('zh-CN')} 行</p>
	</div>
</div>

{#if form?.message}
	<p class={['adm-flash', !form.message.includes('已') && 'error']}>{form.message}</p>
{/if}

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑诗句 #${editing.id}` : '新增诗句'}</span>
		{#if editing}<a href="/adm/content" class="adm-hint">取消编辑</a>{/if}
	</div>
	<AdminForm
		action="?/save"
		hidden={editing ? [{ name: 'id', value: editing.id }] : []}
		fields={[
			{
				name: 'postId',
				label: '诗词 ID',
				type: 'number',
				value: (editing?.postId ?? data.postId) || '',
				required: true
			},
			{
				name: 'content',
				label: '诗句内容',
				value: editing?.content ?? '',
				required: true,
				full: true,
				placeholder: '如：床前明月光，'
			}
		]}
		submitLabel={editing ? '更新' : '新增'}
	/>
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
	<AdminPager page={data.page} totalPages={data.totalPages} total={data.total} size={data.size} />
</div>
