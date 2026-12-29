<script lang="ts">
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

	interface PasswdModel extends FormModel {
		oldPassword: string;
		password: string;
		confirmPassword: string;
	}

	const message = inject();

	let model = $state<PasswdModel>({ oldPassword: '', password: '', confirmPassword: '' });
	let formRef: FormInstance | undefined = $state();
	let submitting = $state(false);

	const rules: FormRules = {
		oldPassword: { required: true, message: '请输入当前密码' },
		password: [
			{ required: true, message: '请输入新密码' },
			{
				trigger: 'blur',
				validator: (value, ctx) =>
					value !== '' && value === ctx.model.oldPassword ? '新密码不能与当前密码相同' : true
			}
		],
		confirmPassword: [
			{ required: true, message: '请再次输入新密码' },
			{
				validator: (value, ctx) => (value === ctx.model.password ? true : '两次输入的新密码不一致')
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
			const response = await fetch('?/save', {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			await applyAction(result);
			if (result.type === 'success') {
				const msg = typeof result.data?.message === 'string' ? result.data.message : '';
				message.ok(msg || '密码已修改');
				// 复位为初始空值并清除校验状态，避免清空后触发必填报错
				formRef?.resetFields();
				await refreshAll();
			} else if (result.type === 'failure') {
				const msg = typeof result.data?.message === 'string' ? result.data.message : '';
				message.fail(msg || '修改失败，请稍后重试');
			} else {
				message.fail('修改失败，请稍后重试');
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
		<h1>修改密码</h1>
		<p>验证当前密码后设置新密码</p>
	</div>
</div>

<div class="adm-card">
	<div class="adm-card-title"><span>修改登录密码</span></div>
	<div class="passwd-form">
		<Form
			bind:this={formRef}
			bind:model
			{rules}
			labelWidth={96}
			scrollToError
			onsubmit={handleSubmit}
			onvalueschange={handleValuesChange}
		>
			<Field name="oldPassword" label="当前密码">
				<Input
					bind:value={model.oldPassword}
					name="oldPassword"
					password
					placeholder="请输入当前密码"
					autocomplete="current-password"
				/>
			</Field>
			<Field name="password" label="新密码" hint="建议使用字母、数字与符号组合">
				<Input
					bind:value={model.password}
					name="password"
					password
					placeholder="请输入新密码"
					autocomplete="new-password"
				/>
			</Field>
			<Field name="confirmPassword" label="确认新密码">
				<Input
					bind:value={model.confirmPassword}
					name="confirmPassword"
					password
					placeholder="请再次输入新密码"
					autocomplete="new-password"
				/>
			</Field>

			<div class="passwd-actions">
				<Button type="primary" htmlType="submit" loading={submitting}>确认修改</Button>
			</div>
		</Form>
	</div>
</div>

<style>
	.passwd-form {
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

	.passwd-actions {
		display: flex;
		justify-content: flex-start;
		padding-left: 96px;
	}
</style>
