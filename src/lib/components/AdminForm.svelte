<script lang="ts">
	import { enhanceAttach } from '#lib/enhance-attach.js';

	export interface AdminField {
		name: string;
		label: string;
		type?: 'text' | 'number' | 'textarea' | 'select' | 'checkbox';
		value?: string | number | boolean | null;
		options?: { value: string; label: string }[];
		required?: boolean;
		full?: boolean;
		placeholder?: string;
		hint?: string;
	}

	let {
		action,
		fields,
		hidden = [],
		submitLabel = '保存',
		cancelHref = ''
	}: {
		action: string;
		fields: AdminField[];
		hidden?: { name: string; value: string | number }[];
		submitLabel?: string;
		cancelHref?: string;
	} = $props();
</script>

<form method="POST" {action} {@attach enhanceAttach} class="adm-form">
	{#each hidden as item (item.name)}
		<input type="hidden" name={item.name} value={item.value} />
	{/each}

	<div class="adm-form-grid">
		{#each fields as field (field.name)}
			<label class={['adm-field', field.full && 'full']}>
				<span>{field.label}</span>
				{#if field.type === 'textarea'}
					<textarea
						class="field"
						name={field.name}
						placeholder={field.placeholder ?? ''}
						required={field.required}>{field.value ?? ''}</textarea
					>
				{:else if field.type === 'select'}
					<select class="field" name={field.name} required={field.required}>
						{#each field.options ?? [] as opt (opt.value)}
							<option value={opt.value} selected={String(field.value ?? '') === opt.value}>
								{opt.label}
							</option>
						{/each}
					</select>
				{:else if field.type === 'checkbox'}
					<select class="field" name={field.name}>
						<option value="1" selected={Boolean(field.value)}>是</option>
						<option value="0" selected={!field.value}>否</option>
					</select>
				{:else}
					<input
						class="field"
						type={field.type === 'number' ? 'number' : 'text'}
						name={field.name}
						value={field.value ?? ''}
						placeholder={field.placeholder ?? ''}
						required={field.required}
					/>
				{/if}
				{#if field.hint}
					<small class="adm-hint">{field.hint}</small>
				{/if}
			</label>
		{/each}
	</div>

	<div class="adm-form-actions">
		<button type="submit" class="adm-btn adm-btn-primary">{submitLabel}</button>
		{#if cancelHref}
			<a href={cancelHref} class="adm-btn">取消</a>
		{/if}
	</div>
</form>
