<script lang="ts">
	import { getContext, untrack, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import '../ui.css';
	import {
		formatLabelWidth,
		getFormContextKey,
		normalizeTriggers,
		toRuleArray,
		validateRules,
		type FieldRule,
		type FieldRules,
		type FormContextValue,
		type FormFieldRegistration,
		type LabelPosition,
		type RuleTrigger,
		type ValidateTrigger
	} from './form.js';

	let {
		name = '',
		label,
		value = $bindable<unknown>(undefined),
		rules,
		required = false,
		requiredMessage,
		validateTrigger,
		labelWidth,
		labelPosition,
		requiredMark,
		showMessage,
		showAllErrors,
		hint = '',
		extra,
		error: externalError = '',
		disabled,
		class: className = '',
		children
	}: {
		/** 对应 Form model 的字段路径，支持 a.b 形式的嵌套路径 */
		name?: string;
		label?: string | Snippet;
		/** 单独使用 Field 时可绑定 value；放在 Form 内时默认读取 model[name] */
		value?: unknown;
		rules?: FieldRules;
		required?: boolean;
		requiredMessage?: string;
		validateTrigger?: RuleTrigger;
		labelWidth?: string | number;
		labelPosition?: LabelPosition;
		requiredMark?: boolean;
		showMessage?: boolean;
		showAllErrors?: boolean;
		hint?: string;
		extra?: string | Snippet;
		/** 外部传入的错误信息（如服务端校验错误），优先于内部校验结果展示 */
		error?: string;
		/** 禁用当前字段内的表单控件；默认继承 Form 的 disabled */
		disabled?: boolean;
		class?: string;
		children?: Snippet;
	} = $props();

	const form = getContext<FormContextValue | undefined>(getFormContextKey());
	const uid = $props.id();
	const labelId = `${uid}-label`;
	const messageId = `${uid}-message`;
	const helpId = `${uid}-help`;
	const defaultControlId = `${uid}-control`;

	let rootEl: HTMLDivElement | undefined = $state();
	let controlEl: HTMLFieldSetElement | undefined = $state();
	let internalErrors = $state<string[]>([]);
	let validating = $state(false);
	let validateRun = 0;
	let labelFor = $state(defaultControlId);
	let touched = $state(false);
	let dirty = $state(false);

	let allRules = $derived.by<FieldRule[]>(() => {
		const baseRules = [...toRuleArray(rules), ...(name ? (form?.getFormRules(name) ?? []) : [])];
		if (!required) return baseRules;
		if (!baseRules.some((rule) => rule.required)) {
			return [{ required: true, message: requiredMessage }, ...baseRules];
		}
		let replaced = false;
		return baseRules.map((rule) => {
			if (!rule.required || replaced) return rule;
			replaced = true;
			return requiredMessage ? { ...rule, message: requiredMessage } : rule;
		});
	});
	let isDisabled = $derived(disabled ?? form?.disabled ?? false);
	let isRequired = $derived(required || allRules.some((rule) => rule.required));
	let defaultTriggers = $derived(
		normalizeTriggers(validateTrigger, form?.validateTrigger ?? ['change', 'blur'])
	);
	let effectiveLabelWidth = $derived(formatLabelWidth(labelWidth ?? form?.labelWidth ?? 88));
	let effectiveLabelPosition = $derived(labelPosition ?? form?.labelPosition ?? 'right');
	let effectiveRequiredMark = $derived(requiredMark ?? form?.requiredMark ?? true);
	let effectiveShowMessage = $derived(showMessage ?? form?.showMessage ?? true);
	let effectiveShowAllErrors = $derived(showAllErrors ?? form?.showAllErrors ?? false);
	let labelText = $derived(typeof label === 'string' ? label : name || '该字段');

	let errors = $derived(externalError ? [externalError, ...internalErrors] : internalErrors);
	let hasError = $derived(errors.length > 0);
	let visibleErrors = $derived(effectiveShowAllErrors ? errors : errors.length ? [errors[0]] : []);
	let hasHelp = $derived(Boolean(hint || extra));
	let describedById = $derived(
		effectiveShowMessage && visibleErrors.length > 0 ? messageId : hasHelp ? helpId : ''
	);

	function readDomValue(): unknown {
		const control = controlEl?.querySelector<
			HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
		>('input:not([type="hidden"]), textarea, select');
		return control?.value;
	}

	function currentValue(): unknown {
		if (value !== undefined) return value;
		if (form && name) return form.getFieldValue(name);
		return readDomValue();
	}

	function valueSignature(input: unknown): string {
		try {
			return JSON.stringify(input) ?? String(input);
		} catch {
			return String(input);
		}
	}

	function matchesTriggers(rule: FieldRule, triggers: readonly ValidateTrigger[]): boolean {
		const ruleTriggers = normalizeTriggers(rule.trigger, defaultTriggers);
		return ruleTriggers.some((trigger) => triggers.includes(trigger));
	}

	async function runValidation(triggers?: ValidateTrigger[]): Promise<boolean> {
		if (
			triggers &&
			internalErrors.length === 0 &&
			!allRules.some((rule) => matchesTriggers(rule, triggers))
		) {
			return true;
		}
		if (allRules.length === 0) {
			internalErrors = [];
			return !externalError;
		}

		const runId = ++validateRun;
		validating = true;
		try {
			const nextErrors = await validateRules(currentValue(), allRules, {
				model: form?.model ?? {},
				label: labelText,
				field: name || undefined
			});
			if (runId !== validateRun) return internalErrors.length === 0 && !externalError;
			internalErrors = nextErrors;
			return nextErrors.length === 0 && !externalError;
		} finally {
			if (runId === validateRun) validating = false;
		}
	}

	let pendingTriggers: ValidateTrigger[] = [];
	let validationScheduled = false;
	function scheduleValidation(trigger: ValidateTrigger) {
		if (!pendingTriggers.includes(trigger)) pendingTriggers.push(trigger);
		if (validationScheduled) return;
		validationScheduled = true;
		queueMicrotask(() => {
			const batch = pendingTriggers;
			pendingTriggers = [];
			validationScheduled = false;
			void runValidation(batch);
		});
	}

	let lastSignature = '';
	let observedInitial = false;
	$effect(() => {
		const observed =
			value !== undefined ? value : form && name ? form.getFieldValue(name) : undefined;
		const signature = valueSignature(observed);
		if (!observedInitial) {
			observedInitial = true;
			lastSignature = signature;
			return;
		}
		if (signature !== lastSignature) {
			lastSignature = signature;
			dirty = true;
			untrack(() => scheduleValidation('change'));
		}
	});

	const registration: FormFieldRegistration = {
		get name() {
			return name;
		},
		get element() {
			return rootEl;
		},
		validate: () => runValidation(),
		setErrors: (nextErrors) => {
			internalErrors = [...nextErrors];
		},
		getErrors: () => (externalError ? [externalError, ...internalErrors] : internalErrors),
		clearValidate: () => {
			validateRun++;
			internalErrors = [];
			validating = false;
		},
		reset: (nextValue) => {
			validateRun++;
			internalErrors = [];
			touched = false;
			dirty = false;
			validating = false;
			lastSignature = valueSignature(nextValue);
			observedInitial = true;
		},
		scrollTo: () => {
			rootEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
		}
	};

	$effect(() => {
		if (!form || !name) return;
		form.registerField(registration);
		return () => form.unregisterField(registration);
	});

	function syncTarget(target: EventTarget | null) {
		if (!(
			target instanceof HTMLInputElement ||
			target instanceof HTMLTextAreaElement ||
			target instanceof HTMLSelectElement
		)) {
			return;
		}
		if (target.type === 'hidden') return;
		// 复合控件（如 InputNumber）自行维护并回写值，避免被内部原生 input 的字符串值覆盖
		if (target instanceof HTMLInputElement && target.closest('.ui-input-number')) return;
		const nextValue =
			target instanceof HTMLInputElement && (target.type === 'checkbox' || target.type === 'radio')
				? target.type === 'checkbox'
					? target.checked
					: target.checked
						? target.value
						: undefined
				: target.value;
		if (nextValue === undefined) return;
		if (form && name) form.setFieldValue(name, nextValue);
		if (value !== undefined) value = nextValue;
	}

	function handleInput(event: Event) {
		syncTarget(event.target);
		scheduleValidation('input');
	}

	function handleChange(event: Event) {
		syncTarget(event.target);
		scheduleValidation('change');
	}

	function handleFocusOut(event: FocusEvent) {
		const next = event.relatedTarget;
		if (next instanceof Node && rootEl?.contains(next)) return;
		touched = true;
		scheduleValidation('blur');
	}

	const fieldControl: Attachment<HTMLElement> = (node) => {
		$effect(() => {
			const invalid = hasError;
			const describedBy = describedById;
			const control = node.querySelector<HTMLElement>(
				'input:not([type="hidden"]), textarea, select, button'
			);
			if (!control) return;
			if (!control.id) control.id = defaultControlId;
			labelFor = control.id;
			if (invalid) control.setAttribute('aria-invalid', 'true');
			else control.removeAttribute('aria-invalid');
			if (describedBy) control.setAttribute('aria-describedby', describedBy);
			else control.removeAttribute('aria-describedby');
		});
	};

	export async function validate(): Promise<boolean> {
		return runValidation();
	}

	export function clearValidate() {
		registration.clearValidate();
	}
</script>

<div
	bind:this={rootEl}
	class={[
		'ui-form-item',
		`ui-form-item-label-${effectiveLabelPosition}`,
		hasError && 'is-error',
		isDisabled && 'is-disabled',
		touched && 'is-touched',
		dirty && 'is-dirty',
		validating && 'is-validating',
		!label && 'ui-form-item-no-label',
		className
	]}
	aria-busy={validating || undefined}
>
	{#if label !== undefined}
		<div
			class="ui-form-item-label"
			style:width={effectiveLabelWidth}
			style:flex-basis={effectiveLabelWidth}
			style:text-align={effectiveLabelPosition === 'top' ? 'left' : effectiveLabelPosition}
		>
			{#if effectiveRequiredMark && isRequired}
				<span class="ui-form-item-required" aria-hidden="true">*</span>
			{/if}
			<label id={labelId} for={labelFor}>
				{#if typeof label === 'string'}{label}{:else if label}{@render label()}{/if}
			</label>
		</div>
	{/if}

	<div class="ui-form-item-body">
		<fieldset
			bind:this={controlEl}
			class="ui-form-item-control"
			disabled={isDisabled}
			{@attach fieldControl}
			oninput={handleInput}
			onchange={handleChange}
			onfocusout={handleFocusOut}
		>
			{@render children?.()}
		</fieldset>

		{#if effectiveShowMessage && visibleErrors.length > 0}
			<div class="ui-form-item-errors" id={messageId} role="alert">
				{#each visibleErrors as item, index (index)}
					<div class="ui-form-item-error-message">{item}</div>
				{/each}
			</div>
		{:else if hasHelp}
			<div class="ui-form-item-help" id={helpId}>
				{#if hint}<span>{hint}</span>{/if}
				{#if typeof extra === 'string'}<span>{extra}</span>{:else if extra}{@render extra()}{/if}
			</div>
		{/if}
	</div>
</div>

<style>
	.ui-form-item {
		display: flex;
		align-items: flex-start;
		width: 100%;
		margin-bottom: 20px;
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		color: var(--ui-color-text);
		box-sizing: border-box;
	}

	.ui-form-item-label {
		flex: none;
		display: flex;
		align-items: center;
		gap: 4px;
		min-height: var(--ui-control-height-md);
		padding-right: 12px;
		line-height: 1.4;
		color: var(--ui-color-text);
		box-sizing: border-box;
	}

	.ui-form-item-label label {
		min-width: 0;
		cursor: default;
	}

	.ui-form-item-label label[for] {
		cursor: pointer;
	}

	.ui-form-item-label-right .ui-form-item-label {
		justify-content: flex-end;
	}

	.ui-form-item-label-left .ui-form-item-label {
		justify-content: flex-start;
	}

	.ui-form-item-label-top {
		flex-direction: column;
		align-items: stretch;
	}

	.ui-form-item-label-top .ui-form-item-label {
		width: 100% !important;
		flex-basis: auto !important;
		padding-right: 0;
		margin-bottom: 6px;
		min-height: auto;
	}

	.ui-form-item-label-top .ui-form-item-body {
		width: 100%;
	}

	.ui-form-item-required {
		color: var(--ui-color-error);
		font-family: SimSun, sans-serif;
		line-height: 1;
	}

	.ui-form-item-body {
		flex: 1;
		min-width: 0;
	}

	.ui-form-item-control {
		width: 100%;
		min-width: 0;
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.ui-form-item-help,
	.ui-form-item-errors {
		margin-top: 4px;
		font-size: 12px;
		line-height: 1.5;
	}

	.ui-form-item-help {
		display: flex;
		flex-direction: column;
		gap: 2px;
		color: var(--ui-color-text-tertiary);
	}

	.ui-form-item-error-message {
		color: var(--ui-color-error);
	}

	.ui-form-item.is-error :global(.ui-input-wrap) {
		border-color: var(--ui-color-error);
	}

	.ui-form-item.is-error :global(.ui-input-wrap:hover),
	.ui-form-item.is-error :global(.ui-input-wrap:focus-within) {
		border-color: var(--ui-color-error-hover);
		box-shadow: 0 0 0 2px var(--ui-color-error-bg);
	}

	.ui-form-item.is-error :global(.ui-select-trigger-row) {
		border-color: var(--ui-color-error);
	}
</style>
