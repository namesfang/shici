<script lang="ts">
	import { untrack } from 'svelte';
	import { applyAction, deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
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
	import type { PageData } from './$types';

	interface ProfileModel extends FormModel {
		nick: string;
		email: string;
	}

	let { data }: { data: PageData } = $props();
	const message = inject();

	let model = $state<ProfileModel>({
		nick: untrack(() => data.profile.nick),
		email: untrack(() => data.profile.email)
	});
	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);

	const rules: FormRules = {
		nick: { max: 30, message: '昵称不能超过 30 个字' },
		email: { type: 'email', message: '邮箱格式不正确' }
	};

	async function handleSubmit(values: FormModel) {
		if (submitting) return;
		submitting = true;
		try {
			const body = new FormData();
			for (const [key, value] of Object.entries(values)) {
				if (typeof value === 'string') body.set(key, value);
			}
			const response = await fetch('?/save', {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			await applyAction(result);
			if (result.type === 'success') {
				const msg = typeof result.data?.message === 'string' ? result.data.message : '';
				message.ok(msg || '个人资料已保存');
				formRef?.clearValidate();
				await refreshAll();
			} else if (result.type === 'failure') {
				const msg = typeof result.data?.message === 'string' ? result.data.message : '';
				message.fail(msg || '保存失败，请稍后重试');
			} else {
				message.fail('保存失败，请稍后重试');
			}
		} catch {
			message.fail('网络异常，请稍后重试');
		} finally {
			submitting = false;
		}
	}
</script>

<div class="adm-page-head">
	<div>
		<h1>个人资料</h1>
		<p>维护账号的昵称与联系邮箱</p>
	</div>
</div>

<div class="adm-card">
	<div class="adm-card-title"><span>账号信息</span></div>
	<div class="profile-form">
		<Form
			bind:this={formRef}
			bind:model
			{rules}
			labelWidth={96}
			scrollToError
			onsubmit={handleSubmit}
		>
			<Field label="账号" hint="账号名不可修改">
				<Input value={data.profile.name} name="name" readonly />
			</Field>
			<Field name="nick" label="昵称" hint="最多 30 个字">
				<Input
					bind:value={model.nick}
					name="nick"
					placeholder="显示在页头，留空则显示账号名"
					maxlength={30}
				/>
			</Field>
			<Field name="email" label="邮箱" hint="用于找回密码与接收通知，选填，留空表示不绑定">
				<Input
					bind:value={model.email}
					name="email"
					placeholder="name@example.com"
					autocomplete="email"
					inputmode="email"
				/>
			</Field>

			<div class="profile-actions">
				<Button type="primary" htmlType="submit" loading={submitting}>保存资料</Button>
			</div>
		</Form>
	</div>
</div>

<style>
	.profile-form {
		max-width: 480px;
		--ui-font: var(--font-sans);
		--ui-font-size: 13px;
		--ui-color-primary: var(--cinnabar);
		--ui-color-primary-hover: var(--cinnabar-deep);
		--ui-color-primary-bg: var(--cinnabar-wash);
		--ui-color-error: var(--cinnabar);
		--ui-color-error-hover: var(--cinnabar-deep);
		--ui-color-error-bg: var(--cinnabar-wash);
		--ui-color-text: var(--ink);
		--ui-color-text-secondary: var(--ink-soft);
		--ui-color-text-tertiary: var(--ink-faint);
		--ui-color-bg: var(--paper-raised);
		--ui-color-border: var(--line);
	}

	.profile-actions {
		display: flex;
		justify-content: flex-start;
		padding-left: 96px;
	}
</style>
