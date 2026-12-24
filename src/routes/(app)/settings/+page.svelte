<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import ConfigField from '#lib/components/ConfigField.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let keys = $derived(data.groups.flatMap((g) => g.fields.map((f) => f.key)));
</script>

<svelte:head>
	<title>站点设置 · 中华诗词网</title>
</svelte:head>

<div class="container settings-wrap">
	<header class="settings-head">
		<p class="eyebrow">中华诗词网</p>
		<h1>站点设置</h1>
		<p>按配置元数据渲染；涉密与停用项不会在此展示</p>
	</header>

	{#if form?.message}
		<p class={['flash', !form.message.includes('已') && 'error']}>{form.message}</p>
	{/if}

	{#if data.groups.length === 0}
		<div class="paper-card settings-empty">暂无可展示的配置项</div>
	{:else}
		<form method="POST" action="?/save" {@attach enhanceAttach} class="settings-form">
			<input type="hidden" name="keys" value={JSON.stringify(keys)} />
			{#each data.groups as group (group.id ?? 'top')}
				<section class="paper-card settings-group">
					{#if group.label}
						<header class="group-head">
							<h2>{group.label}</h2>
							{#if group.desc}<p>{group.desc}</p>{/if}
						</header>
					{/if}
					<div class="group-fields">
						{#each group.fields as field (field.id)}
							<ConfigField
								name={`c:${field.key}`}
								label={field.label}
								param={field.param}
								value={field.value}
								options={field.options}
								readonly={!data.canEdit}
							/>
						{/each}
					</div>
				</section>
			{/each}
			{#if data.canEdit}
				<div class="settings-actions">
					<button type="submit" class="btn btn-primary">保存设置</button>
				</div>
			{/if}
		</form>
	{/if}
</div>

<style>
	.settings-wrap {
		padding: 36px 0 64px;
		max-width: 860px;
	}

	.settings-head {
		margin-bottom: 24px;
	}

	.settings-head h1 {
		margin: 6px 0 8px;
		font-size: 28px;
		letter-spacing: 0.08em;
	}

	.settings-head p:last-child {
		margin: 0;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-soft);
	}

	.flash {
		margin-bottom: 18px;
		padding: 10px 14px;
		border-radius: var(--radius);
		font-family: var(--font-sans);
		font-size: 13px;
		background: var(--cinnabar-wash);
		color: var(--cinnabar-deep);
	}

	.flash.error {
		border: 1px solid var(--cinnabar);
	}

	.settings-empty {
		padding: 36px;
		text-align: center;
		font-family: var(--font-sans);
		font-size: 14px;
		color: var(--ink-faint);
	}

	.settings-form {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}

	.settings-group {
		padding: 24px 28px;
	}

	.group-head {
		margin-bottom: 18px;
		padding-bottom: 14px;
		border-bottom: 1px solid var(--line-soft);
	}

	.group-head h2 {
		font-size: 18px;
		letter-spacing: 0.06em;
	}

	.group-head p {
		margin: 6px 0 0;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}

	.group-fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		gap: 20px 24px;
	}

	.settings-actions {
		display: flex;
		justify-content: flex-end;
	}

	@media (max-width: 600px) {
		.settings-wrap {
			padding: 24px 0 48px;
		}

		.settings-group {
			padding: 20px 18px;
		}
	}
</style>
