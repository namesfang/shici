<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import { page } from '$app/state';
	import { Pagination, useFormMessage } from '#lib/components/ui';
	import { formatDate } from '#lib/format.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message, {
		isOk: (text) => text.includes('已') || text.includes('提交')
	});

	function pagerHref(target: number): string {
		const url = new URL(page.url.href);
		url.searchParams.set('page', String(target));
		return `${url.pathname}${url.search}`;
	}
</script>

<div class="adm-page-head">
	<div>
		<h1>我的纠错</h1>
		<p>跟踪诗词内容或诗人简介勘误的处理进度，可在诗词详情页提交纠错</p>
	</div>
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
		<p class="adm-hint">还没有提交过纠错，可在诗词详情页点击“纠错”提交。</p>
	{/if}
</div>
