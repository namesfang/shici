import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import SiteNotice from './SiteNotice.svelte';

describe('SiteNotice.svelte', () => {
	it('renders the notice text with badge', async () => {
		await render(SiteNotice, { text: '本站已完成系统升级，感谢支持。' });

		const notice = page.getByRole('status');
		await expect.element(notice).toBeInTheDocument();
		await expect.poll(() => notice.element().textContent).toContain('升级告示');
		await expect
			.poll(() => notice.element().textContent)
			.toContain('本站已完成系统升级，感谢支持。');
	});

	it('renders nothing when text is blank', async () => {
		await render(SiteNotice, { text: '   ' });

		await expect.element(page.getByRole('status')).not.toBeInTheDocument();
	});
});
