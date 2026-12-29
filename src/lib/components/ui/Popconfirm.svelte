<script module lang="ts">
	export type PopconfirmPlacement = 'top' | 'bottom' | 'left' | 'right';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import Button from './Button.svelte';
	import './ui.css';

	let {
		title = '请确认',
		description = '',
		okText = '确定',
		cancelText = '取消',
		danger = false,
		placement = 'top',
		disabled = false,
		open = $bindable(false),
		class: className = '',
		children,
		onconfirm,
		oncancel,
		onopenchange
	}: {
		/** 气泡标题 */
		title?: string;
		/** 补充说明文案 */
		description?: string;
		/** 确认按钮文案，默认“确定” */
		okText?: string;
		/** 取消按钮文案，默认“取消” */
		cancelText?: string;
		/** 确认按钮是否使用危险样式（红色），默认 false */
		danger?: boolean;
		/** 气泡优先展示的位置，空间不足时会自动翻转，默认 top */
		placement?: PopconfirmPlacement;
		/** 禁用后点击触发器不再弹出气泡，默认 false */
		disabled?: boolean;
		/** 受控展开状态 */
		open?: boolean;
		class?: string;
		/** 触发器内容，点击后弹出确认气泡 */
		children?: Snippet;
		/** 点击确认后的回调，可返回 Promise 以展示加载状态；未提供时自动提交最近的上级表单 */
		onconfirm?: () => void | Promise<void>;
		/** 点击取消、按 Esc 关闭时触发 */
		oncancel?: () => void;
		/** 展开状态变化时触发 */
		onopenchange?: (open: boolean) => void;
	} = $props();

	const id = $props.id();
	const titleId = `${id}-title`;
	const descId = `${id}-desc`;

	const GAP = 10;
	const VIEWPORT_PADDING = 8;
	const ARROW_INSET = 16;

	let triggerEl: HTMLSpanElement | undefined = $state();
	let panelEl: HTMLDivElement | undefined = $state();
	let loading = $state(false);
	let positioned = $state(false);
	let actualPlacement = $state<PopconfirmPlacement>('top');
	let panelPosition = $state({ left: 0, top: 0, arrow: 0 });

	function clamp(value: number, min: number, max: number) {
		return Math.min(Math.max(value, min), max);
	}

	function setOpen(next: boolean) {
		if (open === next) return;
		open = next;
		onopenchange?.(next);
	}

	function close(restoreFocus = false) {
		if (!open) return;
		loading = false;
		positioned = false;
		setOpen(false);
		if (restoreFocus) triggerEl?.focus();
	}

	function handleCancel() {
		if (loading) return;
		close(true);
		oncancel?.();
	}

	async function handleConfirm() {
		if (loading) return;
		if (!onconfirm) {
			const form = triggerEl?.closest('form');
			close(true);
			form?.requestSubmit();
			return;
		}
		const result = onconfirm();
		if (result && typeof result.then === 'function') {
			loading = true;
			try {
				await result;
			} catch {
				loading = false;
				return;
			}
			loading = false;
		}
		close(true);
	}

	function updatePosition() {
		if (!triggerEl || !panelEl) return;
		const triggerRect = triggerEl.getBoundingClientRect();
		const panelRect = panelEl.getBoundingClientRect();
		const viewportWidth = window.innerWidth;
		const viewportHeight = window.innerHeight;

		let next: PopconfirmPlacement = placement;
		if (next === 'top' && triggerRect.top - panelRect.height - GAP < VIEWPORT_PADDING) {
			next = 'bottom';
		} else if (
			next === 'bottom' &&
			triggerRect.bottom + panelRect.height + GAP > viewportHeight - VIEWPORT_PADDING
		) {
			next = 'top';
		} else if (next === 'left' && triggerRect.left - panelRect.width - GAP < VIEWPORT_PADDING) {
			next = 'right';
		} else if (
			next === 'right' &&
			triggerRect.right + panelRect.width + GAP > viewportWidth - VIEWPORT_PADDING
		) {
			next = 'left';
		}

		const triggerCenterX = triggerRect.left + triggerRect.width / 2;
		const triggerCenterY = triggerRect.top + triggerRect.height / 2;
		let left: number;
		let top: number;
		let arrow: number;

		if (next === 'top' || next === 'bottom') {
			const maxLeft = Math.max(
				VIEWPORT_PADDING,
				viewportWidth - panelRect.width - VIEWPORT_PADDING
			);
			left = clamp(triggerCenterX - panelRect.width / 2, VIEWPORT_PADDING, maxLeft);
			top = next === 'top' ? triggerRect.top - panelRect.height - GAP : triggerRect.bottom + GAP;
			top = clamp(
				top,
				VIEWPORT_PADDING,
				Math.max(VIEWPORT_PADDING, viewportHeight - panelRect.height - VIEWPORT_PADDING)
			);
			arrow = clamp(
				triggerCenterX - left,
				ARROW_INSET,
				Math.max(ARROW_INSET, panelRect.width - ARROW_INSET)
			);
		} else {
			const maxTop = Math.max(
				VIEWPORT_PADDING,
				viewportHeight - panelRect.height - VIEWPORT_PADDING
			);
			top = clamp(triggerCenterY - panelRect.height / 2, VIEWPORT_PADDING, maxTop);
			left = next === 'left' ? triggerRect.left - panelRect.width - GAP : triggerRect.right + GAP;
			left = clamp(
				left,
				VIEWPORT_PADDING,
				Math.max(VIEWPORT_PADDING, viewportWidth - panelRect.width - VIEWPORT_PADDING)
			);
			arrow = clamp(
				triggerCenterY - top,
				ARROW_INSET,
				Math.max(ARROW_INSET, panelRect.height - ARROW_INSET)
			);
		}

		actualPlacement = next;
		panelPosition = { left: Math.round(left), top: Math.round(top), arrow: Math.round(arrow) };
		positioned = true;
	}

	function handlePointerDown(event: PointerEvent) {
		if (!open) return;
		const target = event.target as Node | null;
		if (target && (panelEl?.contains(target) || triggerEl?.contains(target))) return;
		close(false);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		event.preventDefault();
		if (loading) return;
		close(true);
		oncancel?.();
	}

	$effect(() => {
		if (!open || !panelEl || !triggerEl) return;
		updatePosition();
		panelEl.focus({ preventScroll: true });

		const reposition = () => updatePosition();
		window.addEventListener('resize', reposition);
		window.addEventListener('scroll', reposition, true);
		document.addEventListener('pointerdown', handlePointerDown, true);
		window.addEventListener('keydown', handleKeydown);
		return () => {
			window.removeEventListener('resize', reposition);
			window.removeEventListener('scroll', reposition, true);
			document.removeEventListener('pointerdown', handlePointerDown, true);
			window.removeEventListener('keydown', handleKeydown);
		};
	});

	/** 点击触发器：阻止原生提交/跳转，确认后再提交最近的上级表单 */
	function trigger(node: HTMLElement) {
		triggerEl = node;
		const handleClick = (event: MouseEvent) => {
			if (disabled) return;
			event.preventDefault();
			if (open) close(false);
			else setOpen(true);
		};
		node.addEventListener('click', handleClick);
		return () => {
			node.removeEventListener('click', handleClick);
			if (triggerEl === node) triggerEl = undefined;
		};
	}

	/** 将气泡挂载到 body，避免被表格等 overflow 容器裁切 */
	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return () => {
			node.remove();
		};
	}

	const panelStyle = $derived(
		[
			`left:${panelPosition.left}px`,
			`top:${panelPosition.top}px`,
			`--ui-popconfirm-arrow:${panelPosition.arrow}px`,
			positioned ? '' : 'visibility:hidden'
		]
			.filter(Boolean)
			.join(';')
	);
