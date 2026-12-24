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
		<h1>我的收藏</h1>
		<p>管理个人收藏夹，共 {data.total} 首诗词</p>
	</div>
</div>

{#if form?.message}
	<p class={['adm-flash', !form.message.includes('已') && 'error']}>{form.message}</p>
{/if}

<div class="adm-card">
	<div class="adm-card-title"><span>按诗词 ID 添加收藏</span></div>
	<AdminForm
		action="?/add"
		fields={[
			{ name: 'postId', label: '诗词 ID', type: 'number', required: true, placeholder: '如：23605' }
		]}
		submitLabel="加入收藏"
	/>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>收藏列表</span>
		<small>共 {data.total} 条</small>
	</div>
	{#if data.items.length}
		<div class="adm-table-wrap">
			<table class="adm-table">
				<thead>
					<tr><th>ID</th><th>诗词</th><th>作者</th><th>收藏时间</th><th>操作</th></tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td class="nowrap">#{item.postId}</td>
							<td>
								{#if item.dynastyId}
									<a href="/{item.dynastyId}/{item.postId}" class="adm-hint">{item.title}</a>
								{:else}
									{item.title}
								{/if}
							</td>
							<td class="nowrap">{item.authorName || '—'}</td>
							<td class="nowrap">{formatDate(item.createdAt)}</td>
							<td>
								<form method="POST" action="?/remove" {@attach enhanceAttach}>
									<input type="hidden" name="id" value={item.id} />
									<button type="submit" class="adm-btn adm-btn-danger">取消收藏</button>
								</form>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<AdminPager page={data.page} totalPages={data.totalPages} total={data.total} size={data.size} />
	{:else}
		<p class="adm-hint">暂无收藏，可在前台诗词详情页或上方按 ID 添加。</p>
	{/if}
</div>
