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

	type Challenge = { svg: string; token: string };

	interface SignupModel extends FormModel {
		name: string;
		email: string;
		password: string;
		captcha: string;
	}

	const USERNAME_PATTERN = /^[\w\u4e00-\u9fa5.-]{2,32}$/;

	let { data, form }: { data: PageData; form: ActionData } = $props();
	useFormMessage(() => form?.message, { isOk: () => false });
	const message = inject();

	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);
	let current = $state<Challenge | null>(null);
	let model = $state<SignupModel>({
		name: untrack(() => form?.name ?? ''),
		email: untrack(() => form?.email ?? ''),
		password: '',
		captcha: ''
	});

	let requireCaptcha = $derived(data.requireCaptcha || form?.requireCaptcha === true);
	let challenge = $derived<Challenge | null>(current ?? form?.captcha ?? data.captcha ?? null);

	let rules = $derived<FormRules>({
		name: [
			{ required: true, message: '请输入账号' },
			{ pattern: USERNAME_PATTERN, message: '账号需为 2–32 位中英文、数字、下划线、点或连字符' }
		],
		email: [
			{ type: 'email', message: '邮箱格式不正确' },
			{ max: 254, message: '邮箱长度不能超过 254 个字符' }
		],
		password: { required: true, message: '请输入密码' },
		...(requireCaptcha
			? {
					captcha: [
						{ required: true, message: '请输入验证码' },
						{ len: 4, message: '验证码为 4 位字符' }
					]
				}
			: {})
	});

	async function refreshCaptcha() {
		try {
			const res = await fetch('/signup/captcha', { cache: 'no-store' });
			if (res.ok) current = (await res.json()) as Challenge;
		} catch {
			// 网络异常时保留当前验证码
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
			body.set('captchaToken', challenge?.token ?? '');
			const response = await fetch('?', {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			await applyAction(result);
			if (result.type === 'failure') {
				// 失败后服务端会下发新验证码，清除手动刷新的旧挑战与已输入的验证码
				current = null;
				model.captcha = '';
				formRef?.clearValidate();
			}
		} catch {
			message.fail('网络异常，请稍后重试');
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>注册 · {data.env.TITLE}</title>
</svelte:head>

<div class="container signup-wrap">
	<div class="signup-card paper-card">
		<h1>登记入册</h1>
		<p class="intro"></p>

		{#if data.enabled}
			<div class="signup-form">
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
							placeholder="2–32 位中英文、数字"
						/>
					</Field>

					<Field name="email" label="邮箱" hint="选填，填写后将收到注册通知，也可用于找回密码">
						<Input
							size="large"
							name="email"
							bind:value={model.email}
							autocomplete="email"
							inputmode="email"
							maxlength={254}
							placeholder="用于密码找回"
						/>
					</Field>

					<Field name="password" label="密码">
						<Input
							password
							size="large"
							name="password"
							bind:value={model.password}
							autocomplete="new-password"
							placeholder="请输入密码"
						/>
					</Field>

					{#if requireCaptcha && challenge}
						<Field name="captcha" label="验证码" hint="点击图片可更换，验证码 10 分钟内有效">
							<div class="captcha-row">
								<Input
									size="large"
									name="captcha"
									bind:value={model.captcha}
									autocomplete="off"
									maxlength={4}
									placeholder="请输入图中字符"
								/>
								<button type="button" class="captcha-img" onclick={refreshCaptcha} title="换一张">
									<img src={challenge.svg} alt="图形验证码" width="140" height="52" />
								</button>
							</div>
						</Field>
					{/if}

					<div class="submit-row">
						<Button type="primary" size="large" block htmlType="submit" loading={submitting}>
							注册
						</Button>
					</div>
				</Form>
			</div>
		{:else}
			<p class="notice" role="status">站点已关闭账号注册</p>
		{/if}

		<p class="footnote">
			{#if data.loginEnabled}
				已有账号？<a href="/login">前往登录</a> ·
			{/if}
			返回 <a href="/">首页</a> 继续读诗
		</p>
	</div>
</div>

<style>
	.signup-wrap {
		display: flex;
		justify-content: center;
		padding: 72px 0 40px;
	}

	.signup-card {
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

	.signup-card :global(.ui-btn-primary) {
		box-shadow: none;
	}

	.signup-card h1 {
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

	.signup-form {
		text-align: left;
	}

	.signup-form :global(.ui-form-item) {
		margin-bottom: 16px;
	}

	.signup-form :global(.ui-form-item-label) {
		font-size: 12px;
		color: var(--ink-soft);
	}

	.captcha-row {
		display: flex;
		gap: 10px;
		align-items: center;
	}

	.captcha-row :global(.ui-input-wrap) {
		flex: 1;
		min-width: 0;
	}

	.captcha-row :global(.ui-input-wrap input) {
		text-transform: uppercase;
	}

	.captcha-img {
		flex: none;
		padding: 0;
		line-height: 0;
		background: none;
		border: 0;
		cursor: pointer;
	}

	.captcha-img img {
		display: block;
		width: auto;
		height: 44px;
		box-sizing: border-box;
		border: 1px solid var(--line);
		border-radius: var(--radius);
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
