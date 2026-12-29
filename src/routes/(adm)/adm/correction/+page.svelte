<script lang="ts">
	import { Search } from '@lucide/svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import {
		Button,
		Popconfirm,
		Empty,
		Input,
		Pagination,
		Select,
		useFormMessage
	} from '#lib/components/ui';
	import { formatDate } from '#lib/format.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);

	function pagerHref(target: number): string {
		const url = new URL(page.url.href);
		url.searchParams.set('page', String(target));
		return `${url.pathname}${url.search}`;
	}
	const typeLabel = (type: number) =>
		type === 1 ? '诗人简介' : type === 2 ? '诗词内容' : `类型 ${type}`;
	const statusOptions = [
		{ value: '', label: '全部状态' },
		{ value: '0', label: '待处理' },
		{ value: '1', label: '已处理' }
	];
</script>

<div class="adm-page-head">
	<div>
		<h1>纠错管理</h1>
		<p>审核用户提交的勘误，待处理 {data.pendingCount} 条</p>
	</div>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>纠错列表</span>
		<small>共 {data.total} 条</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<Input
				name="keyword"
				value={data.keyword}
				placeholder="搜索纠错内容"
				inputmode="search"
				class="adm-search-input"
			/>
			<Select
				name="status"
				options={statusOptions}
				value={data.status}
				ariaLabel="按状态筛选"
				class="correction-status-select"
			/>
			<Button type="primary" htmlType="submit" ariaLabel="筛选" title="筛选">
				{#snippet icon()}<Search size={15} strokeWidth={1.8} />{/snippet}
			</Button>
			{#if data.keyword || data.status}
				<Button href="/adm/correction">清除</Button>
			{/if}
		</div>
	</form>
	{#if data.items.length > 0}
		<div class="adm-table-wrap">
			<table class="adm-table">
				<thead>
					<tr>
						<th>ID</th><th>类型</th><th>诗词</th><th>提交人</th><th>内容</th><th>状态</th><th>
							提交时间
						</th><th>操作</th>
					</tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td class="nowrap">#{item.id}</td>
							<td class="nowrap">{typeLabel(item.type)}</td>
							<td class="nowrap">#{item.postId} · {item.postTitle}</td>
							<td class="nowrap">{item.userName}</td>
							<td class="cell-limit" title={item.content}>{item.content}</td>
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
								<div class="cell-actions">
									<form method="POST" action="?/process" {@attach enhance()}>
										<input type="hidden" name="id" value={item.id} />
										<input type="hidden" name="processed" value={item.processed ? '0' : '1'} />
										<Button htmlType="submit" size="small">
											{item.processed ? '重开' : '标记处理'}
										</Button>
									</form>
									<form method="POST" action="?/delete" {@attach enhance()}>
										<input type="hidden" name="id" value={item.id} />
										<Popconfirm
											title="确认删除该纠错记录？"
											description="删除后不可恢复。"
											okText="删除"
											danger
										>
											<Button htmlType="submit" type="text" size="small" danger>删除</Button>
										</Popconfirm>
									</form>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<div class="adm-empty">
			<Empty description={data.keyword || data.status ? '未找到匹配的纠错' : '暂无纠错'} />
		</div>
	{/if}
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
</div>

<style>
	.adm-search :global(.correction-status-select) {
		width: 150px;
	}
</style>
