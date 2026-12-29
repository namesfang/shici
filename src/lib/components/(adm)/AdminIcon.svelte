<script lang="ts">
	import { ADMIN_ICONS, DEFAULT_ADMIN_ICON, isAdminIconName } from './admin-icons.js';

	let {
		name,
		size = 16,
		strokeWidth = 1.6
	}: { name: string; size?: number; strokeWidth?: number } = $props();

	let Icon = $derived(isAdminIconName(name) ? ADMIN_ICONS[name] : ADMIN_ICONS[DEFAULT_ADMIN_ICON]);
</script>

<Icon {size} {strokeWidth} />
