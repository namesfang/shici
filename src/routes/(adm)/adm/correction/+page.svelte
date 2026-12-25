<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import { page } from '$app/state';
	import { Pagination, useFormMessage } from '#lib/components/ui';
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
			<input
				class="field"
				type="search"
				name="keyword"
				value={data.keyword}
				placeholder="搜索纠错内容"
			/>
			<select class="field" name="status">
				<option value="" selected={data.status === ''}>全部状态</option>
				<option value="0" selected={data.status === '0'}>待处理</option>
				<option value="1" selected={data.status === '1'}>已处理</option>
			</select>
			<button type="submit" class="adm-btn">筛选</button>
		</div>
	</form>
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
								<form method="POST" action="?/process" {@attach enhanceAttach}>
									<input type="hidden" name="id" value={item.id} />
									<input type="hidden" name="processed" value={item.processed ? '0' : '1'} />
									<button type="submit" class="adm-btn adm-btn-sm">
										{item.processed ? '重开' : '标记处理'}
									</button>
								</form>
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
