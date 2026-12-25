import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import MessageTestHost from './__tests__/MessageTestHost.svelte';
import FormMessageTestHost from './__tests__/FormMessageTestHost.svelte';
import EffectMessageTestHost from './__tests__/EffectMessageTestHost.svelte';

describe('MessageProvider + Message', () => {
	it('supports callable message and kind helpers', async () => {
		await render(MessageTestHost, {});

		await page.getByRole('button', { name: '默认' }).click();
		await page.getByRole('button', { name: 'toast' }).click();
		await page.getByRole('button', { name: 'ok' }).click();
		await page.getByRole('button', { name: 'fail' }).click();
		await page.getByRole('button', { name: 'info' }).click();
		await page.getByRole('button', { name: 'warn' }).click();

		await expect.element(page.getByText('默认提示')).toBeInTheDocument();
		await expect.element(page.getByText('Toast 消息')).toBeInTheDocument();
		await expect.element(page.getByText('操作成功')).toBeInTheDocument();
		await expect.element(page.getByText('操作失败')).toBeInTheDocument();
		await expect.element(page.getByText('说明信息')).toBeInTheDocument();
		await expect.element(page.getByText('警告信息')).toBeInTheDocument();

		expect(page.getByRole('alert').elements()[0]?.textContent).toContain('操作失败');
	});

	it('closes message when close button is clicked', async () => {
		await render(MessageTestHost, {});

		await page.getByRole('button', { name: '可关闭' }).click();
		await expect.element(page.getByText('可关闭提示')).toBeInTheDocument();

		await page.getByRole('button', { name: '关闭提示' }).click();
		await expect.element(page.getByText('可关闭提示')).not.toBeInTheDocument();
	});

	it('shows form action messages through useFormMessage', async () => {
		await render(FormMessageTestHost, {});

		await page.getByRole('button', { name: '成功消息' }).click();
		await expect.element(page.getByText('已保存')).toBeInTheDocument();

		await page.getByRole('button', { name: '失败消息' }).click();
		await expect.element(page.getByText('操作失败')).toBeInTheDocument();
		expect(page.getByRole('alert').elements()[0]?.textContent).toContain('操作失败');
	});

	it('does not re-trigger message pushed from an effect', async () => {
		await render(EffectMessageTestHost, {});

		await page.getByRole('button', { name: '退出' }).click();
		await expect.element(page.getByText('已退出登录，正在返回首页…')).toBeInTheDocument();
		await new Promise((resolve) => setTimeout(resolve, 100));
		expect(page.getByText('已退出登录，正在返回首页…').elements()).toHaveLength(1);
	});
});