</script>

<span class={['ui-popconfirm-trigger', className]} {@attach trigger}>
	{@render children?.()}
</span>

{#if open}
	<div
		bind:this={panelEl}
		{@attach portal}
		class="ui-popconfirm-panel"
		role="dialog"
		aria-labelledby={title ? titleId : undefined}
		aria-label={title ? undefined : '确认操作'}
		aria-describedby={description ? descId : undefined}
		data-placement={actualPlacement}
		style={panelStyle}
		tabindex="-1"
	>
		{#if title}
			<p id={titleId} class="ui-popconfirm-title">{title}</p>
		{/if}
		{#if description}
			<p id={descId} class="ui-popconfirm-desc">{description}</p>
		{/if}
		<div class="ui-popconfirm-actions">
			<Button size="small" onclick={handleCancel} disabled={loading}>{cancelText}</Button>
			<Button size="small" type="primary" {danger} {loading} onclick={handleConfirm}>
				{okText}
			</Button>
		</div>
	</div>
{/if}

<style>
	.ui-popconfirm-trigger {
		display: inline-flex;
		max-width: 100%;
	}

	.ui-popconfirm-panel {
		position: fixed;
		z-index: 110;
		box-sizing: border-box;
		width: max-content;
		min-width: 200px;
		max-width: min(320px, calc(100vw - 16px));
		padding: 12px 14px;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius-lg);
		background: var(--ui-color-bg);
		color: var(--ui-color-text);
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
		line-height: 1.5;
		box-shadow: var(--ui-shadow-md);
	}

	.ui-popconfirm-panel:focus {
		outline: none;
	}

	.ui-popconfirm-panel::before {
		content: '';
		position: absolute;
		box-sizing: border-box;
		width: 8px;
		height: 8px;
		background: var(--ui-color-bg);
		border: 1px solid var(--ui-color-border);
		transform: rotate(45deg);
		pointer-events: none;
	}

	.ui-popconfirm-panel[data-placement='top']::before {
		bottom: -5px;
		left: calc(var(--ui-popconfirm-arrow, 50%) - 4px);
		border-top: 0;
		border-left: 0;
	}

	.ui-popconfirm-panel[data-placement='bottom']::before {
		top: -5px;
		left: calc(var(--ui-popconfirm-arrow, 50%) - 4px);
		border-bottom: 0;
		border-right: 0;
	}

	.ui-popconfirm-panel[data-placement='left']::before {
		right: -5px;
		top: calc(var(--ui-popconfirm-arrow, 50%) - 4px);
		border-bottom: 0;
		border-left: 0;
	}

	.ui-popconfirm-panel[data-placement='right']::before {
		left: -5px;
		top: calc(var(--ui-popconfirm-arrow, 50%) - 4px);
		border-top: 0;
		border-right: 0;
	}

	.ui-popconfirm-title {
		margin: 0;
		color: var(--ui-color-text);
		font-size: 14px;
		font-weight: 600;
		line-height: 1.5;
		word-break: break-word;
	}

	.ui-popconfirm-desc {
		margin: 4px 0 0;
		color: var(--ui-color-text-secondary);
		font-size: 13px;
		line-height: 1.6;
		word-break: break-word;
	}

	.ui-popconfirm-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 12px;
	}
</style>
