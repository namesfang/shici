<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import { Brand, Button, Input } from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
	<title>登录 · 中华诗词网</title>
</svelte:head>

<div class="container login-wrap">
	<form method="POST" {@attach enhanceAttach} class="login-card paper-card">
		<input type="hidden" name="redirectTo" value={data.redirectTo} />
		<div class="login-seal"><Brand text="印" solid /></div>
		<p class="eyebrow">中华诗词网</p>
		<h1>登录书房</h1>
		<p class="intro">登录后即可进入后管端、收藏喜欢的诗词、提交勘误</p>

		<label class="field-group">
			<span>账号</span>
			<Input
				size="large"
				name="name"
				value={form?.name ?? ''}
				autocomplete="username"
				placeholder="请输入账号"
				required
			/>
		</label>
		<label class="field-group">
			<span>密码</span>
			<Input
				password
				size="large"
				name="password"
				autocomplete="current-password"
				placeholder="请输入密码"
				required
			/>
		</label>

		{#if form?.message}
			<p class="notice" role="alert">{form.message}</p>
		{/if}

		<div class="submit-row">
			<Button type="primary" htmlType="submit" size="large" block>登录</Button>
		</div>
		<p class="footnote">
			还没有账号？<a href="/signup">注册入册</a> · <a href="/forgot-password">忘记密码</a> · 返回
			<a href="/">首页</a> 继续读诗
		</p>
	</form>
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

	.login-seal {
		display: flex;
		justify-content: center;
		margin-bottom: 18px;
	}

	.login-card h1 {
		margin-top: 10px;
		font-size: 1.7rem;
		letter-spacing: 0.12em;
	}

	.intro {
		margin: 8px 0 28px;
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-faint);
	}

	.field-group {
		display: block;
		text-align: left;
		margin-bottom: 16px;
	}

	.field-group span {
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
