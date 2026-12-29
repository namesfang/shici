import { getContext, untrack } from 'svelte';

/** 消息样式类型：toast 为无图标的轻提示 */
export type MessageKind = 'toast' | 'ok' | 'fail' | 'info' | 'warn';

export interface MessageOptions {
	/** 自动关闭时间（毫秒），设为 0 表示不自动关闭 */
	duration?: number;
	/** 是否显示关闭按钮 */
	closable?: boolean;
}

export interface MessageItem {
	id: number;
	kind: MessageKind;
	content: string;
	closable: boolean;
}

export interface MessageApi {
	/** 调用自身等价于 `toast`：显示一条轻提示并返回消息 id */
	(content: string, options?: MessageOptions): number;
	toast(content: string, options?: MessageOptions): number;
	ok(content: string, options?: MessageOptions): number;
	fail(content: string, options?: MessageOptions): number;
	info(content: string, options?: MessageOptions): number;
	warn(content: string, options?: MessageOptions): number;
	/** 关闭指定消息 */
	close(id: number): void;
	/** 关闭当前全部消息 */
	clear(): void;
}

export interface MessageContext {
	readonly api: MessageApi;
	readonly store: MessageStore;
}

export const DEFAULT_MESSAGE_DURATION = 2600;
export const MAX_MESSAGE_COUNT = 5;

const MESSAGE_CONTEXT_KEY = Symbol('ui-message-context');

export function getMessageContextKey() {
	return MESSAGE_CONTEXT_KEY;
}

export class MessageStore {
	items = $state<MessageItem[]>([]);
	#seq = 0;
	#timers: Record<number, ReturnType<typeof setTimeout> | undefined> = {};

	push(kind: MessageKind, content: string, options: MessageOptions = {}): number {
		// 读写队列状态时脱离响应式追踪，避免在 $effect 内调用消息 API 时形成“写入→重跑”循环
		return untrack(() => {
			const id = ++this.#seq;
			this.items.push({ id, kind, content, closable: options.closable ?? false });
			if (this.items.length > MAX_MESSAGE_COUNT) {
				this.close(this.items[0].id);
			}
			const duration = options.duration ?? DEFAULT_MESSAGE_DURATION;
			if (duration > 0) {
				this.#timers[id] = setTimeout(() => this.close(id), duration);
			}
			return id;
		});
	}

	close(id: number) {
		untrack(() => {
			const timer = this.#timers[id];
			if (timer !== undefined) {
				clearTimeout(timer);
				delete this.#timers[id];
			}
			const index = this.items.findIndex((item) => item.id === id);
			if (index !== -1) this.items.splice(index, 1);
		});
	}

	clear() {
		untrack(() => {
			for (const timer of Object.values(this.#timers)) clearTimeout(timer);
			this.#timers = {};
			this.items.length = 0;
		});
	}
}

export function createMessageApi(store: MessageStore): MessageApi {
	const show = (kind: MessageKind) => (content: string, options?: MessageOptions) =>
		store.push(kind, content, options);

	const message = ((content: string, options?: MessageOptions) =>
		store.push('toast', content, options)) as MessageApi;
	message.toast = show('toast');
	message.ok = show('ok');
	message.fail = show('fail');
	message.info = show('info');
	message.warn = show('warn');
	message.close = (id: number) => store.close(id);
	message.clear = () => store.clear();
	return message;
}

/** 从 <MessageProvider> 注入了消息 API，需在组件初始化期间调用 */
export function injectMessage(): MessageApi {
	const context = getContext<MessageContext | undefined>(getMessageContextKey());
	if (!context) {
		throw new Error(
			'未找到 MessageProvider，请先在布局中挂载 <MessageProvider>，再调用 injectMessage()'
		);
	}
	return context.api;
}

/** injectMessage 的简写别名 */
export const inject = injectMessage;

export interface FormMessageOptions {
	/** 判断消息是否为成功提示，默认包含“已”即视为成功 */
	isOk?: (text: string) => boolean;
}

/**
 * 监听表单 action 返回的消息并通过全局消息提示展示。
 * 需在组件初始化期间调用，例如：`useFormMessage(() => form?.message)`。
 */
export function useFormMessage(
	getMessage: () => string | undefined | null,
	options: FormMessageOptions = {}
): void {
	const message = injectMessage();
	const isOk = options.isOk ?? ((text: string) => text.includes('已'));
	$effect(() => {
		const text = getMessage();
		if (!text) return;
		// 避免 effect 追踪消息队列状态（push 会读写 items）导致循环触发
		untrack(() => {
			if (isOk(text)) message.ok(text);
			else message.fail(text);
		});
	});
}
