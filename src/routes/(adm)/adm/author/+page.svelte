<script lang="ts">
	import { Search } from '@lucide/svelte';
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import { tick } from 'svelte';
	import {
		Button,
		Popconfirm,
		Empty,
		Field,
		Form,
		Input,
		InputNumber,
		Modal,
		Pagination,
		Select,
		inject,
		useFormMessage,
		type FormModel,
		type SelectValue
	} from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);
	const message = inject();

	function pagerHref(target: number): string {
		const url = new URL(page.url.href);
		url.searchParams.set('page', String(target));
		return `${url.pathname}${url.search}`;
	}
	const dynastyOptions = $derived(
		data.dynasties.map((d) => ({ value: String(d.id), label: d.name }))
	);
	const dynastyFilterOptions = $derived([
		{ value: 0, label: '全部朝代' },
		...data.dynasties.map((d) => ({ value: d.id, label: d.name }))
	]);

	let searchForm: HTMLFormElement | undefined = $state();
	let dynastyFilter = $derived<SelectValue>(data.dynastyId);

	async function applyFilter() {
		await tick();
		searchForm?.requestSubmit();
	}

	interface AuthorModel extends FormModel {
		fullname: string;
		dynastyId: string;
		courtesy: string;
		pseudonym: string;
		birth: string;
		death: string;
		visitCount: number | null;
		profiles: string;
	}

	function toNumber(value: number | string | null | undefined): number | null {
		if (value === null || value === undefined || value === '') return null;
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}

	function optionValue(raw: number | string | null | undefined): string {
		const value = raw === null || raw === undefined ? '' : String(raw);
		return dynastyOptions.some((option) => option.value === value)
			? value
			: (dynastyOptions[0]?.value ?? '');
	}

	function buildModel(item: PageData['items'][number] | null): AuthorModel {
		return {
			fullname: item?.fullname ?? '',
			dynastyId: optionValue(item?.dynastyId ?? 1),
			courtesy: item?.courtesy ?? '',
			pseudonym: item?.pseudonym ?? '',
			birth: item?.birth ?? '',
			death: item?.death ?? '',
			visitCount: toNumber(item?.visitCount ?? 0),
			profiles: item?.profiles ?? ''
		};
	}

	let modalOpen = $state(false);
	let submitting = $state(false);
	let editing = $state<PageData['items'][number] | null>(null);
	let model = $state<AuthorModel>(buildModel(null));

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
		<h1>诗人管理</h1>
		<p>维护 author 表，含朝代、字号、生卒、简介与访问量</p>
	</div>
	<Button type="primary" onclick={openCreate}>新增诗人</Button>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>诗人列表</span>
		<small>共 {data.total.toLocaleString('zh-CN')} 位</small>
	</div>
	<form method="GET" class="adm-toolbar" bind:this={searchForm}>
		<div class="adm-search">
			<Input
				name="keyword"
				value={data.keyword}
				placeholder="搜索姓名"
				inputmode="search"
				class="adm-search-input"
			/>
			<Select
				name="dynasty"
				options={dynastyFilterOptions}
				value={dynastyFilter}
				ariaLabel="按朝代筛选"
				class="author-filter-select"
				onchange={(value: SelectValue | null) => {
					dynastyFilter = value ?? 0;
					void applyFilter();
				}}
			/>
			<Button type="primary" htmlType="submit" ariaLabel="筛选" title="筛选">
				{#snippet icon()}<Search size={15} strokeWidth={1.8} />{/snippet}
			</Button>
		</div>
	</form>
	{#if data.items.length > 0}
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
							<td class="nowrap">{item.visitCount}</td>
							<td>
								<div class="cell-actions">
									<Button size="small" onclick={() => openEdit(item)}>编辑</Button>
									<form method="POST" action="?/delete" {@attach enhance()}>
										<input type="hidden" name="id" value={item.id} />
										<Popconfirm
											title="确认删除该诗人？"
											description="删除后不可恢复；名下仍有诗词时无法删除。"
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
			<Empty description={data.keyword || data.dynastyId ? '未找到匹配的诗人' : '暂无诗人'} />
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
	size="lg"
	title={editing ? `编辑诗人 #${editing.id}` : '新增诗人'}
	description={editing ? '修改诗人的基础资料' : '录入一位新的诗人'}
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
			<Field name="fullname" label="姓名" required>
				<Input name="fullname" bind:value={model.fullname} />
			</Field>
			<Field name="dynastyId" label="朝代">
				<Select
					name="dynastyId"
					options={dynastyOptions}
					value={model.dynastyId}
					placeholder="请选择朝代"
					onchange={(value: string | number | null) =>
						(model.dynastyId = value === null ? '' : String(value))}
				/>
			</Field>
			<Field name="courtesy" label="字">
				<Input name="courtesy" bind:value={model.courtesy} />
			</Field>
			<Field name="pseudonym" label="号">
				<Input name="pseudonym" bind:value={model.pseudonym} />
			</Field>
			<Field name="birth" label="生辰">
				<Input name="birth" bind:value={model.birth} />
			</Field>
			<Field name="death" label="卒年">
				<Input name="death" bind:value={model.death} />
			</Field>
			<Field name="visitCount" label="访问量">
				<InputNumber
					name="visitCount"
					value={model.visitCount}
					ariaLabel="访问量"
					onchange={(value: number | null) => (model.visitCount = value)}
				/>
			</Field>
			<Field name="profiles" label="诗人小传" class="adm-field-full">
				<textarea class="adm-textarea" name="profiles" bind:value={model.profiles}></textarea>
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

<style>
	.adm-search :global(.author-filter-select) {
		width: 150px;
	}
</style>
