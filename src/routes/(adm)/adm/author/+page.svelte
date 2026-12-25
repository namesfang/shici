<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import {
		Button,
		Field,
		Form,
		Input,
		InputNumber,
		Pagination,
		Select,
		inject,
		useFormMessage,
		type FormInstance,
		type FormModel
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
	const editing = $derived(
		data.items.find((item) => String(item.id) === page.url.searchParams.get('edit')) ?? null
	);
	const dynastyOptions = $derived(
		data.dynasties.map((d) => ({ value: String(d.id), label: d.name }))
	);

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

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let model = $state<AuthorModel>(buildModel(untrack(() => editing)));
	let lastEditingId = untrack(() => editing?.id ?? null);

	$effect(() => {
		const id = editing?.id ?? null;
		if (id === lastEditingId) return;
		lastEditingId = id;
		untrack(() => {
			model = buildModel(editing);
		});
	});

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
				await tick();
				model = buildModel(editing);
				formRef?.clearValidate();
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
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑诗人 #${editing.id}` : '新增诗人'}</span>
		{#if editing}<a href="/adm/author" class="adm-hint">取消编辑</a>{/if}
	</div>
	<Form
		bind:this={formRef}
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
		</div>
	</Form>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>诗人列表</span>
		<small>共 {data.total.toLocaleString('zh-CN')} 位</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<input
				class="field"
				type="search"
				name="keyword"
				value={data.keyword}
				placeholder="搜索姓名"
			/>
			<select class="field" name="dynasty">
				<option value="0">全部朝代</option>
				{#each data.dynasties as d (d.id)}
					<option value={d.id} selected={data.dynastyId === d.id}>{d.name}</option>
				{/each}
			</select>
			<button type="submit" class="adm-btn">筛选</button>
		</div>
	</form>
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
								<a href="/adm/author?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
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
