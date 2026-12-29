<script lang="ts">
	import { Search } from '@lucide/svelte';
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import {
		Button,
		Empty,
		Popconfirm,
		DatePicker,
		Field,
		Form,
		Input,
		InputNumber,
		Modal,
		Pagination,
		inject,
		useFormMessage,
		type FormModel
	} from '#lib/components/ui';
	import { formatYuan, formatDateOnly } from '#lib/donation.js';
	import { formatDate } from '#lib/format.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);
	const message = inject();

	function pagerHref(target: number): string {
		const url = new URL(page.url.href);
		url.searchParams.set('page', String(target));
		return `${url.pathname}${url.search}`;
	}

	interface DonationModel extends FormModel {
		name: string;
		amount: number | null;
		donatedAt: string | null;
	}

	function buildModel(item: PageData['items'][number] | null): DonationModel {
		return {
			name: item?.name ?? '',
			amount: item ? item.amountCents / 100 : null,
			donatedAt: formatDateOnly(item?.donatedAt ?? new Date())
		};
	}

	let modalOpen = $state(false);
	let submitting = $state(false);
	let editing = $state<PageData['items'][number] | null>(null);
	let model = $state<DonationModel>(buildModel(null));

	function openCreate() {
		editing = null;
		model = buildModel(null);
		modalOpen = true;
	}

	function openEdit(item: PageData['items'][number]) {
		editing = item;
		model = buildModel(item);
		modalOpen = true;
	}

	async function handleSubmit(values: FormModel) {
		if (submitting) return;
		submitting = true;
		try {
			const body = new FormData();
			if (editing) body.set('id', String(editing.id));
			for (const [key, value] of Object.entries(values)) {
				body.set(
					key,
					typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
						? String(value)
						: ''
				);
			}
			const response = await fetch('?/save', {
				method: 'POST',
				body,
				cache: 'no-store',
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			if (result.type === 'success') {
				await refreshAll();
				modalOpen = false;
			}
			await applyAction(result);
		} catch {
			message.fail('网络异常，请稍后重试');
		} finally {
			submitting = false;
		}
	}
</script>

<div class="adm-page-head">
	<div>
		<h1>捐赠管理</h1>
		<p>登记赞助收款记录，前台 /donate 页在收款二维码下方展示（名称、金额、日期，最新登记在前）</p>
	</div>
	<Button type="primary" onclick={openCreate}>新增捐赠</Button>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>捐赠列表</span>
		<small>共 {data.total} 条</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<Input
				name="keyword"
				value={data.keyword}
				placeholder="搜索捐赠名称"
				inputmode="search"
				maxlength={40}
				class="adm-search-input"
			/>
			<Button type="primary" htmlType="submit" ariaLabel="搜索" title="搜索">
				{#snippet icon()}<Search size={15} strokeWidth={1.8} />{/snippet}
			</Button>
			{#if data.keyword}
				<Button href="/adm/donation">清除</Button>
			{/if}
		</div>
	</form>
	{#if data.items.length > 0}
		<div class="adm-table-wrap">
			<table class="adm-table">
				<thead>
					<tr>
						<th>ID</th><th>捐赠名称</th><th>金额</th><th>捐赠日期</th><th>创建时间</th><th>操作</th>
					</tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td class="nowrap">#{item.id}</td>
							<td class="cell-limit">{item.name}</td>
							<td class="nowrap">{formatYuan(item.amountCents)}</td>
							<td class="nowrap">{formatDateOnly(item.donatedAt) || '—'}</td>
							<td class="nowrap">{formatDate(item.createdAt)}</td>
							<td>
								<div class="cell-actions">
									<Button size="small" onclick={() => openEdit(item)}>编辑</Button>
									<form method="POST" action="?/delete" {@attach enhance()}>
										<input type="hidden" name="id" value={item.id} />
										<Popconfirm
											title="确认删除该捐赠记录？"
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
			<Empty description={data.keyword ? '未找到匹配的捐赠记录' : '暂无捐赠记录'} />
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

<Modal
	bind:open={modalOpen}
	class="adm-modal"
	size="md"
	title={editing ? `编辑捐赠 #${editing.id}` : '新增捐赠'}
	description={editing ? '修改捐赠名称、金额与捐赠日期' : '登记一笔新的捐赠收款记录'}
>
	<Form
		bind:model
		labelPosition="top"
		scrollToError
		method="POST"
		action="?/save"
		class="adm-form"
		onsubmit={handleSubmit}
	>
		{#if editing}<input type="hidden" name="id" value={editing.id} />{/if}
		<div class="adm-form-grid">
			<Field name="name" label="捐赠名称" required>
				<Input
					name="name"
					bind:value={model.name}
					maxlength={40}
					placeholder="展示在捐赠列表中的名称"
				/>
			</Field>
			<Field name="amount" label="捐赠金额（元）" required>
				<InputNumber
					name="amount"
					value={model.amount}
					min={0.01}
					max={1000000}
					precision={2}
					step={1}
					ariaLabel="捐赠金额（元）"
					onchange={(value: number | null) => (model.amount = value)}
				/>
			</Field>
			<Field name="donatedAt" label="捐赠日期" required>
				<DatePicker name="donatedAt" bind:value={model.donatedAt} placeholder="请选择捐赠日期" />
			</Field>
		</div>
		<div class="adm-form-actions">
			<Button type="primary" htmlType="submit" loading={submitting}>
				{editing ? '更新' : '新增'}
			</Button>
			<Button htmlType="button" onclick={() => (modalOpen = false)} disabled={submitting}>
				取消
			</Button>
		</div>
	</Form>
</Modal>
