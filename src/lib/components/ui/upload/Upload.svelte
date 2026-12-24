<script module lang="ts">
	export type UploadItemStatus = 'pending' | 'uploading' | 'success' | 'error';
	export type { UploadResult } from './upload.js';

	export interface UploadItem {
		id: string;
		name: string;
		size: number;
		status: UploadItemStatus;
		progress: number;
		url?: string;
		key?: string;
		message?: string;
		preview?: string;
		isImage: boolean;
		file?: File;
	}
</script>

<script lang="ts">
	import { onDestroy } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import {
		CloudUpload,
		FileArchive,
		FileText,
		Image as ImageIcon,
		RotateCcw,
		X
	} from '@lucide/svelte';
	import {
		DEFAULT_UPLOAD_ACCEPT,
		UPLOAD_GROUPS,
		formatFileSize,
		getAcceptAttribute,
		isExtensionAccepted,
		isImageFilename,
		resolveAccept
	} from './upload.js';
	import type { UploadResult } from './upload.js';
	import '../ui.css';

	let {
		accept = [...DEFAULT_UPLOAD_ACCEPT],
		multiple = false,
		disabled = false,
		drag = true,
		maxSize = 20 * 1024 * 1024,
		maxCount = 5,
		folder = 'uploads',
		endpoint = '/api/upload',
		urls = $bindable<string[]>([]),
		name,
		tip = '',
		ariaLabel = '上传文件',
		class: className = '',
		onSuccess,
		onChange,
		onError,
		onRemove
	}: {
		/** 类型规则：默认仅图片 ['image']；如 ['image','office','tallball'] 或 ['image!svg,png'] */
		accept?: string[];
		/** 是否允许多选上传 */
		multiple?: boolean;
		disabled?: boolean;
		/** 是否启用拖拽上传区域，false 时显示紧凑按钮 */
		drag?: boolean;
		/** 单文件大小上限（字节），默认 20MB */
		maxSize?: number;
		/** 最大文件数量（单选时始终为 1），默认 5 */
		maxCount?: number;
		/** OSS 对象存储目录前缀，默认 uploads */
		folder?: string;
		/** 服务端上传接口地址 */
		endpoint?: string;
		/** 已上传成功的 URL 列表，支持 bind:urls */
		urls?: string[];
		/** 若指定，会渲染隐藏 input 用于原生表单提交（多值以逗号连接） */
		name?: string;
		/** 额外提示文案 */
		tip?: string;
		ariaLabel?: string;
		class?: string;
		onSuccess?: (result: UploadResult) => void;
		onChange?: (urls: string[]) => void;
		onError?: (message: string) => void;
		onRemove?: (url: string) => void;
	} = $props();

	const CONCURRENCY = 3;

	let inputEl: HTMLInputElement | undefined = $state();
	let dragActive = $state(false);
	let errorBanner = $state('');
	let dragDepth = 0;

	function urlToItem(url: string): UploadItem {
		let filename = url.split('/').pop() || url;
		try {
			const urlObj = new URL(url, 'https://local.invalid');
			filename = decodeURIComponent(urlObj.pathname.split('/').pop() || filename);
		} catch {
			// 非标准 URL 或转义异常时沿用 URL 最后一段
		}
		return {
			id: `remote-${url}`,
			name: filename,
			size: 0,
			status: 'success',
			progress: 100,
			url,
			isImage: isImageFilename(filename)
		};
	}

	let items = $state<UploadItem[]>(urls.map(urlToItem));
	let lastSyncedSnapshot = $state(urls.join('\n'));
	const requests = new SvelteMap<string, XMLHttpRequest>();
	let activeUploads = 0;

	$effect(() => {
		const snapshot = urls.join('\n');
		if (snapshot === lastSyncedSnapshot) return;
		lastSyncedSnapshot = snapshot;
		const inFlight = items.filter((i) => i.status === 'pending' || i.status === 'uploading');
		items = [...urls.map(urlToItem), ...inFlight];
	});

	let acceptAttr = $derived(getAcceptAttribute(accept));
	let effectiveMaxCount = $derived(multiple ? Math.max(1, maxCount) : 1);
	let acceptSummary = $derived(buildAcceptSummary(accept));

	function buildAcceptSummary(value: string[]): string {
		const labels: string[] = [];
		for (const raw of value) {
			const token = raw.split('!')[0]?.trim().toLowerCase() ?? '';
			if ((token === 'image' || token === 'image/*') && !labels.includes('图片'))
				labels.push('图片');
			if ((token === 'office' || token === 'document') && !labels.includes('办公文档'))
				labels.push('办公文档');
			if (['tarball', 'tallball', 'archive'].includes(token) && !labels.includes('压缩包'))
				labels.push('压缩包');
		}
		if (labels.length > 0) return labels.join('、');
		const exts = resolveAccept(value);
		return exts
			.slice(0, 8)
			.map((ext) => `.${ext}`)
			.join(' ');
	}

	function reportError(message: string) {
		errorBanner = message;
		onError?.(message);
	}

	function revokePreview(item: UploadItem | undefined) {
		if (item?.preview) {
			URL.revokeObjectURL(item.preview);
			item.preview = undefined;
		}
	}

	function syncUrls() {
		const next = items
			.filter((item) => item.status === 'success' && item.url)
			.map((item) => item.url as string);
		lastSyncedSnapshot = next.join('\n');
		urls = next;
		onChange?.(next);
	}

	function openFileDialog() {
		if (disabled) return;
		errorBanner = '';
		inputEl?.click();
	}

	function onZoneKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			openFileDialog();
		}
	}

	function onInputChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const selected = Array.from(input.files ?? []);
		input.value = '';
		handleFiles(selected);
	}

	function handleFiles(files: File[]) {
		if (disabled || files.length === 0) return;
		errorBanner = '';

		const occupied = items.filter((item) => item.status !== 'error').length;
		const capacity = Math.max(0, effectiveMaxCount - occupied);
		if (files.length > capacity) {
			reportError(`最多还能上传 ${capacity} 个文件（上限 ${effectiveMaxCount} 个）`);
		}
		if (capacity === 0) return;

		for (const file of files.slice(0, capacity)) {
			const image = isImageFilename(file.name);
			const item: UploadItem = {
				id: crypto.randomUUID(),
				name: file.name,
				size: file.size,
				status: 'pending',
				progress: 0,
				isImage: image,
				file
			};

			if (!isExtensionAccepted(file.name, accept)) {
				item.status = 'error';
				item.message = '文件格式不符合 accept 规则';
				reportError(`${file.name}：格式不符合当前 accept 规则`);
			} else if (file.size <= 0) {
				item.status = 'error';
				item.message = '不能上传空文件';
				reportError(`${file.name}：空文件不可上传`);
			} else if (file.size > maxSize) {
				item.status = 'error';
				item.message = `超过大小限制（最大 ${formatFileSize(maxSize)}）`;
				reportError(`${file.name}：超过 ${formatFileSize(maxSize)} 大小限制`);
			} else if (image) {
				item.preview = URL.createObjectURL(file);
			}

			items.push(item);
		}

		pumpQueue();
	}

	function pumpQueue() {
		while (activeUploads < CONCURRENCY) {
			const next = items.find((item) => item.status === 'pending');
			if (!next) break;
			next.status = 'uploading';
			activeUploads += 1;
			void uploadItem(next.id).finally(() => {
				activeUploads -= 1;
				requests.delete(next.id);
				pumpQueue();
			});
		}
	}

	function findItem(id: string): UploadItem | undefined {
		return items.find((item) => item.id === id);
	}

	function failItem(id: string, message: string) {
		const current = findItem(id);
		if (!current) return;
		current.status = 'error';
		current.message = message;
		reportError(`${current.name}：${message}`);
	}

	function uploadItem(id: string): Promise<void> {
		const current = findItem(id);
		if (!current?.file) return Promise.resolve();
		const file = current.file;

		return new Promise((resolve) => {
			const xhr = new XMLHttpRequest();
			requests.set(id, xhr);

			const formData = new FormData();
			formData.append('file', file, file.name);
			// 始终携带 accept：空数组表示“不限制类型”，缺省字段则由服务端按默认图片类型处理
			formData.append('accept', JSON.stringify(accept));
			formData.append('folder', folder);
			formData.append('maxSize', String(maxSize));

			xhr.open('POST', endpoint);
			xhr.timeout = 180_000;

			xhr.upload.addEventListener('progress', (event) => {
				const target = findItem(id);
				if (target && event.lengthComputable) {
					target.progress = Math.min(99, Math.round((event.loaded / event.total) * 100));
				}
			});

			xhr.addEventListener('load', () => {
				let data: Partial<UploadResult> & { message?: string } = {};
				try {
					data = JSON.parse(xhr.responseText) as typeof data;
				} catch {
					// 非 JSON 响应（如网关 413 页面）走下方统一错误分支
				}

				if (xhr.status >= 200 && xhr.status < 300 && data.url) {
					const target = findItem(id);
					if (target) {
						target.status = 'success';
						target.progress = 100;
						target.url = data.url;
						if (data.key) target.key = data.key;
						target.message = undefined;
						target.file = undefined;
						revokePreview(target);
					}
					errorBanner = '';
					onSuccess?.({
						key: data.key ?? '',
						url: data.url,
						name: data.name ?? file.name,
						size: data.size ?? file.size,
						type: data.type ?? file.type
					});
					syncUrls();
				} else {
					failItem(id, data.message || `上传失败（HTTP ${xhr.status}）`);
				}
				resolve();
			});

			xhr.addEventListener('error', () => {
				failItem(id, '网络异常，上传失败');
				resolve();
			});

			xhr.addEventListener('timeout', () => {
				failItem(id, '上传超时，请重试');
				resolve();
			});

			xhr.addEventListener('abort', () => resolve());
			xhr.send(formData);
		});
	}

	function retry(item: UploadItem) {
		if (disabled || !item.file || item.status !== 'error') return;
		item.status = 'pending';
		item.message = undefined;
		item.progress = 0;
		errorBanner = '';
		pumpQueue();
	}

	function removeItem(id: string) {
		if (disabled) return;
		const index = items.findIndex((item) => item.id === id);
		if (index < 0) return;
		const target = items[index];
		const req = requests.get(id);
		if (req) {
			requests.delete(id);
			req.abort();
		}
		const removedUrl = target.url;
		revokePreview(target);
		items.splice(index, 1);
		syncUrls();
		if (removedUrl) onRemove?.(removedUrl);
	}

	function isArchiveItem(item: UploadItem): boolean {
		const ext = item.name.split('.').pop()?.toLowerCase() ?? '';
		return (UPLOAD_GROUPS.tarball as readonly string[]).includes(ext);
	}

	function onDragEnter(event: DragEvent) {
		if (!drag || disabled) return;
		event.preventDefault();
		dragDepth += 1;
		dragActive = true;
	}

	function onDragOver(event: DragEvent) {
		if (!drag || disabled) return;
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
	}

	function onDragLeave(event: DragEvent) {
		if (!drag || disabled) return;
		event.preventDefault();
		dragDepth = Math.max(0, dragDepth - 1);
		if (dragDepth === 0) dragActive = false;
	}

	function onDrop(event: DragEvent) {
		if (!drag || disabled) return;
		event.preventDefault();
		dragDepth = 0;
		dragActive = false;
		handleFiles(Array.from(event.dataTransfer?.files ?? []));
	}

	onDestroy(() => {
		for (const xhr of requests.values()) xhr.abort();
		requests.clear();
		for (const item of items) revokePreview(item);
	});
