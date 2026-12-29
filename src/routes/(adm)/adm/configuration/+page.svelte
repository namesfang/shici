<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import Tabs from '#lib/components/ui/Tabs.svelte';
	import ConfigField from '#lib/components/(adm)/ConfigField.svelte';
	import { useFormMessage } from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message);

	let activeKey = $state(untrack(() => data.groups[0]?.key ?? ''));
	let activeGroup = $derived(
		data.groups.find((group) => group.key === activeKey) ?? data.groups[0] ?? null
	);

	const formEls: Record<string, HTMLFormElement> = {};
	const saveTimers: Record<string, ReturnType<typeof setTimeout>> = {};

	function registerForm(key: string) {
		return (node: HTMLFormElement) => {
			formEls[key] = node;
			return () => {
				delete formEls[key];
			};
		};
	}

	async function flushSave(key: string) {
		await tick();
		formEls[key]?.requestSubmit();
	}

	function scheduleSave(key: string) {
		const timer = saveTimers[key];
		if (timer) clearTimeout(timer);
		saveTimers[key] = setTimeout(() => {
			delete saveTimers[key];
			void flushSave(key);
		}, 200);
	}

	function flushPendingSaves() {
		for (const key of Object.keys(saveTimers)) {
			clearTimeout(saveTimers[key]);
			delete saveTimers[key];
			formEls[key]?.requestSubmit();
		}
	}

	const configForm = enhance(({ formElement }) => {
		const secret = formElement.dataset.secret === 'true';
		return async ({ result, update }) => {
			await update({ reset: false });
			if (result.type !== 'success') return;
			const dataObj =
				result.data && typeof result.data === 'object'
					? (result.data as { cleared?: unknown })
					: null;
			if (!secret && dataObj?.cleared !== true) return;
			const input = formElement.querySelector<HTMLInputElement | HTMLTextAreaElement>(
				'input[name="value"], textarea[name="value"]'
			);
			if (input) input.value = '';
		};
	});
</script>

{#snippet groupPanel()}
	{#if activeGroup}
		<div class="config-panel">
			{#if activeGroup.desc}
				<p class="config-group-desc">{activeGroup.desc}</p>
			{/if}
			<div class="config-grid">
				{#each activeGroup.fields as field (field.id)}
					<div class="config-item">
						<form
							method="POST"
							action="?/save"
							class="config-form"
							data-secret={field.hidden ? 'true' : undefined}
							{@attach registerForm(field.key)}
							{@attach configForm}
						>
							<input type="hidden" name="key" value={field.key} />
							<ConfigField
								id={`config-${field.key}`}
								name="value"
								label={field.label}
								param={field.param}
								value={field.value}
								options={field.options}
								classified={field.isClassified}
								onchange={() => {
									// 数值步进可能连续触发，合并提交；其余控件在失焦/选择完成时立即提交
									if (field.param.type === 'number') scheduleSave(field.key);
									else void flushSave(field.key);
								}}
							/>
						</form>
						<div class="config-meta">
							<code>{field.key}</code>
							{#if field.desc}<span>{field.desc}</span>{/if}
							{#if field.hidden}
								<span
									class={['adm-badge', field.hasValue && 'adm-badge-ok']}
									title="该配置不回显，提交后清空输入框"
								>
									{field.hasValue ? '已设置' : '未设置'}
								</span>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</div>
	{/if}
{/snippet}

<div class="adm-page-head">
	<div>
		<h1>系统设置</h1>
		<p>
			按分组维护站点配置；输入完成（失焦）或操作变更后自动保存，标记为不回显的字段提交后清空输入框
		</p>
	</div>
	<span class="adm-hint">共 {data.totalFields} 项</span>
</div>

{#if data.groups.length === 0}
	<div class="adm-card config-empty">暂无配置项</div>
{:else}
	<div class="adm-card config-card">
		<Tabs
			items={data.groups.map((group) => ({
				key: group.key,
				label: group.label,
				children: groupPanel
			}))}
			bind:activeKey
			onchange={flushPendingSaves}
		/>
	</div>
{/if}

<style>
	.config-card {
		padding: 12px 24px 26px;
	}

	.config-empty {
		padding: 36px;
		text-align: center;
		font-family: var(--font-sans);
		font-size: 14px;
		color: var(--ink-faint);
	}

	.config-group-desc {
		margin: 0 0 18px;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-faint);
	}

	.config-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
		gap: 18px 22px;
	}

	.config-item {
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 16px 18px;
		border: 1px solid var(--line-soft);
		border-radius: var(--radius);
		background: var(--paper);
	}

	.config-form {
		margin: 0;
	}

	.config-meta {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 6px 10px;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}

	.config-meta code {
		padding: 1px 6px;
		border-radius: 4px;
		background: var(--paper-deep);
		font-size: 11px;
		color: var(--ink-soft);
	}
</style>
