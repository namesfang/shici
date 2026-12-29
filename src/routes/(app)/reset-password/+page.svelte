<script lang="ts">
	import { applyAction, deserialize } from '$app/forms';
	import {
		Button,
		Field,
		Form,
		Input,
		inject,
		type FormInstance,
		type FormModel,
		type FormRules
	} from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	type FormState = { message?: string; done?: boolean };

	interface ResetModel extends FormModel {
		password: string;
		confirmPassword: string;
	}

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const message = inject();
	let status = $derived((form ?? {}) as FormState);

	$effect(() => {
		if (!status.message) return;
		if (status.done) message.ok(status.message);
		else message.fail(status.message);
	});

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let model = $state<ResetModel>({ password: '', confirmPassword: '' });

	const rules: FormRules = {
		password: { required: true, message: '请输入新密码' },
		confirmPassword: [
			{ required: true, message: '请再次输入新密码' },
			{
				validator: (value, ctx) => (value === ctx.model.password ? true : '两次输入的密码不一致')
			}
		]
	};

	function handleValuesChange(values: FormModel, name: string) {
		if (name !== 'password') return;
		if (typeof values.confirmPassword === 'string' && values.confirmPassword !== '') {
			void formRef?.validateField('confirmPassword');
		}
	}

	async function handleSubmit(values: FormModel) {
		if (submitting) return;
		submitting = true;
		try {
			const body = new FormData();
			for (const [key, value] of Object.entries(values)) {
				if (typeof value === 'string') body.set(key, value);
			}
			body.set('token', data.token);
			const response = await fetch('?', {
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
	<title>重置密码 · {data.env.TITLE}</title>
</svelte:head>

<div class="container reset-wrap">
	<div class="reset-card paper-card">
		<h1>重置密码</h1>

		{#if status.done}
			<div class="submit-row">
				<Button type="primary" size="large" block href="/login">前往登录</Button>
			</div>
		{:else if !data.valid}
			<p class="notice" role="alert">重置链接无效或已过期，请重新申请。</p>
			<div class="submit-row">
				<Button type="primary" size="large" block href="/forgot-password">重新找回密码</Button>
			</div>
		{:else}
			<p class="intro">请为账号设置一个新密码，链接仅可使用一次</p>
			<div class="reset-form">
				<Form
					bind:this={formRef}
					bind:model
					{rules}
					labelPosition="top"
					scrollToError
					onsubmit={handleSubmit}
					onvalueschange={handleValuesChange}
				>
					<Field name="password" label="新密码">
						<Input
							password
							size="large"
							name="password"
							bind:value={model.password}
							autocomplete="new-password"
							placeholder="请输入新密码"
						/>
					</Field>

					<Field name="confirmPassword" label="确认新密码">
						<Input
							password
							size="large"
							name="confirmPassword"
							bind:value={model.confirmPassword}
							autocomplete="new-password"
							placeholder="请再次输入新密码"
						/>
					</Field>

					<div class="submit-row">
						<Button type="primary" htmlType="submit" size="large" block loading={submitting}>
							重置密码
						</Button>
					</div>
				</Form>
			</div>
		{/if}

		<p class="footnote">
			返回 <a href="/login">登录</a> · <a href="/">首页</a>
		</p>
	</div>
</div>

<style>
	.reset-wrap {
		display: flex;
		justify-content: center;
		padding: 72px 0 40px;
	}

	.reset-card {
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

		width: min(100%, 400px);
		padding: 42px 36px 34px;
		text-align: center;
	}

	.reset-card :global(.ui-btn-primary) {
		box-shadow: none;
	}

	.reset-card h1 {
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

	.reset-form {
		text-align: left;
	}

	.reset-form :global(.ui-form-item) {
		margin-bottom: 16px;
	}

	.reset-form :global(.ui-form-item-label) {
		font-size: 12px;
		color: var(--ink-soft);
	}

	.notice {
		margin: 16px 0;
		padding: 10px 12px;
		border: 1px solid var(--cinnabar);
		border-radius: var(--radius);
		background: var(--cinnabar-wash);
		color: var(--cinnabar-deep);
		font-family: var(--font-sans);
		font-size: 12px;
		line-height: 1.7;
		text-align: left;
	}

	.submit-row {
		margin-top: 6px;
	}

	.footnote {
		margin-top: 20px;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}

	.footnote a {
		color: var(--cinnabar);
	}
</style>
