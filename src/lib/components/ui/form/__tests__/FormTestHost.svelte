<script lang="ts">
	import Field from '../Field.svelte';
	import Form from '../Form.svelte';
	import Input from '../../Input.svelte';
	import Select from '../../Select.svelte';
	import type { FormErrors, FormInstance, FormModel } from '../form.js';

	interface HostModel extends FormModel {
		title: string;
		email: string;
		dynasty: string | number | null;
		nickname: string;
	}

	let {
		onsubmit,
		onfinishFailed
	}: {
		onsubmit?: (values: FormModel) => void | Promise<void>;
		onfinishFailed?: (errors: FormErrors) => void;
	} = $props();

	let model = $state<HostModel>({ title: '', email: '', dynasty: null, nickname: '' });
	let formRef: FormInstance | undefined = $state();

	const formRules = {
		title: [
			{ required: true, message: '标题必填' },
			{ min: 2, message: '标题至少 2 个字' }
		]
	};
</script>

<Form bind:this={formRef} bind:model rules={formRules} {onsubmit} {onfinishFailed}>
	{#snippet leading()}
		<div data-testid="leading-slot">前置说明</div>
	{/snippet}

	<Field name="title" label="标题">
		<Input bind:value={model.title} name="title" ariaLabel="标题" allowClear={false} />
	</Field>

	<Field
		name="email"
		label="邮箱"
		required
		requiredMessage="邮箱必填"
		rules={[{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }]}
	>
		<Input bind:value={model.email} name="email" ariaLabel="邮箱" />
	</Field>

	<Field name="dynasty" label="朝代" rules={{ required: true, message: '请选择朝代' }}>
		<Select
			bind:value={model.dynasty}
			options={[
				{ value: 'tang', label: '唐' },
				{ value: 'song', label: '宋' }
			]}
			ariaLabel="朝代"
		/>
	</Field>

	<Field
		name="nickname"
		label="昵称"
		rules={{
			validator: async (value) => {
				await Promise.resolve();
				return value === 'admin' ? '昵称已被占用' : true;
			},
			trigger: 'blur'
		}}
		hint="可使用中英文昵称"
	>
		<Input bind:value={model.nickname} name="nickname" ariaLabel="昵称" />
	</Field>

	{#snippet trailing()}
		<div data-testid="trailing-slot">后置操作区</div>
	{/snippet}

	<button type="submit">提交表单</button>
	<button type="button" onclick={() => formRef?.resetFields()}>重置表单</button>
	<button type="button" onclick={() => formRef?.clearValidate('email')}>清除邮箱错误</button>
</Form>
