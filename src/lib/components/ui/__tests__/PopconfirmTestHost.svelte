<script lang="ts">
	import Button from '../Button.svelte';
	import Popconfirm from '../Popconfirm.svelte';

	let result = $state('idle');
	let submitCount = $state(0);
</script>

<div>
	<Popconfirm
		title="删除诗词"
		description="删除后不可恢复，请谨慎操作。"
		okText="删除"
		cancelText="放弃"
		danger
		onconfirm={() => {
			result = 'confirmed';
		}}
		oncancel={() => {
			result = 'cancelled';
		}}
	>
		<Button size="small" danger>删除诗词</Button>
	</Popconfirm>

	<form
		method="POST"
		action="?/delete"
		onsubmit={(event) => {
			event.preventDefault();
			submitCount += 1;
		}}
	>
		<input type="hidden" name="id" value="1" />
		<Popconfirm title="确认删除该记录？" danger>
			<Button htmlType="submit" type="text" size="small" danger>删除记录</Button>
		</Popconfirm>
	</form>

	<p data-testid="result">{result}</p>
	<p data-testid="submit-count">{submitCount}</p>
</div>