</script>

<div class={['ui-upload', className]}>
	<input
		bind:this={inputEl}
		class="ui-upload-native"
		type="file"
		accept={acceptAttr}
		{multiple}
		{disabled}
		aria-label={ariaLabel}
		onchange={onInputChange}
	/>

	{#if name}
		<input type="hidden" {name} value={multiple ? urls.join(',') : (urls[0] ?? '')} />
	{/if}

	{#if drag}
		<div
			class={['ui-upload-dragger', dragActive && 'is-dragging', disabled && 'is-disabled']}
			role="button"
			tabindex={disabled ? -1 : 0}
			aria-label={ariaLabel}
			aria-disabled={disabled || undefined}
			onclick={openFileDialog}
			onkeydown={onZoneKeydown}
			ondragenter={onDragEnter}
			ondragover={onDragOver}
			ondragleave={onDragLeave}
			ondrop={onDrop}
		>
			<CloudUpload size={32} strokeWidth={1.6} class="ui-upload-dragger-icon" />
			<div class="ui-upload-dragger-title">
				{dragActive ? '松开鼠标开始上传' : '点击或拖拽文件到此区域上传'}
			</div>
			<div class="ui-upload-dragger-hint">
				支持{acceptSummary}，单个不超过 {formatFileSize(maxSize)}
			</div>
			{#if tip}<div class="ui-upload-tip">{tip}</div>{/if}
		</div>
	{:else}
		<button type="button" class="ui-upload-button" {disabled} onclick={openFileDialog}>
			<CloudUpload size={16} strokeWidth={1.8} />
			<span>选择文件</span>
		</button>
		{#if tip}<div class="ui-upload-tip ui-upload-tip-outside">{tip}</div>{/if}
	{/if}

	{#if errorBanner}
		<div class="ui-upload-error-banner" role="alert">{errorBanner}</div>
	{/if}

	{#if items.length > 0}
		<ul class="ui-upload-list" aria-label="文件列表">
			{#each items as item (item.id)}
				<li class={['ui-upload-item', item.status === 'error' && 'is-error']}>
					<span class="ui-upload-thumb">
						{#if item.isImage && (item.url || item.preview)}
							<img src={item.url ?? item.preview} alt={item.name} />
						{:else if isArchiveItem(item)}
							<FileArchive size={20} strokeWidth={1.8} />
						{:else if item.isImage}
							<ImageIcon size={20} strokeWidth={1.8} />
						{:else}
							<FileText size={20} strokeWidth={1.8} />
						{/if}
					</span>

					<div class="ui-upload-info">
						<div class="ui-upload-name" title={item.name}>
							{#if item.url}
								<a href={item.url} target="_blank" rel="noopener noreferrer">{item.name}</a>
							{:else}
								{item.name}
							{/if}
						</div>

						{#if item.status === 'error'}
							<div class="ui-upload-status-text is-error">{item.message || '上传失败'}</div>
						{:else if item.status === 'pending' || item.status === 'uploading'}
							<div class="ui-upload-progress-row">
								<div class="ui-upload-progress" aria-hidden="true">
									<div class="ui-upload-progress-bar" style={`width: ${item.progress}%`}></div>
								</div>
								<span class="ui-upload-percent">
									{item.status === 'pending' ? '排队中' : `${item.progress}%`}
								</span>
							</div>
						{:else}
							<div class="ui-upload-status-text">
								上传成功{#if item.size > 0}
									· {formatFileSize(item.size)}{/if}
							</div>
						{/if}
					</div>

					<div class="ui-upload-actions">
						{#if item.status === 'error' && item.file}
							<button
								type="button"
								class="ui-upload-action"
								{disabled}
								aria-label={`重试上传 ${item.name}`}
								title="重试"
								onclick={() => retry(item)}
							>
								<RotateCcw size={15} strokeWidth={1.8} />
							</button>
						{/if}
						<button
							type="button"
							class="ui-upload-action"
							{disabled}
							aria-label={`移除 ${item.name}`}
							title="移除"
							onclick={() => removeItem(item.id)}
						>
							<X size={16} strokeWidth={1.8} />
						</button>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.ui-upload {
		width: 100%;
		color: var(--ui-color-text);
		font-family: var(--ui-font);
		font-size: var(--ui-font-size);
	}

	.ui-upload-native {
		position: absolute;
		width: 1px;
		height: 1px;
		opacity: 0;
		overflow: hidden;
		pointer-events: none;
	}

	.ui-upload-dragger {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8px;
		padding: 28px 20px;
		border: 1px dashed var(--ui-color-border);
		border-radius: var(--ui-radius-lg);
		background: var(--ui-color-fill);
		text-align: center;
		cursor: pointer;
		transition:
			border-color var(--ui-motion),
			background-color var(--ui-motion);
	}

	.ui-upload-dragger:hover:not(.is-disabled),
	.ui-upload-dragger.is-dragging:not(.is-disabled) {
		border-color: var(--ui-color-primary);
		background: var(--ui-color-primary-bg);
	}

	.ui-upload-dragger:focus-visible {
		outline: none;
		border-color: var(--ui-color-primary);
		box-shadow: 0 0 0 2px var(--ui-color-primary-bg);
	}

	.ui-upload-dragger.is-disabled {
		cursor: not-allowed;
		opacity: 0.6;
	}

	.ui-upload-dragger :global(.ui-upload-dragger-icon) {
		color: var(--ui-color-primary);
	}

	.ui-upload-dragger-title {
		font-size: 15px;
		font-weight: 500;
		color: var(--ui-color-text);
	}

	.ui-upload-dragger-hint {
		font-size: 12px;
		color: var(--ui-color-text-tertiary);
	}

	.ui-upload-tip {
		margin-top: 4px;
		font-size: 12px;
		color: var(--ui-color-text-secondary);
	}

	.ui-upload-tip-outside {
		margin-top: 8px;
	}

	.ui-upload-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		height: var(--ui-control-height-md);
		padding: 0 15px;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		color: var(--ui-color-text);
		cursor: pointer;
		transition:
			border-color var(--ui-motion),
			color var(--ui-motion);
	}

	.ui-upload-button:hover:not(:disabled) {
		border-color: var(--ui-color-primary);
		color: var(--ui-color-primary);
	}

	.ui-upload-button:disabled {
		cursor: not-allowed;
		opacity: 0.6;
	}

	.ui-upload-error-banner {
		margin-top: 10px;
		padding: 7px 12px;
		border: 1px solid var(--ui-color-error);
		border-radius: var(--ui-radius);
		background: var(--ui-color-error-bg);
		color: var(--ui-color-error);
		font-size: 12px;
		line-height: 1.5;
	}

	.ui-upload-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}

	.ui-upload-item {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 8px 12px;
		border: 1px solid var(--ui-color-border);
		border-radius: var(--ui-radius);
		background: var(--ui-color-bg);
		transition: border-color var(--ui-motion);
	}

	.ui-upload-item:hover {
		border-color: var(--ui-color-primary-hover);
	}

	.ui-upload-item.is-error {
		border-color: var(--ui-color-error);
		background: var(--ui-color-error-bg);
	}

	.ui-upload-thumb {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		flex: none;
		border-radius: var(--ui-radius-sm);
		background: var(--ui-color-fill);
		color: var(--ui-color-text-secondary);
		overflow: hidden;
	}

	.ui-upload-thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.ui-upload-info {
		flex: 1;
		min-width: 0;
	}

	.ui-upload-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.ui-upload-name a {
		color: inherit;
		text-decoration: none;
	}

	.ui-upload-name a:hover {
		color: var(--ui-color-primary);
		text-decoration: underline;
	}

	.ui-upload-status-text {
		margin-top: 2px;
		font-size: 12px;
		color: var(--ui-color-text-tertiary);
	}

	.ui-upload-status-text.is-error {
		color: var(--ui-color-error);
	}

	.ui-upload-progress-row {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-top: 6px;
	}

	.ui-upload-progress {
		flex: 1;
		height: 4px;
		border-radius: 999px;
		background: var(--ui-color-split);
		overflow: hidden;
	}

	.ui-upload-progress-bar {
		height: 100%;
		border-radius: inherit;
		background: var(--ui-color-primary);
		transition: width 0.15s ease;
	}

	.ui-upload-percent {
		flex: none;
		font-size: 12px;
		color: var(--ui-color-text-tertiary);
	}

	.ui-upload-actions {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		flex: none;
	}

	.ui-upload-action {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 4px;
		border: 0;
		border-radius: var(--ui-radius-sm);
		background: transparent;
		color: var(--ui-color-text-secondary);
		cursor: pointer;
		transition: background-color var(--ui-motion);
	}

	.ui-upload-action:hover:not(:disabled) {
		background: var(--ui-color-bg-hover);
		color: var(--ui-color-text);
	}

	.ui-upload-action:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
</style>
