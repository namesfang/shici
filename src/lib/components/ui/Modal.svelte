<script module lang="ts">
	export type ModalSize = 'sm' | 'md' | 'lg';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { X } from '@lucide/svelte';
	import './ui.css';

	let {
		open = $bindable(false),
		title = '',
		description = '',
		size = 'md',
		closable = true,
		maskClosable = true,
		ariaLabel,
		class: className = '',
		children,
		footer,
		onclose
	}: {
		open?: boolean;
		title?: string;
		description?: string;
		size?: ModalSize;
		closable?: boolean;
		maskClosable?: boolean;
		ariaLabel?: string;
		class?: string;
		children?: Snippet;
		footer?: Snippet;
		onclose?: () => void;
	} = $props();

	const id = $props.id();
	const titleId = `${id}-title`;
	let dialogEl: HTMLDivElement | undefined = $state();
	let previouslyFocused: HTMLElement | null = null;

	function close() {
		if (!open) return;
		open = false;
		onclose?.();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!open) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
			return;
		}
		if (event.key !== 'Tab' || !dialogEl) return;
		const focusable = Array.from(
			dialogEl.querySelectorAll<HTMLElement>(
				'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
			)
		).filter((el) => el.offsetParent !== null);
		if (focusable.length === 0) {
			event.preventDefault();
			dialogEl.focus();
			return;
		}
		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		if (
			event.shiftKey &&
			(document.activeElement === first || document.activeElement === dialogEl)
		) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}

	$effect(() => {
		if (!open) return;
		previouslyFocused =
			document.activeElement instanceof HTMLElement ? document.activeElement : null;
		const originalOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		queueMicrotask(() => dialogEl?.focus());
		return () => {
			document.body.style.overflow = originalOverflow;
			previouslyFocused?.focus();
		};
	});
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<div class={['ui-modal-layer', className]}>
		<button
			type="button"
			class="ui-modal-mask"
			aria-label="关闭弹窗"
			tabindex="-1"
			onclick={() => {
				if (maskClosable) close();
			}}
		></button>
		<div
			bind:this={dialogEl}
			class={['ui-modal', `ui-modal-${size}`]}
			role="dialog"
			aria-modal="true"
			aria-label={ariaLabel || undefined}
			aria-labelledby={ariaLabel ? undefined : title ? titleId : undefined}
			tabindex="-1"
		>
			{#if title || description || closable}
				<header class="ui-modal-head">
					<div class="ui-modal-heading">
						{#if title}
							<h2 id={titleId} class="ui-modal-title">{title}</h2>
						{/if}
						{#if description}
							<p class="ui-modal-desc">{description}</p>
						{/if}
					</div>
					{#if closable}
						<button type="button" class="ui-modal-close" aria-label="关闭" onclick={close}>
							<X size={18} strokeWidth={1.7} />
						</button>
					{/if}
				</header>
			{/if}
			<div class="ui-modal-body">
				{@render children?.()}
			</div>
			{#if footer}
				<footer class="ui-modal-footer">{@render footer()}</footer>
			{/if}
		</div>
	</div>
{/if}

<style>
	.ui-modal-layer {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: grid;
		place-items: center;
		padding: 20px;
	}

	.ui-modal-mask {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		background: var(--ui-color-mask);
		cursor: default;
	}

	.ui-modal {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		width: min(100%, 560px);
		max-height: calc(100vh - 40px);
		background: var(--ui-color-bg);
		color: var(--ui-color-text);
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius-lg);
		box-shadow: var(--ui-shadow-md);
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		overflow: hidden;
		animation: ui-modal-pop 0.18s ease-out;
	}

	.ui-modal:focus {
		outline: none;
	}

	.ui-modal-sm {
		width: min(100%, 420px);
	}

	.ui-modal-lg {
		width: min(100%, 760px);
	}

	.ui-modal-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		flex: none;
		padding: 18px 22px 14px;
		border-bottom: 1px solid var(--ui-color-split);
	}

	.ui-modal-heading {
		min-width: 0;
	}

	.ui-modal-title {
		font-size: 16px;
		font-weight: 600;
		line-height: 1.5;
		letter-spacing: 0.04em;
		color: var(--ui-color-text);
	}

	.ui-modal-desc {
		margin-top: 2px;
		font-size: 12px;
		line-height: 1.6;
		color: var(--ui-color-text-tertiary);
	}

	.ui-modal-close {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex: none;
		width: 30px;
		height: 30px;
		border: 1px solid transparent;
		border-radius: var(--ui-radius);
		background: transparent;
		color: var(--ui-color-text-tertiary);
		cursor: pointer;
		transition:
			color var(--ui-motion),
			background var(--ui-motion),
			border-color var(--ui-motion);
	}

	.ui-modal-close:hover {
		border-color: var(--ui-color-border);
		background: var(--ui-color-bg-hover);
		color: var(--ui-color-text);
	}

	.ui-modal-body {
		flex: 1;
		min-height: 0;
		padding: 18px 22px 20px;
		overflow-y: auto;
	}

	.ui-modal-footer {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 10px;
		flex: none;
		padding: 12px 22px;
		border-top: 1px solid var(--ui-color-split);
	}

	@keyframes ui-modal-pop {
		from {
			opacity: 0;
			transform: translateY(8px) scale(0.98);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ui-modal {
			animation: none;
		}
	}

	@media (max-width: 680px) {
		.ui-modal-layer {
			padding: 12px;
		}

		.ui-modal {
			max-height: calc(100vh - 24px);
		}

		.ui-modal-head {
			padding: 14px 16px 12px;
		}

		.ui-modal-body {
			padding: 14px 16px 16px;
		}

		.ui-modal-footer {
			padding: 12px 16px;
		}
	}
</style>
