<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import { Brand } from '#lib/components/ui';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
	<title>站点初始化 · 中华诗词网</title>
</svelte:head>

<div class="container init-wrap">
	<form method="POST" {@attach enhanceAttach} class="init-card paper-card">
		<div class="init-seal"><Brand text="启" solid /></div>
		<p class="eyebrow">中华诗词网</p>
		<h1>初始化站点</h1>
		<p class="intro">当前尚无用户，创建首位超级管理员后即可进入后管端</p>

		<label class="field-group">
			<span>管理员账号</span>
			<input
				class="field"
				type="text"
				name="name"
				value={form?.name ?? ''}
				autocomplete="username"
				placeholder="2–32 位中英文、数字"
				required
			/>
		</label>
		<label class="field-group">
			<span>密码</span>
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
			<span>确认密码</span>
			<input
				class="field"
				type="password"
				name="confirmPassword"
				autocomplete="new-password"
				placeholder="再次输入密码"
				required
			/>
		</label>
		<label class="field-group">
			<span>昵称</span>
			<input
				class="field"
				type="text"
				name="nick"
				value={form?.nick ?? ''}
				autocomplete="nickname"
				placeholder="1–32 位字符"
				required
			/>
		</label>

		{#if form?.message}
			<p class="notice" role="alert">{form.message}</p>
		{/if}

		<button class="btn btn-primary submit" type="submit">完成初始化</button>
		<p class="footnote">初始化仅开放一次，创建后本页将自动跳转至首页</p>
	</form>
</div>

<style>
	.init-wrap {
		display: flex;
		justify-content: center;
		padding: 72px 0 40px;
	}

	.init-card {
		width: min(100%, 400px);
		padding: 42px 36px 34px;
		text-align: center;
	}

	.init-seal {
		display: flex;
		justify-content: center;
		margin-bottom: 18px;
	}

	.init-card h1 {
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

	.submit {
		width: 100%;
		margin-top: 6px;
		padding: 12px;
		font-size: 15px;
	}

	.footnote {
		margin-top: 20px;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--ink-faint);
	}
</style>
