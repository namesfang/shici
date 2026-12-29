<script lang="ts">
	import { untrack } from 'svelte';
	import {
		isConfigValueHidden,
		type ConfigOption,
		type ConfigParam
	} from '#lib/components/(adm)/config-param.js';
	import Input from '../ui/Input.svelte';
	import InputNumber from '../ui/InputNumber.svelte';
	import InputVariant from '../ui/InputVariant.svelte';
	import Select from '../ui/Select.svelte';
	import Switch from '../ui/Switch.svelte';
	import Textarea from '../ui/Textarea.svelte';
	import Upload from '../ui/upload/Upload.svelte';

	let {
		name,
		id,
		label,
		param,
		value = '',
		options = [],
		readonly = false,
		classified = false,
		oninput,
		onchange
	}: {
		name: string;
		id?: string;
		label: string;
		param: ConfigParam;
		value?: string;
		options?: ConfigOption[];
		readonly?: boolean;
		classified?: boolean;
		oninput?: (value: string) => void;
		onchange?: (value: string) => void;
	} = $props();

	let type = $derived(param.type ?? 'input');
	let attrs = $derived(param.attrs ?? {});
	let fieldId = $derived(id ?? name);
	let hidden = $derived(isConfigValueHidden(param));
	let displayValue = $derived(hidden ? '' : value);
	let switchOptions = $derived(options.slice(0, 2));
	let onValue = $derived(switchOptions.length >= 2 ? switchOptions[0].value : '1');
	let offValue = $derived(switchOptions.length >= 2 ? switchOptions[1].value : '0');
	let checked = $state(
		untrack(() => {
			const text = value.trim().toLowerCase();
			return options.length >= 2
				? value === options[0].value
				: text === 'true' || text === '1' || text === 'on';
		})
	);
	let lastCommittedNumber = untrack(() => value);

	let switchValue = $derived(checked ? onValue : offValue);
	let uploadUrls = $derived(
		displayValue
			? displayValue
					.split(',')
					.map((item) => item.trim())
					.filter(Boolean)
			: []
	);
	let disabled = $derived(readonly || attrs.disabled === true);
	let readonlyAttr = $derived(readonly || attrs.readonly === true);
	const scalar = (v: unknown): string | number | undefined =>
		typeof v === 'string' || typeof v === 'number' ? v : undefined;
	const numberAttr = (v: unknown): number | undefined => {
		const raw = scalar(v);
		if (raw === undefined) return undefined;
		const parsed = Number(raw);
		return Number.isFinite(parsed) ? parsed : undefined;
	};
	let rows = $derived(Number(scalar(attrs.rows)) || undefined);
	let numberMin = $derived(numberAttr(attrs.min));
	let numberMax = $derived(numberAttr(attrs.max));
	let numberStep = $derived(numberAttr(attrs.step));
	let numberValue = $derived.by(() => {
		const text = displayValue.trim();
		if (text === '') return null;
		const parsed = Number(text);
		return Number.isFinite(parsed) ? parsed : null;
	});

	function readValue(event: Event): string {
		return (event.currentTarget as HTMLInputElement | HTMLTextAreaElement).value;
	}

	function handleInput(event: Event) {
		oninput?.(readValue(event));
	}

	function handleChange(event: Event) {
		onchange?.(readValue(event));
	}

	function handleSelectChange(next: string | number | null) {
		onchange?.(next === null ? '' : String(next));
	}

	function handleNumberCommit(next: number | null) {
		const text = next === null ? '' : String(next);
		if (text === lastCommittedNumber) return;
		lastCommittedNumber = text;
		onchange?.(text);
	}

	function handleSwitchChange(next: boolean) {
		checked = next;
		onchange?.(next ? onValue : offValue);
	}
</script>

<div class="config-field">
	<div class="config-label-row">
		<label class="config-label" for={fieldId}>{label}</label>
		{#if classified}<span class="adm-badge adm-badge-warn">涉密</span>{/if}
	</div>
	{#if type === 'textarea'}
		<Textarea
			id={fieldId}
			{name}
			{rows}
			placeholder={param.placeholder ?? ''}
			{disabled}
			readonly={readonlyAttr}
			required={attrs.required === true}
			value={displayValue}
			ariaLabel={label}
			oninput={handleInput}
			onchange={handleChange}
		/>
	{:else if type === 'select'}
		<Select
			id={fieldId}
			{name}
			{options}
			value={displayValue}
			placeholder={param.placeholder ?? '请选择'}
			{disabled}
			ariaLabel={label}
			onchange={handleSelectChange}
		/>
	{:else if type === 'switch'}
		<div class="config-switch">
			<Switch id={fieldId} {checked} {disabled} ariaLabel={label} onchange={handleSwitchChange} />
			<input type="hidden" {name} value={switchValue} />
			<span class="config-switch-label">
				{switchOptions.length >= 2
					? checked
						? switchOptions[0].label
						: switchOptions[1].label
					: checked
						? '开启'
						: '关闭'}
			</span>
		</div>
	{:else if type === 'upload'}
		<div class="config-upload" id={fieldId}>
			<Upload
				{name}
				ariaLabel={label}
				urls={uploadUrls}
				{disabled}
				maxCount={1}
				onChange={(urls: string[]) => onchange?.(urls.join(','))}
			/>
		</div>
	{:else if type === 'number'}
		<InputNumber
			id={fieldId}
			{name}
			value={numberValue}
			min={numberMin}
			max={numberMax}
			step={numberStep}
			placeholder={param.placeholder ?? ''}
			{disabled}
			readonly={readonlyAttr}
			ariaLabel={label}
			oninput={handleInput}
			oncommit={handleNumberCommit}
		/>
	{:else if type === 'email'}
		<InputVariant
			id={fieldId}
			{name}
			email
			value={displayValue}
			placeholder={param.placeholder ?? ''}
			{disabled}
			readonly={readonlyAttr}
			required={attrs.required === true}
			ariaLabel={label}
			oninput={handleInput}
			onchange={handleChange}
		/>
	{:else}
		<Input
			id={fieldId}
			{name}
			password={type === 'password'}
			value={displayValue}
			placeholder={param.placeholder ?? ''}
			{disabled}
			readonly={readonlyAttr}
			required={attrs.required === true}
			ariaLabel={label}
			oninput={handleInput}
			onchange={handleChange}
		/>
	{/if}
	{#if param.tips}
		<p class="config-tips">{param.tips}</p>
	{/if}
</div>

<style>
	.config-field {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.config-label-row {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 6px 8px;
	}

	.config-label {
		font-size: 14px;
		font-weight: 600;
		letter-spacing: 0.04em;
		color: var(--ink);
	}

	.config-tips {
		margin: 0;
		font-family: var(--font-sans);
		font-size: 12px;
		line-height: 1.6;
		color: var(--ink-faint);
	}

	.config-switch {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-height: 32px;
	}

	.config-switch-label {
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-soft);
	}
</style>
