<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import { Brand } from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	type FormState = { message?: string; done?: boolean };

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let state = $derived((form ?? {}) as FormState);
</script>

<svelte:head>
	<title>重置密码 · 中华诗词网</title>
</svelte:head>

<div class="container reset-wrap">
	<div class="reset-card paper-card">
		<div class="reset-seal"><Brand text="改" solid /></div>
		<p class="eyebrow">中华诗词网</p>
		<h1>重置密码</h1>

		{#if state.done}
			<p class="notice success" role="status">{state.message}</p>
			<a class="btn btn-primary submit" href="/login">前往登录</a>
		{:else if !data.valid}
			<p class="notice" role="alert">重置链接无效或已过期，请重新申请。</p>
			<a class="btn btn-primary submit" href="/forgot-password">重新找回密码</a>
		{:else}
			<p class="intro">请为账号设置一个新密码，链接仅可使用一次</p>
			<form method="POST" {@attach enhanceAttach}>
				<input type="hidden" name="token" value={data.token} />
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
				{#if state.message}
					<p class="notice" role="alert">{state.message}</p>
				{/if}
				<button class="btn btn-primary submit" type="submit">重置密码</button>
			</form>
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
		width: min(100%, 400px);
		padding: 42px 36px 34px;
		text-align: center;
	}

	.reset-seal {
		display: flex;
		justify-content: center;
		margin-bottom: 18px;
	}

	.reset-card h1 {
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

	.field-group {
		display: block;
		text-align: left;
		margin-bottom: 16px;
	}

	.field-group > span {
		display: block;
		margin-bottom: 6px;
		font-family: var(--font-sans);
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

	.notice.success {
		border-color: var(--line);
		background: var(--paper-raised);
		color: var(--ink-soft);
	}

	.submit {
		display: block;
		width: 100%;
		margin-top: 6px;
		padding: 12px;
		font-size: 15px;
		text-align: center;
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
