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
</script>

<div class="adm-page-head">
	<div>
		<h1>诗人管理</h1>
		<p>维护 author 表，含朝代、字号、生卒、简介与访问量</p>
	</div>
</div>

{#if form?.message}
	<p class={['adm-flash', !form.message.includes('已') && 'error']}>{form.message}</p>
{/if}

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑诗人 #${editing.id}` : '新增诗人'}</span>
		{#if editing}<a href="/adm/author" class="adm-hint">取消编辑</a>{/if}
	</div>
	<AdminForm
		action="?/save"
		hidden={editing ? [{ name: 'id', value: editing.id }] : []}
		fields={[
			{ name: 'fullname', label: '姓名', value: editing?.fullname ?? '', required: true },
			{
				name: 'dynastyId',
				label: '朝代',
				type: 'select',
				value: editing?.dynastyId ?? 1,
				options: dynastyOptions
			},
			{ name: 'courtesy', label: '字', value: editing?.courtesy ?? '' },
			{ name: 'pseudonym', label: '号', value: editing?.pseudonym ?? '' },
			{ name: 'birth', label: '生辰', value: editing?.birth ?? '' },
			{ name: 'death', label: '卒年', value: editing?.death ?? '' },
			{ name: 'visited', label: '访问量', type: 'number', value: editing?.visited ?? 0 },
			{
				name: 'profiles',
				label: '诗人小传',
				type: 'textarea',
				value: editing?.profiles ?? '',
				full: true
			}
		]}
		submitLabel={editing ? '更新' : '新增'}
	/>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>诗人列表</span>
		<small>共 {data.total.toLocaleString('zh-CN')} 位</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<input
				class="field"
				type="search"
				name="keyword"
				value={data.keyword}
				placeholder="搜索姓名"
			/>
			<select class="field" name="dynasty">
				<option value="0">全部朝代</option>
				{#each data.dynasties as d (d.id)}
					<option value={d.id} selected={data.dynastyId === d.id}>{d.name}</option>
				{/each}
			</select>
			<button type="submit" class="adm-btn">筛选</button>
		</div>
	</form>
	<div class="adm-table-wrap">
		<table class="adm-table">
			<thead>
				<tr>
					<th>ID</th><th>姓名</th><th>朝代</th><th>字 / 号</th><th>诗词</th><th>访问</th><th>
						操作
					</th>
				</tr>
			</thead>
			<tbody>
				{#each data.items as item (item.id)}
					<tr>
						<td class="nowrap">#{item.id}</td>
						<td>{item.fullname}</td>
						<td class="nowrap">{item.dynastyName}</td>
						<td class="cell-limit">
							{[item.courtesy, item.pseudonym].filter(Boolean).join(' / ') || '—'}
						</td>
						<td class="nowrap">{item.postCount}</td>
						<td class="nowrap">{item.visited}</td>
						<td>
							<div class="cell-actions">
								<a href="/adm/author?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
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
