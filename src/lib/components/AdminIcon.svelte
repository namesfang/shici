<script lang="ts">
	import {
		BookOpen,
		FileText,
		Flag,
		Group,
		House,
		Layers,
		LayoutGrid,
		List,
		Quote,
		Settings,
		Shield,
		SquarePen,
		Star,
		UserRound,
		UsersRound,
		type LucideIcon
	} from '@lucide/svelte';

	let {
		name,
		size = 16,
		strokeWidth = 1.6
	}: { name: string; size?: number; strokeWidth?: number } = $props();

	const icons: Record<string, LucideIcon> = {
		House,
		Star,
		SquarePen,
		FileText,
		BookOpen,
		LayoutGrid,
		UserRound,
		UsersRound,
		Layers,
		Quote,
		Flag,
		Shield,
		Group,
		List,
		Settings
	};

	let Icon = $derived(icons[name] ?? FileText);
</script>

<Icon {size} {strokeWidth} />
