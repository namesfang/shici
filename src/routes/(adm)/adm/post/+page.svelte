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
	const dynastyOptions = $derived(
		data.dynasties.map((d) => ({ value: String(d.id), label: d.name }))
	);
	const formOptions = $derived(data.forms.map((f) => ({ value: String(f.id), label: f.name })));
</script>

<div class="adm-page-head">
	<div>
		<h1>诗词管理</h1>
		<p>维护 post 主表（诗句正文请前往「内容管理」）</p>
	</div>
</div>

{#if form?.message}
	<p class={['adm-flash', !form.message.includes('已') && 'error']}>{form.message}</p>
{/if}

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑诗词 #${editing.id}` : '新增诗词'}</span>
		{#if editing}<a href="/adm/post" class="adm-hint">取消编辑</a>{/if}
	</div>
	<AdminForm
		action="?/save"
		hidden={editing ? [{ name: 'id', value: editing.id }] : []}
		fields={[
			{ name: 'title', label: '标题', value: editing?.title ?? '', required: true, full: true },
			{
				name: 'dynastyId',
				label: '朝代',
				type: 'select',
				value: editing?.dynastyId ?? 6,
				options: dynastyOptions,
				required: true
			},
			{
				name: 'formId',
				label: '诗体',
				type: 'select',
				value: editing?.formId ?? 1,
				options: formOptions,
				required: true
			},
			{
				name: 'authorId',
				label: '诗人 ID',
				type: 'number',
				value: editing?.authorId ?? '',
				required: true,
				hint: '填写 author.id'
			},
			{ name: 'visited', label: '访问量', type: 'number', value: editing?.visited ?? 0 },
			{ name: 'tags', label: '标签（逗号分隔）', value: editing?.tags ?? '', full: true }
		]}
		submitLabel={editing ? '更新' : '新增'}
	/>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>诗词列表</span>
		<small>共 {data.total.toLocaleString('zh-CN')} 首</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<input
				class="field"
				type="search"
				name="keyword"
				value={data.keyword}
				placeholder="搜索标题"
			/>
			<select class="field" name="dynasty">
				<option value="0">全部朝代</option>
				{#each data.dynasties as d (d.id)}
					<option value={d.id} selected={data.dynastyId === d.id}>{d.name}</option>
				{/each}
			</select>
			<select class="field" name="form">
				<option value="0">全部诗体</option>
				{#each data.forms as f (f.id)}
					<option value={f.id} selected={data.formId === f.id}>{f.name}</option>
				{/each}
			</select>
			<button type="submit" class="adm-btn">筛选</button>
		</div>
	</form>
	<div class="adm-table-wrap">
		<table class="adm-table">
			<thead>
				<tr>
					<th>ID</th><th>标题</th><th>朝代</th><th>诗人</th><th>诗体</th><th>诗句</th><th>
						访问
					</th><th>操作</th>
				</tr>
			</thead>
			<tbody>
				{#each data.items as item (item.id)}
					<tr>
						<td class="nowrap">#{item.id}</td>
						<td class="cell-limit">{item.title}</td>
						<td class="nowrap">{item.dynastyName}</td>
						<td class="nowrap">{item.authorName}</td>
						<td class="nowrap">{item.formName}</td>
						<td class="nowrap">
							<a href="/adm/content?postId={item.id}" class="adm-hint">{item.contentCount} 行</a>
						</td>
						<td class="nowrap">{item.visited}</td>
						<td>
							<div class="cell-actions">
								<a href="/adm/post?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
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
