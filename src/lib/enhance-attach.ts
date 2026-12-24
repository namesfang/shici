import { enhance } from '$app/forms';

/** Svelte 5 附件形式包装 SvelteKit enhance，避免已弃用的 use: 指令 */
export function enhanceAttach(node: HTMLFormElement): () => void {
	const controller = enhance(node);
	return () => controller.destroy();
}
