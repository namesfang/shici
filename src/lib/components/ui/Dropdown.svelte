<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { DropdownItem, DropdownSize } from './dropdown.js';

	let {
		items,
		label = '菜单',
		align = 'end',
		size = 'middle',
		bordered = true,
		triggerHref,
		children
	}: {
		items: DropdownItem[];
		label?: string;
		align?: 'start' | 'end';
		size?: DropdownSize;
		/** 是否显示触发器边框，默认 true；为 false 时触发器无边框 */
		bordered?: boolean;
		/** 设置后触发器渲染为链接，点击跳转到该地址，悬停 / 方向键仍可展开菜单 */
		triggerHref?: string;
		children: Snippet;
	} = $props();

	const OPEN_DELAY = 60;
	const CLOSE_DELAY = 140;

	let open = $state(false);
	let root: HTMLDivElement | undefined = $state();
	let triggerEl: HTMLElement | undefined = $state();
	let menuEl: HTMLDivElement | undefined = $state();
	let timer: ReturnType<typeof setTimeout> | undefined;

	function clearTimer() {
		if (timer !== undefined) {
			clearTimeout(timer);
			timer = undefined;
		}
	}

	function openNow() {
		clearTimer();
		open = true;
	}

	function close() {
		clearTimer();
		open = false;
	}

	function toggle() {
		if (open) close();
		else openNow();
	}

	function handlePointerEnter(event: PointerEvent) {
		if (event.pointerType !== 'mouse') return;
		clearTimer();
		if (!open) timer = setTimeout(() => (open = true), OPEN_DELAY);
	}

	function handlePointerLeave(event: PointerEvent) {
		if (event.pointerType !== 'mouse' || !open) return;
		clearTimer();
		timer = setTimeout(() => (open = false), CLOSE_DELAY);
	}

	function handleFocusOut(event: FocusEvent) {
		if (!open) return;
		const next = event.relatedTarget as Node | null;
		if (!next || !root?.contains(next)) close();
	}

	function handleWindowPointerDown(event: PointerEvent) {
		if (open && root && !root.contains(event.target as Node)) close();
	}

	function handleWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && open) {
			close();
			triggerEl?.focus();
		}
	}

	function focusItem(index: number) {
		const nodes = menuEl?.querySelectorAll<HTMLElement>('[role="menuitem"]');
		if (!nodes?.length) return;
		nodes[(index + nodes.length) % nodes.length]?.focus();
	}

	function handleTriggerKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			openNow();
			requestAnimationFrame(() => focusItem(0));
		}
	}

	$effect(() => () => clearTimer());
</script>

<svelte:window onpointerdown={handleWindowPointerDown} onkeydown={handleWindowKeydown} />

<div
	class={[
		'dropdown',
		`align-${align}`,
		`size-${size}`,
		!bordered && 'borderless',
		open && 'is-open'
	]}
	role="group"
	bind:this={root}
	onpointerenter={handlePointerEnter}
	onpointerleave={handlePointerLeave}
	onfocusout={handleFocusOut}
