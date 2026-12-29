import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import SearchMan from './SearchMan.svelte';

function jsonResponse(payload: unknown, status = 200) {
	return Promise.resolve(
		new Response(JSON.stringify(payload), {
			status,
			headers: { 'content-type': 'application/json' }
		})
	);
}

function mockDict() {
	const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(() =>
		jsonResponse([
			{ value: 'title', label: '诗词标题' },
			{ value: 'author', label: '诗词作者' },
			{ value: 'content', label: '诗词内容' }
		])
	);
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

function requestUrl(input: RequestInfo | URL): string {
	if (typeof input === 'string') return input;
	return input instanceof URL ? input.href : input.url;
}

function mockDictAndSuggest() {
	const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(
		(input) => {
			const url = requestUrl(input);
			if (url.startsWith('/adm/public/dict/')) {
				return jsonResponse([{ value: 'title', label: '诗词标题' }]);
			}
			if (url.startsWith('/api/search/title?')) {
				return jsonResponse({
					type: 'title',
					keyword: '明月',
					total: 37,
					page: 1,
					totalPages: 1,
					posts: [
						{ id: 331, dynastyId: 6, title: '静夜思', authorName: '李白', matched: '静夜思' },
						{
							id: 334,
							dynastyId: 2,
							title: '明月何皎皎',
							authorName: '佚名',
							matched: '明月何皎皎'
						}
					]
				});
			}
			return jsonResponse({ message: 'not found' }, 404);
		}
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

	it('emits oninput while typing', async () => {
		mockDict();
		const oninput = vi.fn();
		await render(SearchMan, { keyword: '', type: 'title', oninput });

		const input = page.getByRole('searchbox');
		await input.fill('明月');
		expect(oninput).toHaveBeenLastCalledWith('明月');

		await input.fill('');
		expect(oninput).toHaveBeenLastCalledWith('');
	});

	it('shows suggestion dropdown with debounced search and closes on Escape', async () => {
		const fetchMock = mockDictAndSuggest();
		await render(SearchMan, { keyword: '', type: 'title', suggest: true });

		const input = page.getByRole('searchbox');
		await input.click();
		await input.fill('明月');

		await expect.element(page.getByRole('option', { name: /静夜思/ })).toBeInTheDocument();
		const option = page.getByRole('option', { name: /静夜思/ });
		await expect.element(option).toHaveAttribute('href', '/6/331');
		await expect
			.element(page.getByRole('link', { name: /查看全部 37 条结果/ }))
			.toHaveAttribute('href', '/search/title?keyword=%E6%98%8E%E6%9C%88');

		const apiCall = fetchMock.mock.calls.find(([url]) =>
			requestUrl(url).startsWith('/api/search/')
		);
		expect(apiCall ? requestUrl(apiCall[0]) : '').toBe(
			'/api/search/title?keyword=%E6%98%8E%E6%9C%88&limit=6'
		);

		const inputEl = input.element() as HTMLInputElement;
		inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await expect.element(page.getByRole('option', { name: /静夜思/ })).not.toBeInTheDocument();
	});
});
