import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { FormErrors, FormModel } from './form.js';
import FormTestHost from './__tests__/FormTestHost.svelte';

describe('Form.svelte + Field.svelte', () => {
	it('renders leading/trailing slots and required markers', async () => {
		await render(FormTestHost, {});

		await expect.element(page.getByTestId('leading-slot')).toHaveTextContent('前置说明');
		await expect.element(page.getByTestId('trailing-slot')).toHaveTextContent('后置操作区');
		await expect.element(page.getByText('标题', { exact: true })).toBeInTheDocument();
		// title、dynasty 来自 rules.required，email 来自 Field required 属性
		expect(document.querySelectorAll('.ui-form-item-required')).toHaveLength(3);
	});

	it('blocks invalid submit, shows required errors and validates after submit', async () => {
		const onsubmit = vi.fn<(values: FormModel) => void>();
		const onfinishFailed = vi.fn<(errors: FormErrors) => void>();
		await render(FormTestHost, { onsubmit, onfinishFailed });

		await page.getByRole('button', { name: '提交表单' }).click();

		await expect.element(page.getByText('标题必填')).toBeInTheDocument();
		await expect.element(page.getByText('邮箱必填')).toBeInTheDocument();
		await expect.element(page.getByText('请选择朝代')).toBeInTheDocument();
		expect(onsubmit).not.toHaveBeenCalled();
		expect(onfinishFailed).toHaveBeenCalledTimes(1);
		expect(onfinishFailed.mock.calls[0][0].title).toContain('标题必填');
		await expect
			.element(page.getByLabelText('标题', { exact: true }))
			.toHaveAttribute('aria-invalid', 'true');

		await page.getByLabelText('标题', { exact: true }).fill('春');
		await expect.element(page.getByText('标题至少 2 个字')).toBeInTheDocument();

		await page.getByLabelText('标题', { exact: true }).fill('春江花月夜');
		await expect.element(page.getByText('标题至少 2 个字')).not.toBeInTheDocument();

		await page.getByLabelText('邮箱').fill('not-an-email');
		await page.getByLabelText('标题', { exact: true }).click();
		await expect.element(page.getByText('邮箱格式不正确')).toBeInTheDocument();

		// 已出错的字段再次输入时立即重验，无需再次失焦
		await page.getByLabelText('邮箱').fill('libai@example.com');
		await expect.element(page.getByText('邮箱格式不正确')).not.toBeInTheDocument();

		await page.getByRole('combobox').click();
		await page.getByRole('option', { name: '唐' }).click();
		await expect.element(page.getByText('请选择朝代')).not.toBeInTheDocument();

		await page.getByRole('button', { name: '提交表单' }).click();
		await vi.waitFor(() => expect(onsubmit).toHaveBeenCalledTimes(1));
		expect(onsubmit.mock.calls[0][0]).toMatchObject({
			title: '春江花月夜',
			email: 'libai@example.com',
			dynasty: 'tang'
		});
	});

	it('supports async validators, clearValidate and resetFields', async () => {
		const onsubmit = vi.fn();
		await render(FormTestHost, { onsubmit });

		const nickname = page.getByLabelText('昵称');
		await nickname.fill('admin');
		await page.getByLabelText('标题', { exact: true }).click();
		await expect.element(page.getByText('昵称已被占用')).toBeInTheDocument();

		await nickname.fill('李白');
		await expect.element(page.getByText('昵称已被占用')).not.toBeInTheDocument();

		// 其他必填项仍为空，提交仍会被拦截
		await page.getByRole('button', { name: '提交表单' }).click();
		await expect.element(page.getByText('标题必填')).toBeInTheDocument();
		expect(onsubmit).not.toHaveBeenCalled();

		// 通过 email 触发错误后验证 clearValidate 与 resetFields
		await page.getByLabelText('邮箱').fill('bad');
		await page.getByLabelText('标题', { exact: true }).click();
		await expect.element(page.getByText('邮箱格式不正确')).toBeInTheDocument();
		await page.getByRole('button', { name: '清除邮箱错误' }).click();
		await expect.element(page.getByText('邮箱格式不正确')).not.toBeInTheDocument();

		await page.getByRole('button', { name: '重置表单' }).click();
		await expect.element(page.getByLabelText('标题', { exact: true })).toHaveValue('');
		await expect.element(nickname).toHaveValue('');
		await expect
			.element(page.getByLabelText('标题', { exact: true }))
			.not.toHaveAttribute('aria-invalid');
	});
});
