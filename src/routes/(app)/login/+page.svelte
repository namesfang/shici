<script lang="ts">
	import { untrack } from 'svelte';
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

	interface LoginModel extends FormModel {
		name: string;
		password: string;
	}

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message, { isOk: () => false });
	const message = inject();

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let model = $state<LoginModel>({
		name: untrack(() => form?.name ?? ''),
		password: ''
	});

	const rules: FormRules = {
		name: { required: true, message: '请输入账号' },
		password: { required: true, message: '请输入密码' }
	};

	async function handleSubmit(values: FormModel) {
		if (submitting) return;
		submitting = true;
		try {
			const body = new FormData();
			for (const [key, value] of Object.entries(values)) {
				if (typeof value === 'string') body.set(key, value);
			}
			body.set('redirectTo', data.redirectTo);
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
	<title>登录 · {data.env.TITLE}</title>
</svelte:head>

<div class="container login-wrap">
	<div class="login-card paper-card">
		<h1>登录书房</h1>
		<p class="intro"></p>

		{#if data.enabled}
			<div class="login-form">
				<Form
					bind:this={formRef}
					bind:model
					{rules}
					labelPosition="top"
					scrollToError
					onsubmit={handleSubmit}
				>
					<Field name="name" label="账号">
						<Input
							size="large"
							name="name"
							bind:value={model.name}
							autocomplete="username"
							placeholder="请输入账号"
						/>
					</Field>

					<Field name="password" label="密码">
						<Input
							password
							size="large"
							name="password"
							bind:value={model.password}
							autocomplete="current-password"
							placeholder="请输入密码"
						/>
					</Field>

					<div class="submit-row">
						<Button type="primary" htmlType="submit" size="large" block loading={submitting}>
							登录
						</Button>
					</div>
				</Form>
			</div>
		{:else}
			<p class="notice" role="status">站点已关闭账号登录</p>
		{/if}

		<p class="footnote">
			{#if data.signupEnabled}
				还没有账号？<a href="/signup">注册入册</a> ·
			{/if}
			<a href="/forgot-password">忘记密码</a> · 返回 <a href="/">首页</a> 继续读诗
		</p>
	</div>
</div>

<style>
	.login-wrap {
		display: flex;
		justify-content: center;
		padding: 72px 0 40px;
	}

	.login-card {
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

	.login-card :global(.ui-btn-primary) {
		box-shadow: none;
	}

	.login-card h1 {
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

	.login-form {
		text-align: left;
	}

	.login-form :global(.ui-form-item) {
		margin-bottom: 16px;
	}

	.login-form :global(.ui-form-item-label) {
		font-size: 12px;
		color: var(--ink-soft);
	}

	.notice {
		margin: 0 0 16px;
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
		margin-top: 20px;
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
