<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Input from './Input.svelte';
	import './ui.css';

	const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	const TEL_RE = /^(?:(?:\+?86[-\s]?)?1[3-9]\d{9}|0\d{2,3}[-\s]?\d{7,8})$/;

	type InputProps = {
		value?: string;
		size?: 'small' | 'middle' | 'large';
		placeholder?: string;
		status?: 'error' | 'warning';
		disabled?: boolean;
		readonly?: boolean;
		required?: boolean;
		password?: boolean;
		allowClear?: boolean;
		showPasswordToggle?: boolean;
		prefix?: Snippet;
		suffix?: Snippet;
		id?: string;
		name?: string;
		autocomplete?: HTMLInputAttributes['autocomplete'];
		maxlength?: number;
		inputmode?: 'text' | 'email' | 'numeric' | 'tel' | 'search' | 'url';
		ariaLabel?: string;
		class?: string;
		oninput?: (event: Event) => void;
		onchange?: (event: Event) => void;
		onfocus?: (event: FocusEvent) => void;
		onblur?: (event: FocusEvent) => void;
		onkeydown?: (event: KeyboardEvent) => void;
		onClear?: () => void;
	};

	let {
		value = $bindable(''),
		email = false,
		tel = false,
		url = false,
		status,
		inputmode,
		...rest
	}: InputProps & {
		/** 启用邮箱格式提示 */
		email?: boolean;
		/** 启用电话号码格式提示 */
		tel?: boolean;
		/** 启用网址格式提示 */
		url?: boolean;
	} = $props();

	let kind = $derived<'email' | 'tel' | 'url' | null>(
		email ? 'email' : tel ? 'tel' : url ? 'url' : null
	);

	function isValid(kind: 'email' | 'tel' | 'url', text: string): boolean {
		const trimmed = text.trim();
		if (kind === 'email') return EMAIL_RE.test(trimmed);
		if (kind === 'tel') return TEL_RE.test(trimmed);
		try {
			const parsed = new URL(trimmed);
			return parsed.protocol === 'http:' || parsed.protocol === 'https:';
		} catch {
			return false;
		}
	}

	let hint = $derived.by(() => {
		if (!kind || value === '') return '';
		if (isValid(kind, value)) return '';
		if (kind === 'email') return '请输入有效的邮箱地址';
		if (kind === 'tel') return '请输入有效的电话号码';
		return '请输入有效的网址（以 http:// 或 https:// 开头）';
	});

	let resolvedInputmode = $derived(
		inputmode ??
			(kind === 'email' ? 'email' : kind === 'tel' ? 'tel' : kind === 'url' ? 'url' : undefined)
	);
</script>

<div class="ui-input-variant">
	<Input bind:value {...rest} status={hint ? 'error' : status} inputmode={resolvedInputmode} />
	{#if hint}
		<p class="ui-input-variant-hint" role="status" aria-live="polite">{hint}</p>
	{/if}
</div>

<style>
	.ui-input-variant {
		display: flex;
		flex-direction: column;
		gap: 4px;
		width: 100%;
	}

	.ui-input-variant-hint {
		margin: 0;
		color: var(--ui-color-error);
		font-family: var(--ui-font);
		font-size: 12px;
		line-height: 1.5;
	}
</style>
