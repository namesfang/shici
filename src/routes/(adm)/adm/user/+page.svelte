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
		Pagination,
		Select,
		Switch,
		inject,
		useFormMessage,
		type FormInstance,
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
	const editing = $derived(
		data.items.find((item) => String(item.id) === page.url.searchParams.get('edit')) ?? null
	);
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

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let model = $state<UserModel>(buildModel(untrack(() => editing)));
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
		<h1>用户管理</h1>
		<p>维护 user 表、冻结状态与所属分组；新增留空或重置密码时直接使用系统默认密码哈希</p>
	</div>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>{editing ? `编辑用户 #${editing.id}` : '新增用户'}</span>
		{#if editing}<a href="/adm/user" class="adm-hint">取消编辑</a>{/if}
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
		</div>
	</Form>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>用户列表</span>
		<small>共 {data.total} 人</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<input
				class="field"
				type="search"
				name="keyword"
				value={data.keyword}
				placeholder="搜索账号"
			/>
			<button type="submit" class="adm-btn">筛选</button>
		</div>
	</form>
	<div class="adm-table-wrap">
		<table class="adm-table">
			<thead>
				<tr>
					<th>ID</th><th>账号</th><th>邮箱</th><th>分组</th><th>状态</th><th>收藏</th><th>
						纠错
					</th><th> 注册时间 </th><th> 操作 </th>
				</tr>
			</thead>
			<tbody>
				{#each data.items as item (item.id)}
					<tr>
						<td class="nowrap">#{item.id}</td>
						<td>{item.name}</td>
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
								<a href="/adm/user?edit={item.id}" class="adm-btn adm-btn-sm">编辑</a>
								<form method="POST" action="?/resetPassword" {@attach enhanceAttach}>
									<input type="hidden" name="id" value={item.id} />
									<button type="submit" class="adm-btn adm-btn-sm">重置密码</button>
								</form>
								{#if item.id !== data.currentUserId}
									<form method="POST" action="?/delete" {@attach enhanceAttach}>
										<input type="hidden" name="id" value={item.id} />
										<button type="submit" class="adm-btn adm-btn-danger">删除</button>
									</form>
								{/if}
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
