<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import AdminForm from '#lib/components/AdminForm.svelte';
	import AdminPager from '#lib/components/AdminPager.svelte';
	import { formatDate } from '#lib/format.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<div class="adm-page-head">
	<div>
		<h1>我的纠错</h1>
		<p>提交诗词内容或诗人简介的勘误，并跟踪处理进度</p>
	</div>
</div>

{#if form?.message}
	<p
		class={['adm-flash', !form.message.includes('已') && !form.message.includes('提交') && 'error']}
	>
		{form.message}
	</p>
{/if}

<div class="adm-card">
	<div class="adm-card-title"><span>提交新纠错</span></div>
	<AdminForm
		action="?/create"
		fields={[
			{ name: 'postId', label: '诗词 ID', type: 'number', required: true, placeholder: '如：603' },
			{
				name: 'type',
				label: '纠错类型',
				type: 'select',
				value: 2,
				options: [
					{ value: '1', label: '诗人简介' },
					{ value: '2', label: '诗词内容' }
				]
			},
			{
				name: 'content',
				label: '问题描述',
				type: 'textarea',
				required: true,
				full: true,
				placeholder: '请写明具体错字、缺句或修正建议'
			}
		]}
		submitLabel="提交纠错"
	/>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>提交记录</span>
		<small>共 {data.total} 条</small>
	</div>
	{#if data.items.length}
		<div class="adm-table-wrap">
			<table class="adm-table">
				<thead>
					<tr>
						<th>ID</th><th>诗词</th><th>类型</th><th>内容</th><th>状态</th><th>提交时间</th><th>
							操作
						</th>
					</tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td class="nowrap">#{item.id}</td>
							<td class="nowrap">#{item.postId} · {item.postTitle}</td>
							<td class="nowrap">{item.type === 1 ? '诗人简介' : '诗词内容'}</td>
							<td class="cell-limit">{item.content}</td>
							<td>
								<span
									class={[
										'adm-badge',
										item.processed && 'adm-badge-ok',
										!item.processed && 'adm-badge-warn'
									]}
								>
									{item.processed ? '已处理' : '待处理'}
								</span>
							</td>
							<td class="nowrap">{formatDate(item.createdAt)}</td>
							<td>
								{#if !item.processed}
									<form method="POST" action="?/delete" {@attach enhanceAttach}>
										<input type="hidden" name="id" value={item.id} />
										<button type="submit" class="adm-btn adm-btn-danger">撤回</button>
									</form>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<AdminPager page={data.page} totalPages={data.totalPages} total={data.total} size={data.size} />
	{:else}
		<p class="adm-hint">还没有提交过纠错。</p>
	{/if}
</div>
