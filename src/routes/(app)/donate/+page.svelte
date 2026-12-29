<script lang="ts">
	import { Coffee } from '@lucide/svelte';
	import { formatDateOnly, formatYuan } from '#lib/donation.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const qrCodes = $derived(
		[
			{ key: 'alipay', label: '支付宝', src: data.alipay },
			{ key: 'wechat', label: '微信', src: data.wechat }
		].filter((item) => item.src)
	);
</script>

<svelte:head>
	<title>赞助支持 · {data.env.TITLE}</title>
	<meta
		name="description"
		content="支持{data.env.TITLE}持续维护：使用支付宝或微信扫码请作者喝杯咖啡，感谢每一份支持。"
	/>
</svelte:head>

<div class="container donate-wrap">
	<header class="donate-head">
		<p class="eyebrow"><Coffee size={14} strokeWidth={1.7} /> 赞助支持</p>
		<h1>请我喝杯咖啡</h1>
		<p class="donate-lead">
			{data.env
				.TITLE}是开源免费项目，内容与代码均免费开放。如果它曾帮到你，欢迎通过下方二维码请作者喝杯咖啡。赞助完全自愿，不提供任何回报。
		</p>
	</header>

	<section class="qr-section" aria-label="收款二维码">
		{#if qrCodes.length > 0}
			<div class={['qr-grid', qrCodes.length === 1 && 'qr-single']}>
				{#each qrCodes as item (item.key)}
					<figure class="qr-card">
						<img src={item.src} alt={`${item.label}收款二维码`} loading="lazy" />
					</figure>
				{/each}
			</div>
		{:else}
			<div class="paper-card donate-empty">
				<p>暂未配置收款二维码，感谢你的心意。</p>
			</div>
		{/if}
	</section>

	<section class="donate-list paper-card" aria-label="捐赠列表">
		<div class="list-head">
			<h2>捐赠列表</h2>
			{#if data.donations.length > 0}
				<span>共 {data.donations.length} 笔 · 感谢每一份支持</span>
			{/if}
		</div>

		{#if data.donations.length > 0}
			<div class="table-scroll">
				<table class="donate-table">
					<thead>
						<tr>
							<th scope="col">名称</th>
							<th scope="col" class="col-amount">金额</th>
							<th scope="col" class="col-date">日期</th>
						</tr>
					</thead>
					<tbody>
						{#each data.donations as item (item.id)}
							<tr>
								<td class="donate-name">{item.name}</td>
								<td class="donate-amount">{formatYuan(item.amountCents)}</td>
								<td class="donate-date">{formatDateOnly(item.donatedAt) || '—'}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<p class="list-empty">暂无捐赠记录，期待第一杯咖啡。</p>
		{/if}
	</section>
</div>

<style>
	.donate-wrap {
		max-width: 860px;
		padding: 48px 0 64px;
	}

	.donate-head {
		margin-bottom: 28px;
	}

	.donate-head .eyebrow {
		gap: 6px;
	}

	.donate-head h1 {
		margin: 8px 0 12px;
		font-size: clamp(1.5rem, 2.6vw, 2rem);
		letter-spacing: 0.1em;
	}

	.donate-lead {
		max-width: 640px;
		font-family: var(--font-sans);
		font-size: 14px;
		line-height: 1.9;
		color: var(--ink-soft);
	}

	.qr-section {
		margin-bottom: 28px;
	}

	.qr-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 96px;
	}

	.qr-grid.qr-single {
		grid-template-columns: minmax(0, 320px);
		justify-content: center;
	}

	.qr-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin: 0;
		padding: 0;
	}

	.qr-card img {
		display: block;
		width: 100%;
		height: auto;
		border-radius: var(--radius);
		transition:
			filter 0.35s ease,
			transform 0.35s ease,
			opacity 0.35s ease;
	}

	/* 悬停在某个二维码上时，让其他二维码淡化并轻微模糊 */
	.qr-grid:has(.qr-card:hover) .qr-card:not(:hover) img {
		filter: blur(4px);
		opacity: 0.55;
		transform: scale(0.97);
	}

	@media (prefers-reduced-motion: reduce) {
		.qr-card img {
			transition: none;
		}
	}

	.donate-empty {
		padding: 36px 24px;
		text-align: center;
		font-family: var(--font-sans);
		font-size: 14px;
		color: var(--ink-faint);
	}

	.donate-empty p {
		margin: 0;
	}

	.donate-list {
		padding: 22px 26px 26px;
	}

	.donate-list:hover {
		transform: none;
	}

	.list-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 8px 16px;
		padding-bottom: 14px;
		margin-bottom: 14px;
		border-bottom: 1px solid var(--line);
	}

	.list-head h2 {
		margin: 0;
		font-size: 18px;
		letter-spacing: 0.08em;
	}

	.list-head span {
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}

	.table-scroll {
		overflow-x: auto;
	}

	.donate-table {
		width: 100%;
		border-collapse: collapse;
		font-family: var(--font-sans);
		font-size: 14px;
	}

	.donate-table th {
		padding: 8px 10px;
		text-align: left;
		font-size: 12px;
		font-weight: 500;
		letter-spacing: 0.08em;
		color: var(--ink-faint);
		white-space: nowrap;
	}

	.donate-table td {
		padding: 11px 10px;
		border-top: 1px solid var(--line-soft);
		vertical-align: middle;
	}

	.donate-table th:first-child,
	.donate-table td:first-child {
		padding-left: 4px;
	}

	.donate-table th:last-child,
	.donate-table td:last-child {
		padding-right: 4px;
	}

	.donate-name {
		color: var(--ink);
		overflow-wrap: anywhere;
	}

	.donate-table .col-amount,
	.donate-table .donate-amount {
		text-align: right;
		white-space: nowrap;
	}

	.donate-amount {
		font-weight: 600;
		color: var(--cinnabar-deep);
		font-variant-numeric: tabular-nums;
	}

	.donate-table .col-date,
	.donate-table .donate-date {
		text-align: right;
		white-space: nowrap;
		color: var(--ink-soft);
		font-variant-numeric: tabular-nums;
	}

	.list-empty {
		padding: 22px 4px 8px;
		text-align: center;
		font-family: var(--font-sans);
		font-size: 14px;
		color: var(--ink-faint);
	}

	@media (max-width: 600px) {
		.donate-wrap {
			padding: 32px 0 48px;
		}

		.qr-grid {
			grid-template-columns: 1fr;
			gap: 18px;
		}

		.donate-list {
			padding: 18px 16px 20px;
		}

		.donate-table {
			font-size: 13px;
		}
	}
</style>
