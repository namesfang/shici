<script lang="ts">
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { enhance } from '$app/forms';
	import { ADMIN_ICON_NAMES, DEFAULT_ADMIN_ICON } from '#lib/components/(adm)/admin-icons.js';
	import AdminIcon from '#lib/components/(adm)/AdminIcon.svelte';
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

	const editingHasChildren = $derived.by(() => {
		const current = editing;
		return current ? data.items.some((item) => item.parentId === current.id) : false;
	});
	const parentOptions = $derived(
		editingHasChildren
			? [{ value: '', label: '（顶级分组）' }]
			: [
					{ value: '', label: '（顶级分组）' },
					...data.items
						.filter((item) => item.isGroup && item.id !== editing?.id)
						.map((item) => ({ value: String(item.id), label: item.label }))
				]
	);
	const iconOptions = ADMIN_ICON_NAMES.map((name) => ({ value: name, label: name }));

	interface MenuModel extends FormModel {
		parentId: string;
		label: string;
		hint: string;
		href: string;
		icon: string;
		orderNumber: number | null;
		isCommon: string;
		disabled: string;
	}

	function toNumber(value: number | string | null | undefined): number | null {
		if (value === null || value === undefined || value === '') return null;
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}

	function optionValue(
		raw: number | string | null | undefined,
		options: { value: string; label: string }[]
	): string {
		const value = raw === null || raw === undefined ? '' : String(raw);
		return options.some((option) => option.value === value) ? value : (options[0]?.value ?? '');
	}

	function buildModel(item: PageData['items'][number] | null): MenuModel {
		return {
			parentId: optionValue(item?.parentId ?? '', parentOptions),
			label: item?.label ?? '',
			hint: item?.hint ?? '',
			href: item?.href ?? '',
			icon: optionValue(item?.icon || DEFAULT_ADMIN_ICON, iconOptions),
			orderNumber: toNumber(item?.orderNumber ?? 99),
			isCommon: item?.isCommon ? '1' : '0',
			disabled: item?.disabled ? '1' : '0'
		};
	}

	let model = $state<MenuModel>(buildModel(null));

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
		<h1>菜单管理</h1>
		<p>维护管理端侧栏导航（menu 表），顶级为分组，下级为菜单项与图标</p>
	</div>
	<Button type="primary" onclick={openCreate}>新增菜单 / 分组</Button>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>菜单列表</span>
		<small>共 {data.items.length} 项</small>
	</div>
	{#if data.items.length > 0}
		<div class="adm-table-wrap">
			<table class="adm-table">
				<thead>
					<tr>
						<th>ID</th><th>名称</th><th>图标</th><th>链接</th><th>排序</th><th>可见性</th><th>
							状态
						</th><th> 操作 </th>
					</tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td class="nowrap">#{item.id}</td>
							<td>
								{#if item.isGroup}
									<strong>{item.label}</strong>
								{:else}
									<span class="adm-hint">└</span>
									{item.label}
								{/if}
							</td>
							<td class="nowrap">
								{#if item.icon}
									<span class="menu-icon"><AdminIcon name={item.icon} /> {item.icon}</span>
								{:else}
									—
								{/if}
							</td>
							<td class="nowrap">{item.href || '—'}</td>
							<td class="nowrap">{item.orderNumber}</td>
							<td class="nowrap">
								{#if item.isGroup}
									—
								{:else}
									{item.isCommon ? '所有登录者' : '仅超管'}
								{/if}
							</td>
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
											title="确认删除该菜单？"
											description="删除后不可恢复；分组下仍有菜单项时需先删除下级。"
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
			<Empty description="暂无菜单" />
		</div>
	{/if}
</div>

<Modal
	bind:open={modalOpen}
	class="adm-modal"
	size="md"
	title={editing ? `编辑菜单 #${editing.id}` : '新增菜单 / 分组'}
	description={editing ? '修改菜单或分组配置' : '添加新的侧栏分组或菜单项'}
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
			<Field name="parentId" label="父级分组" hint="留空为顶级分组；选择分组则作为该分组下的菜单项">
				<Select
					name="parentId"
					options={parentOptions}
					value={model.parentId}
					placeholder="（顶级分组）"
					onchange={(value: string | number | null) =>
						(model.parentId = value === null ? '' : String(value))}
				/>
			</Field>
			<Field name="label" label="名称" required>
				<Input name="label" bind:value={model.label} />
			</Field>
			<Field name="hint" label="分组说明" hint="仅分组展示在标题下">
				<Input name="hint" bind:value={model.hint} placeholder="如 所有登录者可见" />
			</Field>
			<Field name="href" label="链接" hint="菜单项使用，需以 / 开头">
				<Input name="href" bind:value={model.href} placeholder="/adm/xxx" />
			</Field>
			<Field name="icon" label="图标" hint="菜单项使用，对应 AdminIcon 内置图标名">
				<Select
					name="icon"
					options={iconOptions}
					value={model.icon}
					placeholder="请选择图标"
					onchange={(value: string | number | null) =>
						(model.icon = value === null ? '' : String(value))}
				/>
			</Field>
			<Field name="orderNumber" label="排序号">
				<InputNumber
					name="orderNumber"
					value={model.orderNumber}
					ariaLabel="排序号"
					onchange={(value: number | null) => (model.orderNumber = value)}
				/>
			</Field>
			<Field name="isCommon" label="所有登录者可见" hint="否：仅超级管理员可见（仅菜单项生效）">
				<Switch
					name="isCommon"
					checked={model.isCommon === '1'}
					ariaLabel="所有登录者可见"
					onchange={(checked) => (model.isCommon = checked ? '1' : '0')}
				/>
			</Field>
			<Field name="disabled" label="禁用" hint="禁用后不在侧栏展示">
				<Switch
					name="disabled"
					checked={model.disabled === '1'}
					ariaLabel="禁用"
					onchange={(checked) => (model.disabled = checked ? '1' : '0')}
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
	.menu-icon {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}
</style>
