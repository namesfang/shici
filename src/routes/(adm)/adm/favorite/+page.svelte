<script lang="ts">
	import { goto } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import Segmented from '#lib/components/ui/Segmented.svelte';
	import { Popconfirm, Empty, Pagination, useFormMessage } from '#lib/components/ui';
	import { formatDate } from '#lib/format.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);

	function pagerHref(target: number): string {
		const url = new URL(page.url.href);
		url.searchParams.set('page', String(target));
		return `${url.pathname}${url.search}`;
	}
	const typeLabel = (type: number) => (type === 1 ? '诗人' : type === 2 ? '诗词' : `类型 ${type}`);

	let activeKey = $derived(data.tab);

	function switchTab(key: string | number) {
		const next = String(key);
		if (next === data.tab) return;
		void goto(`?tab=${encodeURIComponent(next)}`, {
			replace: true,
			reset: false
		});
	}
</script>

{#snippet collectionPanel()}
	{#if data.items.length}
		<div class="adm-table-wrap">
			<table class="adm-table">
				<thead>
					<tr><th>ID</th><th>类型</th><th>对象</th><th>作者</th><th>收藏时间</th><th>操作</th></tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td class="nowrap">#{item.linkId}</td>
							<td class="nowrap">{typeLabel(item.type)}</td>
							<td>
								{#if item.type === 1}
									<a href="/author/{item.linkId}" class="adm-hint">{item.title}</a>
								{:else if item.dynastyId}
									<a href="/{item.dynastyId}/{item.linkId}" class="adm-hint">{item.title}</a>
								{:else}
									{item.title}
								{/if}
							</td>
							<td class="nowrap">{item.authorName || '—'}</td>
							<td class="nowrap">{formatDate(item.createdAt)}</td>
							<td>
								<form
									method="POST"
									action={`?/remove&tab=${encodeURIComponent(data.tab)}`}
									{@attach enhance()}
								>
									<input type="hidden" name="id" value={item.id} />
									<Popconfirm
										title="确认取消收藏？"
										description="取消后该条目将从收藏夹移除。"
										okText="移除"
										danger
									>
										<button type="submit" class="adm-btn adm-btn-danger">取消收藏</button>
									</Popconfirm>
								</form>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<Pagination
			current={data.page}
			totalPages={data.totalPages}
			total={data.total}
			pageSize={data.size}
			href={pagerHref}
			showTotal={(total: number) =>
				`共 ${total.toLocaleString('zh-CN')} 条 · 每页 ${data.size} 条 · 第 ${data.page} / ${data.totalPages} 页`}
			hideOnSinglePage={data.total <= 0}
			class="adm-pager"
		/>
	{:else}
		<div class="adm-empty">
			<Empty description="暂无收藏" />
		</div>
	{/if}
{/snippet}

<div class="adm-page-head">
	<div>
		<h1>我的收藏</h1>
		<p>管理个人收藏夹，共 {data.allTotal} 项收藏</p>
	</div>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>收藏列表</span>
		<small>当前分类共 {data.total} 条</small>
	</div>
	<div class="fav-tabs">
		<Segmented
			options={data.tabs.map((tab) => ({ label: tab.label, value: tab.key }))}
			bind:value={activeKey}
			ariaLabel="收藏分类"
			onchange={switchTab}
		/>
	</div>
	{@render collectionPanel()}
</div>

<style>
	.fav-tabs {
		margin-bottom: 14px;
	}
</style>
