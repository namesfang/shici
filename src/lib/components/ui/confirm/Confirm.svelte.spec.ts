import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ConfirmTestHost from './__tests__/ConfirmTestHost.svelte';

describe('ConfirmProvider + Confirm', () => {
	it('resolves true when the ok button is clicked', async () => {
		await render(ConfirmTestHost, {});

		await page.getByRole('button', { name: '字符串确认' }).click();
		await expect.element(page.getByRole('dialog')).toBeInTheDocument();
		await expect.element(page.getByText('请确认')).toBeInTheDocument();
		await expect.element(page.getByText('确定删除这条记录吗？')).toBeInTheDocument();

		await page.getByRole('button', { name: '确定' }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(page.getByTestId('result')).toHaveTextContent('true');
	});

	it('resolves false when the cancel button is clicked', async () => {
		await render(ConfirmTestHost, {});

		await page.getByRole('button', { name: '字符串确认' }).click();
		await page.getByRole('button', { name: '取消' }).click();

		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(page.getByTestId('result')).toHaveTextContent('false');
	});

	it('supports custom text and danger style', async () => {
		await render(ConfirmTestHost, {});

		await page.getByRole('button', { name: '危险确认' }).click();
		await expect.element(page.getByRole('dialog')).toBeInTheDocument();
		await expect.element(page.getByText('删除朝代')).toBeInTheDocument();

		const okButton = page.getByRole('button', { name: '删除' });
		expect(okButton.element().classList.contains('ui-btn-danger')).toBe(true);

		await okButton.click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(page.getByTestId('result')).toHaveTextContent('true');
	});

	it('closes with Escape and resolves false', async () => {
		await render(ConfirmTestHost, {});

		await page.getByRole('button', { name: '字符串确认' }).click();
		await expect.element(page.getByRole('dialog')).toBeInTheDocument();

		window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(page.getByTestId('result')).toHaveTextContent('false');
	});

	it('closes when the mask is clicked and resolves false', async () => {
		await render(ConfirmTestHost, {});

		await page.getByRole('button', { name: '字符串确认' }).click();
		await expect.element(page.getByRole('dialog')).toBeInTheDocument();

		// 遮罩中心被弹窗覆盖，直接触发遮罩的点击事件
		(page.getByRole('button', { name: '关闭弹窗' }).element() as HTMLElement).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(page.getByTestId('result')).toHaveTextContent('false');
	});

	it('respects maskClosable false', async () => {
		await render(ConfirmTestHost, {});

		await page.getByRole('button', { name: '遮罩不可关闭' }).click();
		await expect.element(page.getByRole('dialog')).toBeInTheDocument();

		// 遮罩中心被弹窗覆盖，直接触发遮罩的点击事件
		(page.getByRole('button', { name: '关闭弹窗' }).element() as HTMLElement).click();
		await expect.element(page.getByRole('dialog')).toBeInTheDocument();

		await page.getByRole('button', { name: '取消' }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(page.getByTestId('result')).toHaveTextContent('false');
	});
});
