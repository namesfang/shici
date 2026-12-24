import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Upload from './Upload.svelte';

type XhrListener = () => void;

class FakeXMLHttpRequest {
	static instances: FakeXMLHttpRequest[] = [];
	upload = { addEventListener: () => {} };
	status = 201;
	responseText = '';
	timeout = 0;
	private listeners: Record<string, XhrListener[]> = {};

	constructor() {
		FakeXMLHttpRequest.instances.push(this);
	}

	addEventListener(type: string, listener: XhrListener) {
		(this.listeners[type] ??= []).push(listener);
	}

	open() {}

	send() {
		this.responseText = JSON.stringify({
			key: 'uploads/2026/12/24/abc.jpg',
			url: 'https://example-bucket.oss-cn-shanghai.aliyuncs.com/abc.jpg',
			name: 'photo.jpg',
			size: 4,
			type: 'image/jpeg'
		});
		queueMicrotask(() => {
			for (const listener of this.listeners['load'] ?? []) listener();
		});
	}

	abort() {}
}

function selectFile(file: File) {
	const input = document.querySelector<HTMLInputElement>('input[type="file"]');
	if (!input) throw new Error('未找到文件输入框');
	Object.defineProperty(input, 'files', { configurable: true, value: [file] });
	input.dispatchEvent(new Event('change', { bubbles: true }));
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('Upload.svelte', () => {
	it('按 accept 过滤 svg/png，并成功上传允许的 jpg', async () => {
		FakeXMLHttpRequest.instances = [];
		vi.stubGlobal('XMLHttpRequest', FakeXMLHttpRequest);
		const onSuccess = vi.fn();
		const onChange = vi.fn();

		await render(Upload, {
			accept: ['image!svg,png'],
			onSuccess,
			onChange
		});

		const input = document.querySelector<HTMLInputElement>('input[type="file"]');
		expect(input?.accept).toContain('.jpg');
		expect(input?.accept).not.toContain('.svg');
		expect(input?.accept).not.toContain('.png');

		selectFile(new File(['x'], 'icon.svg', { type: 'image/svg+xml' }));
		await expect.element(page.getByText('文件格式不符合 accept 规则')).toBeInTheDocument();
		expect(FakeXMLHttpRequest.instances).toHaveLength(0);

		selectFile(new File(['data'], 'photo.jpg', { type: 'image/jpeg' }));
		await expect
			.element(page.getByRole('link', { name: 'photo.jpg' }))
			.toHaveAttribute('href', 'https://example-bucket.oss-cn-shanghai.aliyuncs.com/abc.jpg');
		expect(FakeXMLHttpRequest.instances).toHaveLength(1);
		expect(onSuccess).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenLastCalledWith([
			'https://example-bucket.oss-cn-shanghai.aliyuncs.com/abc.jpg'
		]);
	});

	it('未传 accept 时默认只允许图片类型', async () => {
		const { container } = await render(Upload);

		const input = container.querySelector<HTMLInputElement>('input[type="file"]');
		expect(input?.accept).toContain('.jpg');
		expect(input?.accept).not.toContain('.pdf');
		expect(input?.accept).not.toContain('.zip');
	});
});
