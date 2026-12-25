import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import SearchMan from './SearchMan.svelte';

function mockDict() {
	const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(() =>
		Promise.resolve(
			new Response(
				JSON.stringify([
					{ value: 'title', label: '诗词标题' },
					{ value: 'author', label: '诗词作者' },
					{ value: 'content', label: '诗词内容' }
				]),
				{ status: 200, headers: { 'content-type': 'application/json' } }
			)
		)
	);
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

describe('SearchMan.svelte', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('loads search scopes from dict and switches submit action by selection', async () => {
		const fetchMock = mockDict();
		await render(SearchMan, { keyword: '明月', type: 'title' });

		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(fetchMock.mock.calls[0][0]).toBe('/adm/public/dict/search_options');

		const form = page.getByRole('search');
		await expect.element(form).toHaveAttribute('action', '/search/title');
		await expect.element(page.getByRole('searchbox')).toHaveValue('明月');

		const trigger = page.getByRole('combobox');
		await expect.element(trigger).toHaveTextContent('诗词标题');
		await trigger.click();
		await page.getByRole('option', { name: '诗词作者' }).click();

		await expect.element(trigger).toHaveTextContent('诗词作者');
		await expect.element(form).toHaveAttribute('action', '/search/author');
		await expect
			.element(page.getByRole('searchbox'))
			.toHaveAttribute('placeholder', '输入诗人姓名…');
	});

	it('supports fixed action compact mode without scope selector', async () => {
		await render(SearchMan, {
			action: '/author',
			keyword: '李白',
			placeholder: '搜索诗人姓名…',
			compact: true
		});

		const form = page.getByRole('search');
		await expect.element(form).toHaveAttribute('action', '/author');
		await expect.element(form).toHaveClass(/compact/);
		await expect.element(page.getByRole('searchbox')).toHaveValue('李白');
		await expect
			.element(page.getByRole('searchbox'))
			.toHaveAttribute('placeholder', '搜索诗人姓名…');
		await expect.element(page.getByRole('combobox')).not.toBeInTheDocument();
	});
});