>
	{#if triggerHref}
		<a
			href={triggerHref}
			class="dropdown-trigger"
			bind:this={triggerEl}
			aria-haspopup="menu"
			aria-expanded={open}
			aria-label={label}
			onkeydown={handleTriggerKeydown}
		>
			{@render children()}
		</a>
	{:else}
		<button
			type="button"
			class="dropdown-trigger"
			bind:this={triggerEl}
			aria-haspopup="menu"
			aria-expanded={open}
			aria-label={label}
			onclick={toggle}
			onkeydown={handleTriggerKeydown}
		>
			{@render children()}
		</button>
	{/if}

	<div class="dropdown-menu" role="menu" aria-label={label} bind:this={menuEl} inert={!open}>
		{#each items as item (item.label)}
			{#if item.href && item.post}
				<form method="POST" action={item.href} role="none">
					<button
						type="submit"
						class={['dropdown-item', item.danger && 'danger']}
						role="menuitem"
						onclick={() => close()}
					>
						{item.label}
					</button>
				</form>
			{:else if item.href}
				<a
					href={item.href}
					class={['dropdown-item', item.danger && 'danger']}
					role="menuitem"
					onclick={(event) => {
						item.onclick?.(event);
						close();
					}}
				>
					{item.label}
				</a>
			{:else}
				<button
					type="button"
					class={['dropdown-item', item.danger && 'danger']}
					role="menuitem"
					onclick={(event) => {
						item.onclick?.(event);
						close();
					}}
				>
					{item.label}
				</button>
			{/if}
		{/each}
	</div>
</div>

<style>
	.dropdown {
		position: relative;
		display: inline-flex;
	}

	.dropdown-trigger {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 3px 11px 3px 3px;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--paper-raised);
		color: var(--ink-soft);
		text-decoration: none;
		font-family: var(--font-sans);
		font-size: 13px;
		line-height: 1.4;
		transition:
			color 0.2s,
			border-color 0.2s,
			background 0.2s,
			box-shadow 0.2s;
	}

	.dropdown-trigger:hover,
	.dropdown.is-open .dropdown-trigger {
		color: var(--cinnabar);
		border-color: var(--cinnabar);
		background: var(--cinnabar-wash);
	}

	.dropdown-trigger:focus-visible {
		outline: 2px solid var(--cinnabar);
		outline-offset: 2px;
	}

	.dropdown.borderless .dropdown-trigger {
		border-color: transparent;
		background: transparent;
	}

	.dropdown.borderless .dropdown-trigger:hover,
	.dropdown.borderless.is-open .dropdown-trigger {
		border-color: transparent;
		background: var(--cinnabar-wash);
	}

	.dropdown-menu {
		position: absolute;
		top: calc(100% + 8px);
		z-index: 60;
		min-width: 148px;
		padding: 6px;
		display: flex;
		flex-direction: column;
		gap: 2px;
		background: var(--paper-raised);
		border: 1px solid var(--line);
		border-radius: var(--radius-lg);
		box-shadow: var(--shadow-md);
		opacity: 0;
		visibility: hidden;
		transform: translateY(-4px);
		transition:
			opacity 0.16s ease,
			transform 0.16s ease,
			visibility 0.16s;
	}

	/* 填补触发器与菜单之间的空隙，避免鼠标移入菜单途中触发关闭 */
	.dropdown-menu::before {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: -10px;
		height: 10px;
	}

	.dropdown.is-open .dropdown-menu {
		opacity: 1;
		visibility: visible;
		transform: translateY(0);
	}

	.dropdown.align-end .dropdown-menu {
		right: 0;
	}

	.dropdown.align-start .dropdown-menu {
		left: 0;
	}

	.dropdown-menu form {
		margin: 0;
		display: flex;
	}

	.dropdown-item {
		display: flex;
		align-items: center;
		width: 100%;
		padding: 8px 12px;
		border-radius: var(--radius);
		color: var(--ink-soft);
		font-family: var(--font-sans);
		font-size: 13px;
		line-height: 1.4;
		text-align: left;
		white-space: nowrap;
		transition:
			background 0.16s,
			color 0.16s;
	}

	.dropdown-item:hover,
	.dropdown-item:focus-visible {
		background: var(--cinnabar-wash);
		color: var(--cinnabar);
		outline: none;
	}

	.dropdown-item.danger {
		color: var(--cinnabar);
	}

	.dropdown-item.danger:hover,
	.dropdown-item.danger:focus-visible {
		background: var(--cinnabar);
		color: var(--ink-inverse);
	}

	.dropdown.size-small .dropdown-trigger {
		gap: 6px;
		padding: 1px 8px 1px 1px;
		font-size: 12px;
	}

	.dropdown.size-small .dropdown-menu {
		min-width: 128px;
		padding: 4px;
	}

	.dropdown.size-small .dropdown-item {
		padding: 6px 10px;
		font-size: 12px;
	}

	.dropdown.size-large .dropdown-trigger {
		gap: 10px;
		padding: 5px 14px 5px 5px;
		font-size: 14px;
	}

	.dropdown.size-large .dropdown-menu {
		min-width: 168px;
		padding: 8px;
	}

	.dropdown.size-large .dropdown-item {
		padding: 10px 14px;
		font-size: 14px;
	}
</style>
