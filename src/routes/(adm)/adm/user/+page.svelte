<script lang="ts">
	import { Search } from '@lucide/svelte';
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import {
		Button,
		Popconfirm,
		Empty,
		Field,
		Form,
		Input,
		Modal,
		Pagination,
		Select,
		Switch,
		inject,
		useFormMessage,
		type FormModel
	} from '#lib/components/ui';
	import { formatDate } from '#lib/format.js';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message, {
		isOk: (text) => text.includes('已') || text.includes('密码已重置')
	});
	const message = inject();

	function pagerHref(target: number): string {
		const url = new URL(page.url.href);
		url.searchParams.set('page', String(target));
		return `${url.pathname}${url.search}`;
	}

	let modalOpen = $state(false);
	let submitting = $state(false);
	let editing = $state<PageData['items'][number] | null>(null);

	const groupOptions = $derived([
		{ value: '', label: '（未分组）' },
		...data.groups.map((g) => ({ value: String(g.id), label: g.name }))
	]);

	interface UserModel extends FormModel {
		name: string;
		email: string;
		password: string;
		groupId: string;
		disabled: string;
	}

	function optionValue(raw: number | string | null | undefined): string {
		const value = raw === null || raw === undefined ? '' : String(raw);
		return groupOptions.some((option) => option.value === value)
			? value
			: (groupOptions[0]?.value ?? '');
	}

	function buildModel(item: PageData['items'][number] | null): UserModel {
		return {
			name: item?.name ?? '',
			email: item?.email ?? '',
			password: '',
			groupId: optionValue(item?.groupId),
			disabled: item?.disabled ? '1' : '0'
		};
	}

	let model = $state<UserModel>(buildModel(null));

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
		<h1>用户管理</h1>
		<p>维护 user 表、冻结状态与所属分组；新增留空或重置密码时直接使用系统默认密码哈希</p>
	</div>
	<Button type="primary" onclick={openCreate}>新增用户</Button>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>用户列表</span>
		<small>共 {data.total} 人</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<Input
				name="keyword"
				value={data.keyword}
				placeholder="搜索账号"
				inputmode="search"
				class="adm-search-input"
			/>
			<Button type="primary" htmlType="submit" ariaLabel="筛选" title="筛选">
				{#snippet icon()}<Search size={15} strokeWidth={1.8} />{/snippet}
			</Button>
			{#if data.keyword}
				<Button href="/adm/user">清除</Button>
			{/if}
		</div>
	</form>
	{#if data.items.length > 0}
		<div class="adm-table-wrap">
			<table class="adm-table">
				<thead>
					<tr>
						<th>ID</th><th>账号</th><th>昵称</th><th>邮箱</th><th>分组</th><th>状态</th><th>
							收藏
						</th><th>纠错</th><th>注册时间</th><th>操作</th>
					</tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td class="nowrap">#{item.id}</td>
							<td>{item.name}</td>
							<td>{item.nick || '—'}</td>
							<td>{item.email || '—'}</td>
							<td class="nowrap">{item.groupName}</td>
							<td>
								<span
									class={[
										'adm-badge',
										!item.disabled && 'adm-badge-ok',
										item.disabled && 'adm-badge-warn'
									]}
								>
									{item.disabled ? '已冻结' : '正常'}
								</span>
							</td>
							<td class="nowrap">{item.favoriteCount}</td>
							<td class="nowrap">{item.correctionCount}</td>
							<td class="nowrap">{formatDate(item.createdAt)}</td>
							<td>
								<div class="cell-actions">
									<Button size="small" onclick={() => openEdit(item)}>编辑</Button>
									<form method="POST" action="?/resetPassword" {@attach enhance()}>
										<input type="hidden" name="id" value={item.id} />
										<Popconfirm
											title="确认重置该用户密码？"
											description="重置后原密码立即失效，新密码将按系统设置生成，请及时告知用户并妥善保管。"
											okText="重置"
											danger
										>
											<Button htmlType="submit" size="small">重置密码</Button>
										</Popconfirm>
									</form>
									{#if item.id !== data.currentUserId}
										<form method="POST" action="?/delete" {@attach enhance()}>
											<input type="hidden" name="id" value={item.id} />
											<Popconfirm
												title="确认删除该用户？"
												description="删除后不可恢复；该用户的关联数据将一并删除。"
												okText="删除"
												danger
											>
												<Button htmlType="submit" type="text" size="small" danger>删除</Button>
											</Popconfirm>
										</form>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<div class="adm-empty">
			<Empty description={data.keyword ? '未找到匹配的用户' : '暂无用户'} />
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
	title={editing ? `编辑用户 #${editing.id}` : '新增用户'}
	description={editing ? '修改用户资料与状态' : '创建新的用户账号'}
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
			<Field name="name" label="账号" required>
				<Input name="name" bind:value={model.name} />
			</Field>
			<Field name="email" label="邮箱" hint="选填；填写后可用于找回密码与接收注册通知">
				<Input name="email" bind:value={model.email} placeholder="用于密码找回" />
			</Field>
			<Field name="password" label={editing ? '重设密码（留空不改）' : '密码（留空使用默认密码）'}>
				<Input name="password" bind:value={model.password} />
			</Field>
			<Field name="groupId" label="所属分组">
				<Select
					name="groupId"
					options={groupOptions}
					value={model.groupId}
					placeholder="（未分组）"
					onchange={(value: string | number | null) =>
						(model.groupId = value === null ? '' : String(value))}
				/>
			</Field>
			<Field name="disabled" label="冻结账号">
				<Switch
					name="disabled"
					checked={model.disabled === '1'}
					ariaLabel="冻结账号"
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
