<script lang="ts">
	import { Search } from '@lucide/svelte';
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import {
		AutoComplete,
		Button,
		Popconfirm,
		Empty,
		Field,
		Form,
		Input,
		Modal,
		Pagination,
		Textarea,
		inject,
		useFormMessage,
		type AutoCompleteFetcher,
		type AutoCompleteOption,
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

	interface ContentModel extends FormModel {
		postId: number | null;
		postTitle: string;
		content: string;
	}

	function toNumber(value: number | string | null | undefined): number | null {
		if (value === null || value === undefined || value === '') return null;
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	}

	function buildModel(item: PageData['items'][number] | null): ContentModel {
		if (item) {
			return {
				postId: toNumber(item.postId),
				postTitle: item.postTitle,
				content: item.content
			};
		}
		const filterPostId = data.postId > 0 && data.filterPostTitle ? data.postId : null;
		return {
			postId: filterPostId,
			postTitle: filterPostId ? data.filterPostTitle : '',
			content: ''
		};
	}

	let modalOpen = $state(false);
	let submitting = $state(false);
	let editing = $state<PageData['items'][number] | null>(null);
	let model = $state<ContentModel>(buildModel(null));

	const batchLines = $derived(
		editing
			? []
			: model.content
					.split(/\r?\n/)
					.map((line) => line.trim())
					.filter((line) => line.length > 0)
	);

	const fetchPostOptions: AutoCompleteFetcher = async (keyword, { signal }) => {
		const response = await fetch(`/adm/content/posts?keyword=${encodeURIComponent(keyword)}`, {
			cache: 'no-store',
			signal
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const rows = (await response.json()) as { id: number; title: string; author?: string }[];
		return rows.map((row) => ({
			value: row.id,
			label: row.title,
			description: row.author ? `${row.author} · #${row.id}` : `#${row.id}`
		}));
	};

	function handlePostSearch() {
		model.postId = null;
	}

	function handleSelectPost(option: AutoCompleteOption) {
		const postId = Number(option.value);
		if (!Number.isInteger(postId) || postId < 1) return;
		model.postId = postId;
		model.postTitle = option.label;
	}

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
		<h1>内容管理</h1>
		<p>维护 content 表（诗句行）；当前全库共 {data.contentTotal.toLocaleString('zh-CN')} 行</p>
	</div>
	<Button type="primary" onclick={openCreate}>新增诗句</Button>
</div>

<div class="adm-card">
	<div class="adm-card-title">
		<span>诗句列表</span>
		<small>按 id 排序（决定诗句顺序）</small>
	</div>
	<form method="GET" class="adm-toolbar">
		<div class="adm-search">
			<Input
				name="keyword"
				value={data.keyword}
				placeholder="搜索诗句"
				inputmode="search"
				class="adm-search-input"
			/>
			<Input
				name="postId"
				value={data.postId ? String(data.postId) : ''}
				placeholder="按诗词 ID 筛选"
				inputmode="numeric"
				class="adm-search-input"
			/>
			<Button type="primary" htmlType="submit" ariaLabel="筛选" title="筛选">
				{#snippet icon()}<Search size={15} strokeWidth={1.8} />{/snippet}
			</Button>
			{#if data.keyword || data.postId}
				<Button href="/adm/content">清除</Button>
			{/if}
		</div>
	</form>
	{#if data.items.length > 0}
		<div class="adm-table-wrap">
			<table class="adm-table">
				<thead>
					<tr><th>ID</th><th>诗词</th><th>诗句</th><th>操作</th></tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td class="nowrap">#{item.id}</td>
							<td class="nowrap">#{item.postId} · {item.postTitle}</td>
							<td>{item.content}</td>
							<td>
								<div class="cell-actions">
									<Button size="small" onclick={() => openEdit(item)}>编辑</Button>
									<form method="POST" action="?/delete" {@attach enhance()}>
										<input type="hidden" name="id" value={item.id} />
										<Popconfirm
											title="确认删除该诗句？"
											description="删除后不可恢复；被名句引用时无法删除。"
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
			<Empty description={data.keyword || data.postId ? '未找到匹配的诗句' : '暂无诗句'} />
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
	title={editing ? `编辑诗句 #${editing.id}` : '新增诗句'}
	description={editing ? '修改诗句所属诗词与文本内容' : '为指定诗词批量添加诗句（每行一条）'}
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
			<Field
				name="postTitle"
				label="诗词"
				required
				hint="输入标题、诗人名称或 ID 搜索并选择一首诗词"
			>
				<AutoComplete
					bind:value={model.postTitle}
					fetchOptions={fetchPostOptions}
					onSelect={handleSelectPost}
					onSearch={handlePostSearch}
					placeholder="输入诗词标题、诗人名称或 ID 搜索…"
					ariaLabel="搜索诗词"
				/>
			</Field>
			<Field
				name="content"
				label="诗句内容"
				required
				class="adm-field-full"
				hint={editing
					? '编辑时仅可修改单条诗句'
					: `每行一条诗句，空行会被忽略；将批量添加 ${batchLines.length} 条`}
			>
				<Textarea
					name="content"
					bind:value={model.content}
					rows={editing ? 3 : 6}
					autoSize={{ minRows: editing ? 3 : 6, maxRows: 14 }}
					placeholder={editing
						? '如：床前明月光，'
						: '每行一条诗句，例如：\n床前明月光，\n疑是地上霜。'}
					ariaLabel="诗句内容"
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
