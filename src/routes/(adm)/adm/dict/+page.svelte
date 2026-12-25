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
		Select,
		Switch,
		inject,
		useFormMessage,
		type FormInstance,
		type FormModel
	} from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);
	const message = inject();
	const editing = $derived(
		data.items.find((item) => String(item.id) === page.url.searchParams.get('edit')) ?? null
	);
	const parentOptions = $derived([
		{ value: '', label: '（顶级）' },
		...data.items
			.filter((item) => item.id !== editing?.id)
			.map((item) => ({ value: String(item.id), label: `${item.label} (${item.key})` }))
	]);

	interface DictModel extends FormModel {
		key: string;
		label: string;
		value: string;
		value2: string;
		orderNumber: number | null;
		parentId: string;
		disabled: string;
		isClassified: string;
	}

	function toNumber(value: number | string | null | undefined): number | null {
		if (value === null || value === undefined || value === '') return null;
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}

	function optionValue(raw: number | string | null | undefined): string {
		const value = raw === null || raw === undefined ? '' : String(raw);
		return parentOptions.some((option) => option.value === value)
			? value
			: (parentOptions[0]?.value ?? '');
	}

	function buildModel(item: PageData['items'][number] | null): DictModel {
		return {
			key: item?.key ?? '',
			label: item?.label ?? '',
			value: item?.value ?? '',
			value2: item?.value2 ?? '',
			orderNumber: toNumber(item?.orderNumber ?? 99),
			parentId: optionValue(item?.parentId),
			disabled: item?.disabled ? '1' : '0',
			isClassified: item?.isClassified ? '1' : '0'
		};
	}

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let model = $state<DictModel>(buildModel(untrack(() => editing)));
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
		<h1>字典管理</h1>
		<p>维护 dict 表，供前台搜索范围、纠错类型等业务枚举使用</p>
	</div>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑字典项 #${editing.id}` : '新增字典项'}</span>
		{#if editing}<a href="/adm/dict" class="adm-hint">取消编辑</a>{/if}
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
			<Field name="key" label="分组 key" required>
				<Input name="key" bind:value={model.key} placeholder="如 correction_type" />
			</Field>
			<Field name="label" label="显示名称" required>
				<Input name="label" bind:value={model.label} />
			</Field>
			<Field name="value" label="值 value">
				<Input name="value" bind:value={model.value} />
			</Field>
			<Field name="value2" label="备用值 value2">
				<Input name="value2" bind:value={model.value2} />
			</Field>
			<Field name="orderNumber" label="排序号">
				<InputNumber
					name="orderNumber"
					value={model.orderNumber}
					ariaLabel="排序号"
					onchange={(value: number | null) => (model.orderNumber = value)}
				/>
			</Field>
			<Field name="parentId" label="父级">
				<Select
					name="parentId"
					options={parentOptions}
					value={model.parentId}
					placeholder="（顶级）"
					onchange={(value: string | number | null) =>
						(model.parentId = value === null ? '' : String(value))}
				/>
			</Field>
			<Field name="disabled" label="禁用" hint="禁用后不下发到前台">
				<Switch
					name="disabled"
					checked={model.disabled === '1'}
					ariaLabel="禁用"
					onchange={(checked) => (model.disabled = checked ? '1' : '0')}
				/>
			</Field>
			<Field name="isClassified" label="涉密" hint="涉密项不下发到前台">
				<Switch
					name="isClassified"
					checked={model.isClassified === '1'}
					ariaLabel="涉密"
					onchange={(checked) => (model.isClassified = checked ? '1' : '0')}
				/>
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
		<span>字典列表</span>
		<small>共 {data.items.length} 项</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<input
				class="field"
				type="search"
				name="keyword"
				value={data.keyword}
				placeholder="搜索 key"
			/>
			<button type="submit" class="adm-btn">搜索</button>
		</div>
	</form>
	<div class="adm-table-wrap">
		<table class="adm-table">
			<thead>
				<tr>
					<th>ID</th><th>key</th><th>名称</th><th>值</th><th>备用值</th><th>父级</th><th>
						排序
					</th><th> 状态 </th><th>操作</th>
				</tr>
			</thead>
			<tbody>
				{#each data.items as item (item.id)}
					<tr>
						<td class="nowrap">#{item.id}</td>
						<td class="nowrap">{item.key}</td>
						<td>{item.label}</td>
						<td class="nowrap">{item.value || '—'}</td>
						<td class="nowrap">{item.value2 || '—'}</td>
						<td class="nowrap">{item.parentLabel}</td>
						<td class="nowrap">{item.orderNumber}</td>
						<td class="nowrap">
							<span class={['adm-badge', !item.disabled && 'adm-badge-ok']}>
								{item.disabled ? '禁用' : '启用'}
							</span>
							{#if item.isClassified}<span class="adm-badge adm-badge-warn">涉密</span>{/if}
						</td>
						<td>
							<div class="cell-actions">
								<a href="/adm/dict?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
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
</div>
