import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import PopconfirmTestHost from './__tests__/PopconfirmTestHost.svelte';

describe('Popconfirm', () => {
	it('opens on trigger click and confirms', async () => {
		await render(PopconfirmTestHost, {});

		await page.getByRole('button', { name: '删除诗词' }).click();
		const dialog = page.getByRole('dialog');
		await expect.element(dialog).toBeInTheDocument();
		await expect.element(dialog.getByText('删除诗词')).toBeInTheDocument();
		await expect.element(dialog.getByText('删除后不可恢复，请谨慎操作。')).toBeInTheDocument();

		const okButton = page.getByRole('button', { name: '删除' });
		expect(okButton.element().classList.contains('ui-btn-danger')).toBe(true);

		await okButton.click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(page.getByTestId('result')).toHaveTextContent('confirmed');
	});

	it('closes without confirming when cancelled', async () => {
		await render(PopconfirmTestHost, {});

		await page.getByRole('button', { name: '删除诗词' }).click();
		await expect.element(page.getByRole('dialog')).toBeInTheDocument();

		await page.getByRole('button', { name: '放弃' }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(page.getByTestId('result')).toHaveTextContent('cancelled');
	});

	it('does not submit the form before confirmation and submits after confirming', async () => {
		await render(PopconfirmTestHost, {});

		await page.getByRole('button', { name: '删除记录' }).click();
		await expect.element(page.getByRole('dialog')).toBeInTheDocument();
		await expect.element(page.getByTestId('submit-count')).toHaveTextContent('0');

		await page.getByRole('button', { name: '确定' }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(page.getByTestId('submit-count')).toHaveTextContent('1');
	});

	it('closes with Escape and on outside click', async () => {
		await render(PopconfirmTestHost, {});

		await page.getByRole('button', { name: '删除诗词' }).click();
		await expect.element(page.getByRole('dialog')).toBeInTheDocument();
		window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();

		await page.getByRole('button', { name: '删除诗词' }).click();
		await expect.element(page.getByRole('dialog')).toBeInTheDocument();
		document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	});
});
