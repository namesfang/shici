<script lang="ts">
	import { applyAction, deserialize } from '$app/forms';
	import { X } from '@lucide/svelte';
	import {
		Button,
		Field,
		Form,
		Select,
		inject,
		type FormModel,
		type FormRules,
		type SelectOption
	} from '#lib/components/ui';

	interface CorrectionModel extends FormModel {
		type: string;
		content: string;
	}

	let {
		open = $bindable(false),
		title,
		author = ''
	}: {
		open?: boolean;
		title: string;
		author?: string;
	} = $props();

	const message = inject();
	let submitting = $state(false);
	let model = $state<CorrectionModel>({ type: '2', content: '' });

	const typeOptions: SelectOption[] = [
		{ value: '2', label: '诗词内容' },
		{ value: '1', label: '诗人简介' }
	];

	const rules: FormRules = {
		type: { required: true, message: '请选择纠错类型' },
		content: [
			{ required: true, message: '请填写问题描述' },
			{ max: 2000, message: '问题描述不能超过 2000 字' }
		]
	};

	function close() {
		open = false;
	}

	$effect(() => {
		if (!open) return;
		model.type = '2';
		model.content = '';
	});

	async function handleSubmit(values: FormModel) {
		if (submitting) return;
		submitting = true;
		try {
			const body = new FormData();
			for (const [key, value] of Object.entries(values)) {
				if (typeof value === 'string') body.set(key, value);
			}
			const response = await fetch('?/correction', {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			await applyAction(result);
			if (result.type === 'success') {
				const msg = typeof result.data?.message === 'string' ? result.data.message : '';
				open = false;
				message.ok(msg || '纠错已提交，等待管理员处理');
			} else if (result.type === 'failure') {
				const msg = typeof result.data?.message === 'string' ? result.data.message : '';
				message.fail(msg || '提交失败，请稍后重试');
			} else {
				message.fail('提交失败，请稍后重试');
			}
		} catch {
			message.fail('网络异常，请稍后重试');
		} finally {
			submitting = false;
		}
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && open) close();
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#if open}
	<div class="modal-layer">
		<button type="button" class="modal-backdrop" aria-label="关闭纠错弹窗" onclick={close}></button>
		<div
			class="correction-modal paper-card"
			role="dialog"
			aria-modal="true"
			aria-labelledby="correction-title"
		>
			<div class="modal-head">
				<div>
					<p class="eyebrow">勘误</p>
					<h2 id="correction-title">提交纠错</h2>
				</div>
				<button type="button" class="modal-close" aria-label="关闭" onclick={close}>
					<X size={18} strokeWidth={1.7} />
				</button>
			</div>
			<p class="modal-sub">《{title}》 · {author}</p>

			<div class="correction-form">
				<Form bind:model {rules} labelPosition="top" onsubmit={handleSubmit}>
					<Field name="type" label="纠错类型">
						<Select
							bind:value={model.type}
							options={typeOptions}
							name="type"
							ariaLabel="纠错类型"
						/>
					</Field>
					<Field name="content" label="问题描述" hint="最多 2000 字">
						<textarea
							class="correction-textarea"
							name="content"
							rows="5"
							maxlength={2000}
							placeholder="请写明具体错字、缺句或修正建议"
							bind:value={model.content}></textarea>
					</Field>
					<div class="modal-actions">
						<Button shape="round" htmlType="button" onclick={close}>取消</Button>
						<Button shape="round" type="primary" htmlType="submit" loading={submitting}>
							提交纠错
						</Button>
					</div>
				</Form>
			</div>
		</div>
	</div>
{/if}

<style>
	.modal-layer {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: grid;
		place-items: center;
		padding: 20px;
	}

	.modal-backdrop {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		background: rgba(20, 17, 14, 0.52);
		cursor: default;
	}

	.correction-modal {
		--ui-color-primary: var(--cinnabar);
		--ui-color-primary-hover: var(--cinnabar-deep);
		--ui-color-primary-bg: var(--cinnabar-wash);
		--ui-color-error: var(--cinnabar);
		--ui-color-error-hover: var(--cinnabar-deep);
		--ui-color-error-bg: var(--cinnabar-wash);
		--ui-color-text: var(--ink);
		--ui-color-text-secondary: var(--ink-soft);
		--ui-color-text-tertiary: var(--ink-faint);
		--ui-color-text-inverse: var(--ink-inverse);
		--ui-color-bg: var(--paper-raised);
		--ui-color-bg-hover: var(--cinnabar-wash);
		--ui-color-border: var(--line);
		--ui-color-fill: var(--paper);
		--ui-color-split: var(--line-soft);
		--ui-radius: var(--radius);
		--ui-font: var(--font-sans);
		--ui-font-size: 13px;

		position: relative;
		width: min(100%, 520px);
		max-height: calc(100vh - 40px);
		padding: 26px 28px 24px;
		overflow-y: auto;
		box-shadow: var(--shadow-md);
	}

	.correction-modal:hover {
		box-shadow: var(--shadow-md);
	}

	.modal-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
	}

	.modal-head h2 {
		margin-top: 6px;
		font-size: 1.35rem;
		letter-spacing: 0.08em;
	}

	.modal-close {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 34px;
		height: 34px;
		border: 1px solid transparent;
		border-radius: var(--radius);
		color: var(--ink-soft);
		transition: all 0.2s;
	}

	.modal-close:hover {
		border-color: var(--line);
		background: var(--cinnabar-wash);
		color: var(--cinnabar);
	}

	.modal-sub {
		margin-top: 8px;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-faint);
	}

	.correction-form {
		margin-top: 18px;
	}

	.correction-textarea {
		display: block;
		width: 100%;
		min-height: 118px;
		padding: 8px 11px;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		color: var(--ui-color-text);
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		line-height: 1.7;
		resize: vertical;
		transition:
			border-color var(--ui-motion),
			box-shadow var(--ui-motion);
	}

	.correction-textarea::placeholder {
		color: var(--ui-color-text-tertiary);
	}

	.correction-textarea:hover {
		border-color: var(--ui-color-primary-hover);
	}

	.correction-textarea:focus {
		outline: none;
		border-color: var(--ui-color-primary);
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.correction-textarea:global([aria-invalid='true']) {
		border-color: var(--ui-color-error);
	}

	.correction-textarea:global([aria-invalid='true']):focus {
		border-color: var(--ui-color-error-hover);
		box-shadow: 0 0 0 2px var(--ui-color-error-bg);
	}

	.modal-actions {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
	}

	@media (max-width: 600px) {
		.correction-modal {
			padding: 22px 20px 20px;
		}
	}
</style>
