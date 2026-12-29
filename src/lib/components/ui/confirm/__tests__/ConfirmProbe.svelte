<script lang="ts">
	import { useConfirm, type ConfirmOptions } from '../confirm.svelte.js';

	const confirm = useConfirm();
	let result = $state('');

	async function ask(options?: ConfirmOptions | string) {
		result = String(await confirm(options));
	}
</script>

<div>
	<button type="button" onclick={() => ask('确定删除这条记录吗？')}>字符串确认</button>
	<button
		type="button"
		onclick={() =>
			ask({
				title: '删除朝代',
				content: '删除后不可恢复，确定继续吗？',
				okText: '删除',
				danger: true
			})}
	>
		危险确认
	</button>
	<button
		type="button"
		onclick={() => ask({ title: '遮罩不可关闭', content: '正文', maskClosable: false })}
	>
		遮罩不可关闭
	</button>
	<p data-testid="result">{result}</p>
</div>
