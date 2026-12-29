<script lang="ts">
	import { Check, Copy, Mail, MessageCircle, Users } from '@lucide/svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let email = $derived(data.email);
	let wechat = $derived(data.wechat);
	let qqGroup = $derived(data.qqGroup);
	let wechatIsImage = $derived(/^(?:https?:\/\/|\/)/i.test(wechat));
	let qqGroupIsImage = $derived(/^(?:https?:\/\/|\/)/i.test(qqGroup));
	let hasAnyContact = $derived(Boolean(email || wechat || qqGroup));

	let copied = $state(false);
	let copyTimer: ReturnType<typeof setTimeout> | undefined;

	async function copyQQGroup() {
		try {
			await navigator.clipboard.writeText(qqGroup);
			copied = true;
			clearTimeout(copyTimer);
			copyTimer = setTimeout(() => (copied = false), 2000);
		} catch {
			copied = false;
		}
	}
</script>

<svelte:head>
	<title>联系方式 · {data.env.TITLE}</title>
	<meta
		name="description"
		content="联系{data.env.TITLE}：通过联系邮箱、QQ 讨论群或微信与我们取得联系。"
	/>
</svelte:head>

<div class="container contact-wrap">
	<header class="contact-head">
		<p class="eyebrow">联系我们</p>
		<h1>联系方式</h1>
		<p>内容勘误、建议与反馈，欢迎通过以下方式与我们联系。也可以在 QQ 讨论群中与同好交流探讨。</p>
	</header>

	{#if hasAnyContact}
		<div class="contact-grid">
			{#if email}
				<article class="contact-card paper-card">
					<header class="card-head">
						<span class="card-icon" aria-hidden="true">
							<Mail size={20} strokeWidth={1.7} />
						</span>
						<h2 class="card-label">联系邮箱</h2>
						<p class="card-hint">内容勘误、合作与正式反馈</p>
					</header>
					<div class="card-body">
						<a class="email-box" href="mailto:{email}">{email}</a>
						<p class="card-caption">点击地址即可发送邮件</p>
					</div>
				</article>
			{/if}

			{#if qqGroup}
				<article class="contact-card paper-card">
					<header class="card-head">
						<span class="card-icon" aria-hidden="true">
							<Users size={20} strokeWidth={1.7} />
						</span>
						<h2 class="card-label">QQ 讨论群</h2>
						<p class="card-hint">与同好交流探讨、群内反馈</p>
					</header>
					<div class="card-body">
						{#if qqGroupIsImage}
							<figure class="qr-figure">
								<img src={qqGroup} alt="QQ 讨论群二维码" loading="lazy" decoding="async" />
							</figure>
							<p class="card-caption">使用 QQ 扫码加入讨论群</p>
						{:else}
							<div class="value-row">
								<span class="contact-value">{qqGroup}</span>
								<button
									type="button"
									class="copy-btn"
									aria-label={copied ? '群号已复制' : '复制群号'}
									title={copied ? '已复制' : '复制群号'}
									onclick={copyQQGroup}
								>
									{#if copied}
										<Check size={15} strokeWidth={1.8} />
									{:else}
										<Copy size={15} strokeWidth={1.8} />
									{/if}
								</button>
							</div>
							<p class="card-caption">复制群号后在 QQ 中搜索加入</p>
						{/if}
					</div>
				</article>
			{/if}

			{#if wechat}
				<article class="contact-card paper-card">
					<header class="card-head">
						<span class="card-icon" aria-hidden="true">
							<MessageCircle size={20} strokeWidth={1.7} />
						</span>
						<h2 class="card-label">微信</h2>
						<p class="card-hint">扫码添加好友，备注来意</p>
					</header>
					<div class="card-body">
						{#if wechatIsImage}
							<figure class="qr-figure">
								<img src={wechat} alt="微信二维码" loading="lazy" decoding="async" />
							</figure>
							<p class="card-caption">使用微信扫码添加</p>
						{:else}
							<div class="value-row">
								<span class="contact-value">{wechat}</span>
							</div>
							<p class="card-caption">在微信中搜索此账号添加</p>
						{/if}
					</div>
				</article>
			{/if}
		</div>
	{:else}
		<div class="paper-card contact-empty">
			<p>暂未公布联系方式，敬请谅解。</p>
		</div>
	{/if}
</div>

<style>
	.contact-wrap {
		max-width: 960px;
		padding: 48px 0 64px;
	}

	.contact-head {
		margin-bottom: 32px;
	}

	.contact-head h1 {
		margin: 6px 0 10px;
		font-size: clamp(1.5rem, 2.6vw, 2rem);
		letter-spacing: 0.1em;
	}

	.contact-head p:last-child {
		max-width: 40em;
		font-family: var(--font-sans);
		font-size: 14px;
		line-height: 1.8;
		color: var(--ink-soft);
	}

	.contact-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 24px;
		align-items: stretch;
	}

	.contact-card {
		display: flex;
		flex-direction: column;
		min-width: 0;
		padding: 28px 20px 24px;
	}

	.card-head {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		padding-bottom: 18px;
		border-bottom: 1px dashed var(--line);
		text-align: center;
	}

	.card-icon {
		display: inline-grid;
		place-items: center;
		width: 44px;
		height: 44px;
		margin-bottom: 4px;
		border-radius: 50%;
		background: var(--cinnabar-wash);
		color: var(--cinnabar-deep);
	}

	.card-label {
		margin: 0;
		font-size: 17px;
		font-weight: 600;
		letter-spacing: 0.08em;
		line-height: 1.4;
		color: var(--ink);
	}

	.card-hint {
		font-family: var(--font-sans);
		font-size: 12px;
		line-height: 1.6;
		color: var(--ink-faint);
	}

	.card-body {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 14px;
		padding-top: 20px;
		text-align: center;
	}

	.card-caption {
		font-family: var(--font-sans);
		font-size: 12px;
		letter-spacing: 0.04em;
		line-height: 1.6;
		color: var(--ink-soft);
	}

	.email-box {
		display: inline-block;
		max-width: 100%;
		padding: 11px 14px;
		border: 1px solid transparent;
		border-radius: var(--radius);
		background: var(--cinnabar-wash);
		font-family: var(--font-sans);
		font-size: 15px;
		font-weight: 600;
		letter-spacing: 0.01em;
		line-height: 1.5;
		color: var(--cinnabar-deep);
		overflow-wrap: anywhere;
		transition:
			background 0.2s,
			color 0.2s;
	}

	.email-box:hover {
		background: var(--cinnabar);
		color: var(--ink-inverse);
	}

	.email-box:focus-visible {
		outline: 2px solid var(--cinnabar);
		outline-offset: 2px;
	}

	.value-row {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		min-width: 0;
	}

	.contact-value {
		font-family: var(--font-sans);
		font-size: 16px;
		letter-spacing: 0.02em;
		color: var(--cinnabar);
		overflow-wrap: anywhere;
	}

	.copy-btn {
		display: inline-grid;
		place-items: center;
		flex: none;
		width: 30px;
		height: 30px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--paper);
		color: var(--ink-soft);
		cursor: pointer;
		transition:
			border-color 0.2s,
			color 0.2s,
			background 0.2s;
	}

	.copy-btn:hover {
		border-color: var(--cinnabar);
		color: var(--cinnabar);
		background: var(--cinnabar-wash);
	}

	.copy-btn:focus-visible {
		outline: 2px solid var(--cinnabar);
		outline-offset: 2px;
	}

	.qr-figure {
		display: flex;
		align-items: center;
		justify-content: center;
		max-width: 100%;
		padding: 8px;
		border: 1px solid var(--line-soft);
		border-radius: var(--radius-lg);
		background: #fff;
	}

	.qr-figure img {
		width: 160px;
		max-width: 100%;
		height: auto;
		aspect-ratio: 1;
		object-fit: contain;
		border-radius: var(--radius);
	}

	.contact-empty {
		padding: 40px 24px;
		text-align: center;
		font-family: var(--font-sans);
		font-size: 14px;
		color: var(--ink-faint);
	}

	@media (max-width: 760px) {
		.contact-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 600px) {
		.contact-wrap {
			padding: 32px 0 48px;
		}

		.contact-grid {
			gap: 18px;
		}

		.contact-card {
			padding: 24px 18px 20px;
		}
	}
</style>
