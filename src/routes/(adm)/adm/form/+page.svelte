<script lang="ts">
	import { Search } from '@lucide/svelte';
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { enhance } from '$app/forms';
	import {
		Button,
		Popconfirm,
		Empty,
		Field,
		Form,
		Input,
		Modal,
		inject,
		useFormMessage,
		type FormModel
	} from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);
	const message = inject();

	interface FormTypeModel extends FormModel {
		name: string;
	}

	function buildModel(item: PageData['items'][number] | null): FormTypeModel {
		return { name: item?.name ?? '' };
	}

	let modalOpen = $state(false);
	let submitting = $state(false);
	let editing = $state<PageData['items'][number] | null>(null);
	let model = $state<FormTypeModel>(buildModel(null));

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
		<h1>诗体管理</h1>
		<p>维护 form 表（五绝、七律、词等），关联诗词的 form_id</p>
	</div>
	<Button type="primary" onclick={openCreate}>新增诗体</Button>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>诗体列表</span>
		<small>共 {data.items.length} 项</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<Input
				name="keyword"
				value={data.keyword}
				placeholder="搜索诗体"
				inputmode="search"
				class="adm-search-input"
			/>
			<Button type="primary" htmlType="submit" ariaLabel="搜索" title="搜索">
				{#snippet icon()}<Search size={15} strokeWidth={1.8} />{/snippet}
			</Button>
		</div>
	</form>
	{#if data.items.length > 0}
		<div class="adm-table-wrap">
			<table class="adm-table">
				<thead>
					<tr><th>ID</th><th>名称</th><th>诗词数</th><th>操作</th></tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td class="nowrap">#{item.id}</td>
							<td>{item.name}</td>
							<td class="nowrap">{item.postCount.toLocaleString('zh-CN')}</td>
							<td>
								<div class="cell-actions">
									<Button size="small" onclick={() => openEdit(item)}>编辑</Button>
									<form method="POST" action="?/delete" {@attach enhance()}>
										<input type="hidden" name="id" value={item.id} />
										<Popconfirm
											title="确认删除该诗体？"
											description="删除后不可恢复；诗体下仍有诗词时无法删除。"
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
			<Empty description={data.keyword ? '未找到匹配的诗体' : '暂无诗体'} />
		</div>
	{/if}
</div>

<Modal
	bind:open={modalOpen}
	class="adm-modal"
	size="sm"
	title={editing ? `编辑诗体 #${editing.id}` : '新增诗体'}
	description={editing ? '修改诗体名称' : '添加新的诗体分类'}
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
			<Field name="name" label="诗体名称" required class="adm-field-full">
				<Input name="name" bind:value={model.name} placeholder="如：五言绝句" />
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
