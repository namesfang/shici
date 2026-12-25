<script lang="ts">
	import type { SelectOption, SelectSize, SelectStatus, SelectValue } from './ui/select.js';
	import Select from './ui/Select.svelte';

	let {
		dictKey,
		value = $bindable<SelectValue | null>(null),
		placeholder = '请选择',
		size = 'middle',
		disabled = false,
		allowClear = false,
		status,
		name,
		id,
		ariaLabel,
		class: className = '',
		onchange,
		onClear
	}: {
		/** 字典分组 key，选项从 /adm/public/dict/[key] 拉取 */
		dictKey: string;
		value?: SelectValue | null;
		placeholder?: string;
		size?: SelectSize;
		disabled?: boolean;
		allowClear?: boolean;
		status?: SelectStatus;
		name?: string;
		id?: string;
		ariaLabel?: string;
		class?: string;
		onchange?: (value: SelectValue | null) => void;
		onClear?: () => void;
	} = $props();

	let options = $state<SelectOption[]>([]);
	let loading = $state(true);
	let failed = $state(false);

	let displayPlaceholder = $derived(loading ? '加载中…' : failed ? '加载失败' : placeholder);

	function normalizeOptions(payload: unknown): SelectOption[] {
		if (!Array.isArray(payload)) return [];
		const list: SelectOption[] = [];
		for (const item of payload) {
			if (!item || typeof item !== 'object') continue;
			const record = item as Record<string, unknown>;
			const rawValue = record.value;
			if (typeof rawValue !== 'string' && typeof rawValue !== 'number') continue;
			list.push({
				value: rawValue,
				label: typeof record.label === 'string' ? record.label : String(rawValue),
				disabled: record.disabled === true
			});
		}
		return list;
	}

	async function load(key: string, signal: AbortSignal) {
		options = [];
		loading = true;
		failed = false;
		try {
			const response = await fetch(`/adm/public/dict/${encodeURIComponent(key)}`, { signal });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const payload: unknown = await response.json();
			if (signal.aborted) return;
			options = normalizeOptions(payload);
		} catch {
			if (signal.aborted) return;
			options = [];
			failed = true;
		} finally {
			if (!signal.aborted) loading = false;
		}
	}

	$effect(() => {
		const key = dictKey.trim();
		const controller = new AbortController();
		if (!key) {
			options = [];
			loading = false;
			failed = false;
			return;
		}
		void load(key, controller.signal);
		return () => controller.abort();
	});
</script>

<Select
	{options}
	bind:value
	placeholder={displayPlaceholder}
	{size}
	{disabled}
	{allowClear}
	{status}
	{name}
	{id}
	{ariaLabel}
	class={className}
	{onchange}
	{onClear}
/>
