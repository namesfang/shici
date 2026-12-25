<script lang="ts">
	import BarChart from '#lib/components/(adm)/BarChart.svelte';
	import { Brand } from '#lib/components/ui';
	import { formatDate } from '#lib/format.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<div class="adm-page-head">
	<div>
		<h1>欢迎回来，{data.user.name}</h1>
		<p>
			{data.canViewStats ? '全站数据总览与待办事项' : '个人收藏与勘误记录'}
		</p>
	</div>
	{#if data.canHandleCorrection}
		<a href="/adm/correction" class="adm-btn adm-btn-primary">处理纠错</a>
	{/if}
</div>

{#if data.stats}
	<div class="adm-stats">
		<div class="adm-stat">
			<div class="adm-stat-label">诗词总数</div>
			<div class="adm-stat-value accent">{data.stats.counts.post.toLocaleString('zh-CN')}</div>
			<div class="adm-stat-sub">post</div>
		</div>
		<div class="adm-stat">
			<div class="adm-stat-label">诗人总数</div>
			<div class="adm-stat-value">{data.stats.counts.author.toLocaleString('zh-CN')}</div>
			<div class="adm-stat-sub">author</div>
		</div>
		<div class="adm-stat">
			<div class="adm-stat-label">诗句行数</div>
			<div class="adm-stat-value">{data.stats.counts.content.toLocaleString('zh-CN')}</div>
			<div class="adm-stat-sub">content</div>
		</div>
		<div class="adm-stat">
			<div class="adm-stat-label">名句条目</div>
			<div class="adm-stat-value">{data.stats.counts.quote.toLocaleString('zh-CN')}</div>
			<div class="adm-stat-sub">quote</div>
		</div>
		<div class="adm-stat">
			<div class="adm-stat-label">注册用户</div>
			<div class="adm-stat-value">{data.stats.counts.user.toLocaleString('zh-CN')}</div>
			<div class="adm-stat-sub">user</div>
		</div>
		<div class="adm-stat">
			<div class="adm-stat-label">收藏记录</div>
			<div class="adm-stat-value">{data.stats.counts.favorite.toLocaleString('zh-CN')}</div>
			<div class="adm-stat-sub">user_collection</div>
		</div>
		<div class="adm-stat">
			<div class="adm-stat-label">纠错总数</div>
			<div class="adm-stat-value">{data.stats.counts.correction.toLocaleString('zh-CN')}</div>
			<div class="adm-stat-sub">correction</div>
		</div>
		<div class="adm-stat">
			<div class="adm-stat-label">待处理纠错</div>
			<div class="adm-stat-value accent">{data.stats.counts.pendingCorrections}</div>
			<div class="adm-stat-sub">需人工复核</div>
		</div>
	</div>

	<div class="adm-grid-2">
		<BarChart title="各朝代诗词分布" items={data.stats.dynastyChart} unit=" 首" />
		<BarChart title="各诗体分布" items={data.stats.formChart} unit=" 首" />
	</div>

	<div class="adm-grid-2" style="margin-top: 18px">
		<div class="adm-card">
			<div class="adm-card-title">
				<span>热门诗词</span>
				<a href="/adm/post" class="adm-hint">管理诗词 →</a>
			</div>
			<div class="adm-table-wrap">
				<table class="adm-table">
					<thead>
						<tr>
							<th>ID</th>
							<th>标题</th>
							<th class="nowrap">访问量</th>
						</tr>
					</thead>
					<tbody>
						{#each data.stats.topPosts as post (post.id)}
							<tr>
								<td class="nowrap">#{post.id}</td>
								<td class="cell-limit">{post.title}</td>
								<td class="nowrap">{post.visitCount.toLocaleString('zh-CN')}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>

		<div class="adm-card">
			<div class="adm-card-title">
				<span>待处理纠错</span>
				<a href="/adm/correction" class="adm-hint">全部纠错 →</a>
			</div>
			{#if data.stats.recentCorrections.length}
				<div class="adm-table-wrap">
					<table class="adm-table">
						<thead>
							<tr>
								<th>ID</th>
								<th>内容</th>
								<th class="nowrap">提交时间</th>
							</tr>
						</thead>
						<tbody>
							{#each data.stats.recentCorrections as item (item.id)}
								<tr>
									<td class="nowrap">#{item.id}</td>
									<td class="cell-limit">{item.content}</td>
									<td class="nowrap">{formatDate(item.createdAt)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<p class="adm-hint">暂无待处理纠错。</p>
			{/if}
		</div>
	</div>
{/if}

<div class="adm-card" style={data.stats ? 'margin-top: 18px' : ''}>
	<div class="adm-card-title">
		<span>我的书房</span>
		<small>个人数据速览</small>
	</div>
	<div class="adm-stats" style="margin-bottom: 0">
		<div class="adm-stat">
			<div class="adm-stat-label">我的收藏</div>
			<div class="adm-stat-value accent">{data.mine.favoriteCount}</div>
			<a href="/adm/favorite" class="adm-hint">查看收藏 →</a>
		</div>
		<div class="adm-stat">
			<div class="adm-stat-label">我的纠错</div>
			<div class="adm-stat-value">{data.mine.correctionCount}</div>
			<a href="/adm/my-correction" class="adm-hint">查看纠错 →</a>
		</div>
		<div class="adm-stat">
			<div class="adm-stat-label">待处理</div>
			<div class="adm-stat-value">{data.mine.pendingCorrections}</div>
			<div class="adm-stat-sub">等待管理员复核</div>
		</div>
	</div>
	{#if !data.stats}
		<p class="adm-hint" style="margin-top: 14px">
			<Brand text="记" size="sm" /> 当前账号暂未获得内容管理权限，仅可访问「通用」模块；如需查看全站统计与内容管理，请联系管理员在「分组管理」中授权。
		</p>
	{/if}
</div>
