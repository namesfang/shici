<script lang="ts">
	import { applyAction, deserialize } from '$app/forms';
	import {
		Button,
		Field,
		Form,
		Input,
		inject,
		useFormMessage,
		type FormInstance,
		type FormModel,
		type FormRules
	} from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	interface ForgotModel extends FormModel {
		email: string;
	}

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.requestMessage, { isOk: () => false });
	const message = inject();

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let model = $state<ForgotModel>({ email: '' });

	const rules: FormRules = {
		email: [
			{ required: true, message: '请输入注册邮箱' },
			{ type: 'email', message: '请输入正确的邮箱地址' },
			{ max: 254, message: '邮箱长度不能超过 254 个字符' }
		]
	};

	async function handleSubmit(values: FormModel) {
		if (submitting) return;
		submitting = true;
		try {
			const body = new FormData();
			for (const [key, value] of Object.entries(values)) {
				if (typeof value === 'string') body.set(key, value);
			}
			const response = await fetch('?/request', {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			await applyAction(result);
			if (result.type === 'failure') formRef?.clearValidate();
		} catch {
			message.fail('网络异常，请稍后重试');
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>找回密码 · {data.env.TITLE}</title>
</svelte:head>

<div class="container forgot-wrap">
	<div class="forgot-card paper-card">
		<h1>找回密码</h1>
		<p class="intro">通过注册时填写的邮箱重置账号密码</p>

		<div class="forgot-form">
			<Form
				bind:this={formRef}
				bind:model
				{rules}
				labelPosition="top"
				scrollToError
				onsubmit={handleSubmit}
			>
				<Field name="email" label="注册邮箱">
					<Input
						size="large"
						name="email"
						bind:value={model.email}
						autocomplete="email"
						inputmode="email"
						maxlength={254}
						placeholder="请输入注册时填写的邮箱"
					/>
				</Field>

				<div class="submit-row">
					<Button type="primary" htmlType="submit" size="large" block loading={submitting}>
						发送重置邮件
					</Button>
				</div>
			</Form>
		</div>

		<p class="footnote">
			想起密码了？<a href="/login">前往登录</a> · 返回 <a href="/">首页</a> 继续读诗
		</p>
	</div>
</div>

<style>
	.forgot-wrap {
		display: flex;
		justify-content: center;
		padding: 56px 0 40px;
	}

	.forgot-card {
		--ui-color-primary: var(--cinnabar);
		--ui-color-primary-hover: var(--cinnabar-deep);
		--ui-color-primary-bg: var(--cinnabar-glow);
		--ui-color-error: var(--cinnabar);
		--ui-color-error-hover: var(--cinnabar-deep);
		--ui-color-error-bg: var(--cinnabar-glow);
		--ui-color-text: var(--ink);
		--ui-color-text-secondary: var(--ink-soft);
		--ui-color-text-tertiary: var(--ink-faint);
		--ui-color-text-inverse: var(--ink-inverse);
		--ui-color-bg: var(--paper-raised);
		--ui-color-bg-hover: var(--cinnabar-wash);
		--ui-color-border: var(--line);
		--ui-radius: var(--radius);
		--ui-font: var(--font-sans);
		--ui-font-size: 15px;
		--ui-control-height-lg: 44px;

		width: min(100%, 440px);
		padding: 40px 36px 32px;
		text-align: center;
	}

	.forgot-card :global(.ui-btn-primary) {
		box-shadow: none;
	}

	.forgot-card h1 {
		margin-top: 0;
		font-size: 1.7rem;
		letter-spacing: 0.12em;
	}

	.intro {
		margin: 8px 0 24px;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-faint);
	}

	.forgot-form {
		text-align: left;
	}

	.forgot-form :global(.ui-form-item) {
		margin-bottom: 14px;
	}

	.forgot-form :global(.ui-form-item-label) {
		font-size: 12px;
		color: var(--ink-soft);
	}

	.submit-row {
		margin-top: 4px;
	}

	.footnote {
		margin-top: 22px;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}

	.footnote a {
		color: var(--cinnabar);
	}
</style>
