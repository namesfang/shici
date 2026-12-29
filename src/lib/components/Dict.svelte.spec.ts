import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Dict from './Dict.svelte';

describe('Dict.svelte', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('loads options from /adm/public/dict/[key] and emits selected value', async () => {
		let resolveFetch: ((response: Response) => void) | undefined;
		const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(
			() =>
				new Promise<Response>((resolve) => {
					resolveFetch = resolve;
				})
		);
		vi.stubGlobal('fetch', fetchMock);
		const onchange = vi.fn();

		await render(Dict, { dictKey: 'correction_type', placeholder: '选择纠错类型', onchange });

		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [requestUrl, requestInit] = fetchMock.mock.calls[0];
		expect(requestUrl).toBe('/adm/public/dict/correction_type');
		expect(requestInit?.signal).toBeInstanceOf(AbortSignal);
		await expect.element(page.getByRole('combobox')).toHaveTextContent('加载中…');

		resolveFetch?.(
			new Response(
				JSON.stringify([
					{ value: 'typo', label: '错别字' },
					{ value: 'punctuation', label: '标点' }
				]),
				{ status: 200, headers: { 'content-type': 'application/json' } }
			)
		);

		await page.getByRole('combobox').click();
		await expect.element(page.getByRole('option', { name: '错别字' })).toBeVisible();
		await page.getByRole('option', { name: '标点' }).click();

		expect(onchange).toHaveBeenCalledWith('punctuation');
		await expect.element(page.getByRole('combobox')).toHaveTextContent('标点');
	});

	it('shows failure placeholder when request fails', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(() => Promise.resolve(new Response('', { status: 500 })))
		);

		await render(Dict, { dictKey: 'missing' });

		await expect.element(page.getByRole('combobox')).toHaveTextContent('加载失败');
	});
});
