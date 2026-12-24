<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';
	import { Brand } from '#lib/components/ui';
	import type { ActionData, PageData } from './$types';

	type Challenge = { svg: string; token: string };

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let oldOpen = $state(false);
	let current = $state<Challenge | null>(null);

	let requireCaptcha = $derived(data.requireCaptcha || form?.requireCaptcha === true);
	let needOld = $derived(oldOpen || form?.needOldPassword === true);
	let challenge = $derived<Challenge | null>(current ?? form?.captcha ?? data.captcha ?? null);

	async function refreshCaptcha() {
		try {
			const res = await fetch('/signup/captcha', { cache: 'no-store' });
			if (res.ok) current = (await res.json()) as Challenge;
		} catch {
			// 网络异常时保留当前验证码
		}
	}
</script>

<svelte:head>
	<title>注册 · 中华诗词网</title>
</svelte:head>

<div class="container signup-wrap">
	<form
		method="POST"
		{@attach enhanceAttach}
		onsubmit={() => (current = null)}
		class="signup-card paper-card"
	>
		<div class="signup-seal"><Brand text="册" solid /></div>
		<p class="eyebrow">中华诗词网</p>
		<h1>注册入册</h1>
		<p class="intro">注册后即可收藏喜欢的诗词、提交勘误，并进入后管端</p>

		<label class="field-group">
			<span>账号</span>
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
			<span>邮箱 <em class="hint-inline">选填</em></span>
			<input
				class="field"
				type="email"
				name="email"
				value={form?.email ?? ''}
				autocomplete="email"
				inputmode="email"
				maxlength="254"
				placeholder="用于密码找回"
			/>
			<em class="hint">填写后将收到注册通知，也可用于找回密码</em>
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

		<button
			type="button"
			class="old-toggle"
			onclick={() => (oldOpen = !oldOpen)}
			aria-expanded={needOld}
		>
			{needOld ? '收起原密码' : '历史用户？填写原密码认领账号'}
		</button>
		{#if needOld}
			<label class="field-group">
				<span>原密码</span>
				<input
					class="field"
					type="password"
					name="oldPassword"
					autocomplete="current-password"
					placeholder="旧站账号的原密码"
				/>
				<em class="hint">老用户使用原密码验证身份后，即可用新密码完成注册</em>
			</label>
		{/if}

		{#if requireCaptcha && challenge}
			<input type="hidden" name="captchaToken" value={challenge.token} />
			<label class="field-group">
				<span>验证码 <em class="hint-inline">提交失败后需填写</em></span>
				<div class="captcha-row">
					<input
						class="field"
						type="text"
						name="captcha"
						autocomplete="off"
						spellcheck="false"
						placeholder="请输入图中字符"
						maxlength="4"
						required
					/>
					<button type="button" class="captcha-img" onclick={refreshCaptcha} title="换一张">
						<img src={challenge.svg} alt="图形验证码" width="140" height="52" />
					</button>
				</div>
				<em class="hint">点击图片可更换，验证码 10 分钟内有效</em>
			</label>
		{/if}

		{#if form?.message}
			<p class="notice" role="alert">{form.message}</p>
		{:else if !data.enabled}
			<p class="notice" role="status">站点已关闭账号注册</p>
		{/if}

		<button class="btn btn-primary submit" type="submit" disabled={!data.enabled}>注册</button>
		<p class="footnote">
			已有账号？<a href="/login">前往登录</a> · 返回 <a href="/">首页</a> 继续读诗
		</p>
	</form>
</div>

<style>
	.signup-wrap {
		display: flex;
		justify-content: center;
		padding: 72px 0 40px;
	}

	.signup-card {
		width: min(100%, 400px);
		padding: 42px 36px 34px;
		text-align: center;
	}

	.signup-seal {
		display: flex;
		justify-content: center;
		margin-bottom: 18px;
	}

	.signup-card h1 {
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

	.old-toggle {
		display: block;
		width: 100%;
		margin: -4px 0 14px;
		padding: 0;
		text-align: left;
		font-family: var(--font-sans);
		font-size: 12px;
		color: var(--cinnabar);
	}

	.old-toggle:hover {
		text-decoration: underline;
	}

	.hint {
		display: block;
		margin-top: 6px;
		font-family: var(--font-sans);
		font-size: 11px;
		font-style: normal;
		line-height: 1.6;
		color: var(--ink-faint);
	}

	.hint-inline {
		margin-left: 6px;
		font-size: 11px;
		font-style: normal;
		color: var(--ink-faint);
	}

	.captcha-row {
		display: flex;
		gap: 10px;
		align-items: stretch;
	}

	.captcha-row .field {
		flex: 1;
		min-width: 0;
		text-transform: uppercase;
	}

	.captcha-img {
		flex: none;
		padding: 0;
		line-height: 0;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
	}

	.captcha-img img {
		display: block;
		width: 140px;
		height: 52px;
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

	.submit:disabled {
		opacity: 0.55;
		cursor: not-allowed;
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
