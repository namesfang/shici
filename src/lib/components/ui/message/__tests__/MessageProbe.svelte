<script lang="ts">
	import { inject } from '../message.svelte.js';

	const message = inject();
</script>

<div>
	<button type="button" onclick={() => message('默认提示', { duration: 0 })}>默认</button>
	<button type="button" onclick={() => message.toast('Toast 消息', { duration: 0 })}>toast</button>
	<button type="button" onclick={() => message.ok('操作成功', { duration: 0 })}>ok</button>
	<button type="button" onclick={() => message.fail('操作失败', { duration: 0 })}>fail</button>
	<button type="button" onclick={() => message.info('说明信息', { duration: 0 })}>info</button>
	<button type="button" onclick={() => message.warn('警告信息', { duration: 0 })}>warn</button>
	<button type="button" onclick={() => message.ok('可关闭提示', { duration: 0, closable: true })}>
		可关闭
	</button>
</div>
