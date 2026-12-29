<script module lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLFormAttributes } from 'svelte/elements';
	import type { FormErrors, FormModel, FormRules, LabelPosition, RuleTrigger } from './form.js';

	export type {
		FormErrors,
		FormModel,
		FormRules,
		LabelPosition,
		RuleTrigger,
		ValidateTrigger
	} from './form.js';
</script>

<script lang="ts">
	import { setContext } from 'svelte';
	import '../ui.css';
	import {
		cloneFormModel,
		getFormContextKey,
		getPathValue,
		hasPathValue,
		normalizeTriggers,
		setPathValue,
		toRuleArray,
		type FormContextValue,
		type FormFieldRegistration
	} from './form.js';

	let {
		model = $bindable<FormModel>({}),
		rules = {},
		labelWidth = 88,
		labelPosition = 'right',
		requiredMark = true,
		disabled = false,
		validateTrigger = ['change', 'blur'],
		showMessage = true,
		showAllErrors = false,
		scrollToError = false,
		novalidate = true,
		method,
		action,
		enctype,
		target,
		autocomplete,
		class: className = '',
		leading,
		children,
		trailing,
		onsubmit,
		onfinish,
		onfinishFailed,
		onvalueschange
	}: {
		model?: FormModel;
		rules?: FormRules;
		labelWidth?: string | number;
		labelPosition?: LabelPosition;
		requiredMark?: boolean;
		disabled?: boolean;
		validateTrigger?: RuleTrigger;
		showMessage?: boolean;
		showAllErrors?: boolean;
		scrollToError?: boolean;
		/** 默认关闭浏览器原生校验气泡，统一展示组件错误信息 */
		novalidate?: boolean;
		method?: HTMLFormAttributes['method'];
		action?: HTMLFormAttributes['action'];
		enctype?: HTMLFormAttributes['enctype'];
		target?: HTMLFormAttributes['target'];
		autocomplete?: HTMLFormAttributes['autocomplete'];
		class?: string;
		/** 表单主体之前的插槽 */
		leading?: Snippet;
		children?: Snippet;
		/** 表单主体之后的插槽 */
		trailing?: Snippet;
		/** 仅在校验全部通过后触发 */
		onsubmit?: (values: FormModel, event: SubmitEvent) => void | Promise<void>;
		/** 仅在校验全部通过后触发 */
		onfinish?: (values: FormModel) => void | Promise<void>;
		/** 提交校验失败时触发 */
		onfinishFailed?: (errors: FormErrors) => void;
		onvalueschange?: (values: FormModel, name: string) => void;
	} = $props();

	let formEl: HTMLFormElement | undefined = $state();
	const fields: FormFieldRegistration[] = [];
	const initialModel: FormModel = cloneFormModel($state.snapshot(model));

	function matchFields(names?: string | string[]) {
		if (names === undefined) return [...fields];
		const wanted = new Set(Array.isArray(names) ? names : [names]);
		return fields.filter((field) => wanted.has(field.name));
	}

	function collectErrors(): FormErrors {
		const result: FormErrors = {};
		for (const field of fields) {
			const errors = field.getErrors();
			if (errors.length > 0) result[field.name] = [...errors];
		}
		return result;
	}

	export async function validate(): Promise<boolean> {
		const results = await Promise.all(fields.map((field) => field.validate()));
		const valid = results.every(Boolean) && Object.keys(collectErrors()).length === 0;
		if (!valid && scrollToError) {
			const firstInvalid = fields.find((field) => field.getErrors().length > 0);
			firstInvalid?.scrollTo();
		}
		return valid;
	}

	export async function validateField(names: string | string[]): Promise<boolean> {
		const results = await Promise.all(matchFields(names).map((field) => field.validate()));
		return results.every(Boolean);
	}

	export function clearValidate(names?: string | string[]) {
		for (const field of matchFields(names)) field.clearValidate();
	}

	export function resetFields(names?: string | string[]) {
		const keys =
			names === undefined ? Object.keys(initialModel) : Array.isArray(names) ? names : [names];
		for (const key of keys) {
			const initialValue = hasPathValue(initialModel, key)
				? getPathValue(initialModel, key)
				: undefined;
			setPathValue(model, key, structuredClone(initialValue));
		}
		for (const field of matchFields(names)) {
			field.reset(getPathValue(model, field.name));
		}
	}

	export function scrollToField(name: string) {
		const field = fields.find((item) => item.name === name);
		if (field) field.scrollTo();
	}

	export function submit() {
		formEl?.requestSubmit();
	}

	const contextValue: FormContextValue = {
		get model() {
			return model;
		},
		get rules() {
			return rules;
		},
		get labelWidth() {
			return labelWidth;
		},
		get labelPosition() {
			return labelPosition;
		},
		get requiredMark() {
			return requiredMark;
		},
		get disabled() {
			return disabled;
		},
		get showMessage() {
			return showMessage;
		},
		get showAllErrors() {
			return showAllErrors;
		},
		get validateTrigger() {
			return normalizeTriggers(validateTrigger, ['change', 'blur']);
		},
		getFieldValue: (name) => getPathValue(model, name),
		setFieldValue: (name, value) => setPathValue(model, name, value),
		hasInModel: (name) => hasPathValue(model, name),
		getFormRules: (name) => toRuleArray(rules[name]),
		registerField: (field) => {
			fields.push(field);
		},
		unregisterField: (field) => {
			const index = fields.indexOf(field);
			if (index !== -1) fields.splice(index, 1);
		},
		notifyChange: (fieldName) => {
			onvalueschange?.($state.snapshot(model), fieldName);
		}
	};

	setContext(getFormContextKey(), contextValue);

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		const valid = await validate();
		const values = $state.snapshot(model);
		if (!valid) {
			onfinishFailed?.(collectErrors());
			return;
		}
		await onsubmit?.(values, event);
		await onfinish?.(values);
	}
</script>

<form
	bind:this={formEl}
	class={['ui-form', `ui-form-label-${labelPosition}`, className]}
	{method}
	{action}
	{enctype}
	{target}
	{autocomplete}
	{novalidate}
	onsubmit={handleSubmit}
>
	{@render leading?.()}
	{@render children?.()}
	{@render trailing?.()}
</form>

<style>
	.ui-form {
		width: 100%;
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		color: var(--ui-color-text);
	}
</style>
