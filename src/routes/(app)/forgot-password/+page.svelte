<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import { Brand } from '#lib/components/ui';
	import type { ActionData } from './$types';

	type FormState = {
		email?: string;
		requestMessage?: string;
		requestOk?: boolean;
		resetMessage?: string;
		resetEmail?: string;
		resetCode?: string;
		resetDone?: boolean;
	};

	let { form }: { form: ActionData } = $props();
	let state = $derived((form ?? {}) as FormState);
	let sentEmail = $derived(state.email ?? state.resetEmail ?? '');
</script>

<svelte:head>
	<title>找回密码 · 中华诗词网</title>
</svelte:head>

<div class="container forgot-wrap">
	<div class="forgot-card paper-card">
		<div class="forgot-seal"><Brand text="寻" solid /></div>
		<p class="eyebrow">中华诗词网</p>
		<h1>找回密码</h1>
		<p class="intro">通过注册时填写的邮箱重置账号密码</p>

		{#if state.resetDone}
			<p class="notice success" role="status">{state.resetMessage}</p>
			<a class="btn btn-primary submit" href="/login">前往登录</a>
		{:else}
			<section class="panel">
				<h2>发送重置邮件</h2>
				<form method="POST" action="?/request" {@attach enhanceAttach}>
					<label class="field-group">
						<span>注册邮箱</span>
						<input
							class="field"
							type="email"
							name="email"
							value={state.email ?? ''}
							autocomplete="email"
							inputmode="email"
							maxlength="254"
							placeholder="请输入注册时填写的邮箱"
							required
						/>
					</label>
					<button class="btn btn-primary block-btn" type="submit">发送重置邮件</button>
				</form>
				{#if state.requestMessage}
					<p class={['notice', state.requestOk && 'success']} role="status">
						{state.requestMessage}
					</p>
				{/if}
			</section>

			<div class="divider"><span>或使用邮件中的 6 位验证码直接重置</span></div>

			<section class="panel">
				<h2>验证码重置密码</h2>
				<form method="POST" action="?/reset" {@attach enhanceAttach}>
					<label class="field-group">
						<span>注册邮箱</span>
						<input
							class="field"
							type="email"
							name="email"
							value={sentEmail}
							autocomplete="email"
							inputmode="email"
							maxlength="254"
							placeholder="请输入注册时填写的邮箱"
							required
						/>
					</label>
					<label class="field-group">
						<span>6 位验证码</span>
						<input
							class="field code-field"
							type="text"
							name="code"
							value={state.resetCode ?? ''}
							autocomplete="one-time-code"
							inputmode="numeric"
							maxlength="6"
							placeholder="请输入邮件中的 6 位数字"
							required
						/>
					</label>
					<label class="field-group">
						<span>新密码</span>
						<input
							class="field"
							type="password"
							name="password"
							autocomplete="new-password"
							placeholder="6–72 位"
							required
						/>
					</label>
					<label class="field-group">
						<span>确认新密码</span>
						<input
							class="field"
							type="password"
							name="confirmPassword"
							autocomplete="new-password"
							placeholder="请再次输入新密码"
							required
						/>
					</label>
					<button class="btn btn-primary block-btn" type="submit">重置密码</button>
				</form>
				{#if state.resetMessage && !state.resetDone}
					<p class="notice" role="alert">{state.resetMessage}</p>
				{/if}
			</section>
		{/if}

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
		width: min(100%, 440px);
		padding: 40px 36px 32px;
		text-align: center;
	}

	.forgot-seal {
		display: flex;
		justify-content: center;
		margin-bottom: 18px;
	}

	.forgot-card h1 {
		margin-top: 10px;
		font-size: 1.7rem;
		letter-spacing: 0.12em;
	}

	.intro {
		margin: 8px 0 24px;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-faint);
	}

	.panel {
		text-align: left;
	}

	.panel h2 {
		margin: 0 0 12px;
		font-family: var(--font-sans);
		font-size: 13px;
		font-weight: 600;
		letter-spacing: 0.06em;
		color: var(--ink-soft);
	}

	.divider {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 22px 0;
		font-family: var(--font-sans);
		font-size: 11px;
		color: var(--ink-faint);
	}

	.divider::before,
	.divider::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--line);
	}

	.field-group {
		display: block;
		text-align: left;
		margin-bottom: 14px;
	}

	.field-group > span {
		display: block;
		margin-bottom: 6px;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-soft);
	}

	.code-field {
		letter-spacing: 0.35em;
		font-variant-numeric: tabular-nums;
	}

	.block-btn {
		width: 100%;
		margin-top: 4px;
		padding: 11px;
		font-size: 14px;
		text-align: center;
	}

	.notice {
		margin: 12px 0 0;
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

	.notice.success {
		border-color: var(--line);
		background: var(--paper-raised);
		color: var(--ink-soft);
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
