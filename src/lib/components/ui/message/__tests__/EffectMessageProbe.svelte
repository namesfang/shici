<script lang="ts">
	import { inject } from '../message.svelte.js';

	const message = inject();
	let done = $state(false);

	$effect(() => {
		if (!done) return;
		message.ok('已退出登录，正在返回首页…');
	});
</script>

<button type="button" onclick={() => (done = true)}>退出</button>
