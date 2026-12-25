<script lang="ts">
	import { useFormMessage } from '../message.svelte.js';

	let text = $state('');
	useFormMessage(() => text);
</script>

<button type="button" onclick={() => (text = '已保存')}>成功消息</button>
<button type="button" onclick={() => (text = '操作失败')}>失败消息</button>
