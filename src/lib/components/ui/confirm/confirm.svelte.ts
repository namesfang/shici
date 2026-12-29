import { getContext, untrack } from 'svelte';

export interface ConfirmOptions {
	/** 标题，默认“请确认” */
	title?: string;
	/** 正文内容 */
	content?: string;
	/** 确认按钮文案，默认“确定” */
	okText?: string;
	/** 取消按钮文案，默认“取消” */
	cancelText?: string;
	/** 是否显示取消按钮，默认 true */
	showCancel?: boolean;
	/** 确认按钮是否使用危险样式（红色），默认 false */
	danger?: boolean;
	/** 是否显示右上角关闭按钮，默认 true */
	closable?: boolean;
	/** 是否允许点击遮罩关闭，默认 true */
	maskClosable?: boolean;
}

export interface ConfirmItem {
	id: number;
	title: string;
	content: string;
	okText: string;
	cancelText: string;
	showCancel: boolean;
	danger: boolean;
	closable: boolean;
	maskClosable: boolean;
}

export interface ConfirmApi {
	/** 弹出确认框；返回 true 表示点击了确认，false 表示取消/关闭 */
	(options?: ConfirmOptions | string): Promise<boolean>;
	/** 与直接调用等价 */
	confirm(options?: ConfirmOptions | string): Promise<boolean>;
}

export interface ConfirmContext {
	readonly api: ConfirmApi;
	readonly store: ConfirmStore;
}

export const DEFAULT_CONFIRM_TITLE = '请确认';
export const DEFAULT_CONFIRM_OK_TEXT = '确定';
export const DEFAULT_CONFIRM_CANCEL_TEXT = '取消';

const CONFIRM_CONTEXT_KEY = Symbol('ui-confirm-context');

export function getConfirmContextKey() {
	return CONFIRM_CONTEXT_KEY;
}

export class ConfirmStore {
	current = $state<ConfirmItem | null>(null);
	#seq = 0;
	#resolver: ((confirmed: boolean) => void) | null = null;

	/**
	 * 弹出确认框。同一时间只保留一个确认框；若已有确认框未关闭，旧请求会以 false 结束。
	 */
	ask(options: ConfirmOptions | string = {}): Promise<boolean> {
		// 与 MessageStore 一致：脱离响应式追踪，避免在 $effect 内调用时形成循环
		return untrack(() => {
			this.#settle(false);
			const normalized = typeof options === 'string' ? { content: options } : options;
			const id = ++this.#seq;
			this.current = {
				id,
				title: normalized.title ?? DEFAULT_CONFIRM_TITLE,
				content: normalized.content ?? '',
				okText: normalized.okText ?? DEFAULT_CONFIRM_OK_TEXT,
				cancelText: normalized.cancelText ?? DEFAULT_CONFIRM_CANCEL_TEXT,
				showCancel: normalized.showCancel ?? true,
				danger: normalized.danger ?? false,
				closable: normalized.closable ?? true,
				maskClosable: normalized.maskClosable ?? true
			};
			return new Promise<boolean>((resolve) => {
				this.#resolver = resolve;
			});
		});
	}

	/** 以确认结束当前确认框 */
	confirm() {
		this.#settle(true);
	}

	/** 以取消结束当前确认框 */
	cancel() {
		this.#settle(false);
	}

	#settle(confirmed: boolean) {
		const resolver = this.#resolver;
		this.#resolver = null;
		this.current = null;
		resolver?.(confirmed);
	}
}

export function createConfirmApi(store: ConfirmStore): ConfirmApi {
	const confirm = ((options?: ConfirmOptions | string) => store.ask(options)) as ConfirmApi;
	confirm.confirm = (options?: ConfirmOptions | string) => store.ask(options);
	return confirm;
}

/** 从 <ConfirmProvider> 注入全局确认 API，需在组件初始化期间调用 */
export function useConfirm(): ConfirmApi {
	const context = getContext<ConfirmContext | undefined>(getConfirmContextKey());
	if (!context) {
		throw new Error(
			'未找到 ConfirmProvider，请先在布局中挂载 <ConfirmProvider>，再调用 useConfirm()'
		);
	}
	return context.api;
}

/** useConfirm 的别名，与 message 的 injectMessage 命名保持一致 */
export const injectConfirm = useConfirm;
