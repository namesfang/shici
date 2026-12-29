<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { ChevronDown, ChevronRight, Search } from '@lucide/svelte';
	import {
		Button,
		Popconfirm,
		Empty,
		Field,
		Form,
		Input,
		InputNumber,
		Modal,
		Select,
		Switch,
		inject,
		useFormMessage,
		type FormModel
	} from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);
	const message = inject();

	let modalOpen = $state(false);
	let submitting = $state(false);
	let editing = $state<PageData['items'][number] | null>(null);

	const parentById = $derived(new Map(data.items.map((item) => [item.id, item.parentId])));

	function isDescendantOf(itemId: number, ancestorId: number, parents: Map<number, number | null>) {
		let cursor = parents.get(itemId) ?? null;
		const seen: number[] = [];
		while (cursor !== null && !seen.includes(cursor)) {
			if (cursor === ancestorId) return true;
			seen.push(cursor);
			cursor = parents.get(cursor) ?? null;
		}
		return false;
	}

	const parentOptions = $derived.by(() => {
		const options = [{ value: '', label: '（顶级分组）' }];
		for (const item of data.items) {
			if (editing && (item.id === editing.id || isDescendantOf(item.id, editing.id, parentById))) {
				continue;
			}
			const prefix = item.depth > 0 ? `${'　'.repeat(item.depth)}└ ` : '';
			options.push({
				value: String(item.id),
				label: `${prefix}${item.label}${item.key ? ` (${item.key})` : ''}`
			});
		}
		return options;
	});

	// 默认全部展开，仅记录被收起的节点
	const collapsed = new SvelteSet<number>();
	const treeNodes = $derived(data.items.filter((item) => item.hasChildren));

	function toggleNode(id: number) {
		if (collapsed.has(id)) collapsed.delete(id);
		else collapsed.add(id);
	}

	function expandAll() {
		collapsed.clear();
	}

	function collapseAll() {
		collapsed.clear();
		for (const item of treeNodes) collapsed.add(item.id);
	}

	// 先序列表：跳过被收起节点的全部后代
	const visibleItems = $derived.by(() => {
		const result: PageData['items'] = [];
		let hiddenBelow = -1;
		for (const item of data.items) {
			if (hiddenBelow >= 0 && item.depth > hiddenBelow) continue;
			hiddenBelow = -1;
			result.push(item);
			if (item.hasChildren && collapsed.has(item.id)) hiddenBelow = item.depth;
		}
		return result;
	});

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

	let model = $state<DictModel>(buildModel(null));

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
		<h1>字典管理</h1>
		<p>维护 dict 表，供前台搜索范围、纠错类型等业务枚举使用</p>
	</div>
	<Button type="primary" onclick={openCreate}>新增字典 / 分组</Button>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>字典列表</span>
		<small>共 {data.items.length} 项</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<Input
				name="keyword"
				value={data.keyword}
				placeholder="搜索 key / 名称"
				inputmode="search"
				class="adm-search-input"
			/>
			<Button type="primary" htmlType="submit" ariaLabel="搜索" title="搜索">
				{#snippet icon()}<Search size={15} strokeWidth={1.8} />{/snippet}
			</Button>
			{#if data.keyword}
				<Button href="/adm/dict">清空</Button>
			{/if}
		</div>
		{#if treeNodes.length > 0}
			<div class="adm-search">
				<Button size="small" onclick={expandAll}>展开全部</Button>
				<Button size="small" onclick={collapseAll}>收起全部</Button>
			</div>
		{/if}
	</form>
	{#if visibleItems.length > 0}
		<div class="adm-table-wrap">
			<table class="adm-table dict-tree-table">
				<thead>
					<tr>
						<th>ID</th><th>名称</th><th>分组 key</th><th>值 value</th><th>备用值</th>
						<th>排序</th><th>状态</th><th>操作</th>
					</tr>
				</thead>
				<tbody>
					{#each visibleItems as item (item.id)}
						<tr>
							<td class="nowrap">#{item.id}</td>
							<td>
								<div class="dict-name" style:--depth={item.depth}>
									{#if item.hasChildren}
										<button
											type="button"
											class="dict-toggle"
											aria-label={collapsed.has(item.id)
												? `展开 ${item.label}`
												: `收起 ${item.label}`}
											aria-expanded={!collapsed.has(item.id)}
											onclick={() => toggleNode(item.id)}
										>
											{#if collapsed.has(item.id)}
												<ChevronRight size={14} strokeWidth={2} />
											{:else}
												<ChevronDown size={14} strokeWidth={2} />
											{/if}
										</button>
									{:else if item.depth > 0}
										<span class="dict-branch" aria-hidden="true">└</span>
									{:else}
										<span class="dict-toggle-spacer" aria-hidden="true"></span>
									{/if}
									{#if item.isGroup}
										<strong class="dict-label">{item.label}</strong>
									{:else}
										<span class="dict-label">{item.label}</span>
									{/if}
									{#if item.isClassified}<span class="adm-badge adm-badge-warn">涉密</span>{/if}
								</div>
							</td>
							<td class="nowrap">{item.key || '—'}</td>
							<td class="nowrap">{item.value || '—'}</td>
							<td class="nowrap">{item.value2 || '—'}</td>
							<td class="nowrap">{item.orderNumber}</td>
							<td class="nowrap">
								<span class={['adm-badge', !item.disabled && 'adm-badge-ok']}>
									{item.disabled ? '禁用' : '启用'}
								</span>
							</td>
							<td>
								<div class="cell-actions">
									<Button size="small" onclick={() => openEdit(item)}>编辑</Button>
									<form method="POST" action="?/delete" {@attach enhance()}>
										<input type="hidden" name="id" value={item.id} />
										<Popconfirm
											title="确认删除该字典项？"
											description="删除后不可恢复；存在子项时需先删除子项。"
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
			<Empty description={data.keyword ? '未找到匹配的字典项' : '暂无字典项'} />
		</div>
	{/if}
</div>

<Modal
	bind:open={modalOpen}
	class="adm-modal"
	size="md"
	title={editing ? `编辑字典项 #${editing.id}` : '新增字典 / 分组'}
	description={editing ? '修改字典项配置' : '添加新的字典分组或字典项'}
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
			<Field name="parentId" label="父级分组" hint="留空为顶级分组；选择分组则作为该分组下的字典项">
				<Select
					name="parentId"
					options={parentOptions}
					value={model.parentId}
					placeholder="（顶级分组）"
					onchange={(value: string | number | null) =>
						(model.parentId = value === null ? '' : String(value))}
				/>
			</Field>
			<Field name="key" label="分组 key" required hint="同一分组下的字典项共用相同 key">
				<Input name="key" bind:value={model.key} placeholder="如 correction_options" />
			</Field>
			<Field name="label" label="显示名称" required>
				<Input name="label" bind:value={model.label} />
			</Field>
			<Field name="value" label="值 value" hint="分组留空；字典项作为选项值">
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
			<Button htmlType="button" onclick={() => (modalOpen = false)} disabled={submitting}>
				取消
			</Button>
		</div>
	</Form>
</Modal>

<style>
	.dict-name {
		display: flex;
		align-items: center;
		gap: 4px;
		min-width: 160px;
		padding-left: calc(var(--depth, 0) * 20px);
	}

	.dict-toggle {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 20px;
		height: 20px;
		flex: none;
		border-radius: 4px;
		color: var(--ink-soft);
		transition:
			background 0.16s,
			color 0.16s;
	}

	.dict-toggle:hover {
		background: var(--cinnabar-wash);
		color: var(--cinnabar);
	}

	.dict-toggle-spacer,
	.dict-branch {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 20px;
		height: 20px;
		flex: none;
		color: var(--ink-faint);
	}

	.dict-label {
		overflow-wrap: anywhere;
	}
</style>
