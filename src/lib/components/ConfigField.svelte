<script lang="ts">
	import { untrack } from 'svelte';
	import { isConfigValueHidden, type ConfigOption, type ConfigParam } from '#lib/config-param.js';
	import Upload from './ui/upload/Upload.svelte';

	let {
		name,
		id,
		label,
		param,
		value = '',
		options = [],
		readonly = false,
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
	let rows = $derived(Number(scalar(attrs.rows)) || undefined);
	let min = $derived(scalar(attrs.min));
	let max = $derived(scalar(attrs.max));
	let step = $derived(scalar(attrs.step));
</script>

<div class="config-field">
	<label class="config-label" for={fieldId}>{label}</label>
	{#if type === 'textarea'}
		<textarea
			class="field"
			id={fieldId}
			{name}
			{rows}
			placeholder={param.placeholder ?? ''}
			{disabled}
			readonly={readonlyAttr}
			required={attrs.required === true}
			oninput={(e) => oninput?.(e.currentTarget.value)}
			onchange={(e) => onchange?.(e.currentTarget.value)}>{displayValue}</textarea
		>
	{:else if type === 'select'}
		<select
			class="field"
			id={fieldId}
			{name}
			value={displayValue}
			{disabled}
			required={attrs.required === true}
			onchange={(e) => onchange?.(e.currentTarget.value)}
		>
			{#each options as opt (opt.value)}
				<option value={opt.value}>{opt.label}</option>
			{/each}
		</select>
	{:else if type === 'switch'}
		<div class="config-switch">
			<input
				type="checkbox"
				class="config-switch-input"
				{checked}
				onchange={(e) => {
					const next = e.currentTarget.checked;
					checked = next;
					onchange?.(next ? onValue : offValue);
				}}
				{disabled}
				aria-label={label}
			/>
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
	{:else}
		<input
			class="field"
			id={fieldId}
			{name}
			type={type === 'password'
				? 'password'
				: type === 'number'
					? 'number'
					: type === 'email'
						? 'email'
						: 'text'}
			value={displayValue}
			placeholder={param.placeholder ?? ''}
			{min}
			{max}
			{step}
			{disabled}
			readonly={readonlyAttr}
			required={attrs.required === true}
			oninput={(e) => oninput?.(e.currentTarget.value)}
			onchange={(e) => onchange?.(e.currentTarget.value)}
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
		min-height: 42px;
	}

	.config-switch-input {
		width: 38px;
		height: 22px;
		accent-color: var(--cinnabar);
		cursor: pointer;
	}

	.config-switch-label {
		font-family: var(--font-sans);
		font-size: 13px;
		color: var(--ink-soft);
	}
</style>
