import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ConfigField from './ConfigField.svelte';

describe('ConfigField.svelte', () => {
	it('renders text, password, textarea, select and number with UI controls', async () => {
		const oninput = vi.fn();
		const onchange = vi.fn();

		const text = await render(ConfigField, {
			name: 'value',
			id: 'config-platform_name',
			label: '网站标题',
			param: { type: 'input', placeholder: '请输入标题', tips: '展示在页头' },
			value: '中华诗词网',
			oninput,
			onchange
		});
		expect(text.container.querySelector('.ui-input-wrap')).not.toBeNull();
		const input = page.getByLabelText('网站标题');
		await expect.element(input).toHaveValue('中华诗词网');
		await expect.element(input).toHaveAttribute('name', 'value');
		await expect.element(page.getByText('展示在页头')).toBeInTheDocument();
		await input.fill('诗词网');
		expect(oninput).toHaveBeenLastCalledWith('诗词网');
		(input.element() as HTMLInputElement).dispatchEvent(new Event('change', { bubbles: true }));
		expect(onchange).toHaveBeenLastCalledWith('诗词网');

		const password = await render(ConfigField, {
			name: 'value',
			label: '默认密码',
			param: { type: 'password', extra: { filled: false } },
			value: 'secret'
		});
		expect(password.container.querySelector('input[type="password"]')).not.toBeNull();
		await expect.element(page.getByLabelText('默认密码')).toHaveValue('');

		const textarea = await render(ConfigField, {
			name: 'value',
			label: '告示',
			param: { type: 'textarea', attrs: { rows: 4 } },
			value: '系统升级中'
		});
		expect(textarea.container.querySelector('.ui-textarea')).not.toBeNull();
		await expect.element(page.getByLabelText('告示')).toHaveValue('系统升级中');

		const selectOnchange = vi.fn();
		const select = await render(ConfigField, {
			name: 'value',
			label: '管理员分组',
			param: { type: 'select' },
			options: [
				{ label: '管理员', value: '1' },
				{ label: '编辑', value: '2' }
			],
			value: '1',
			onchange: selectOnchange
		});
		expect(select.container.querySelector('.ui-select')).not.toBeNull();
		await page.getByRole('combobox', { name: '管理员分组' }).click();
		await page.getByRole('option', { name: '编辑' }).click();
		expect(selectOnchange).toHaveBeenLastCalledWith('2');
		expect(
			select.container.querySelector<HTMLInputElement>('input[type="hidden"][name="value"]')?.value
		).toBe('2');

		const numberOnchange = vi.fn();
		const number = await render(ConfigField, {
			name: 'value',
			label: '有效期',
			param: { type: 'number', attrs: { min: 0, max: 72, step: 2 } },
			value: '24',
			onchange: numberOnchange
		});
		expect(number.container.querySelector('.ui-input-number')).not.toBeNull();
		const spin = page.getByRole('spinbutton', { name: '有效期' });
		await expect.element(spin).toHaveValue('24');
		await page.getByRole('button', { name: '增加' }).click();
		expect(numberOnchange).toHaveBeenLastCalledWith('26');

		await spin.fill('30');
		expect(numberOnchange).toHaveBeenLastCalledWith('26');
		(spin.element() as HTMLInputElement).blur();
		expect(numberOnchange).toHaveBeenLastCalledWith('30');
	});

	it('renders switch with custom option values and updates hidden input', async () => {
		const onchange = vi.fn();
		const { container } = await render(ConfigField, {
			name: 'value',
			label: '允许注册',
			param: { type: 'switch' },
			options: [
				{ label: '开启', value: 'yes' },
				{ label: '关闭', value: 'no' }
			],
			value: 'no',
			onchange
		});

		expect(container.querySelector('.ui-switch')).not.toBeNull();
		const toggle = page.getByRole('switch', { name: '允许注册' });
		await expect.element(toggle).toHaveAttribute('aria-checked', 'false');
		expect(
			container.querySelector<HTMLInputElement>('input[type="hidden"][name="value"]')?.value
		).toBe('no');

		await toggle.click();
		await expect.element(toggle).toHaveAttribute('aria-checked', 'true');
		expect(onchange).toHaveBeenLastCalledWith('yes');
		expect(
			container.querySelector<HTMLInputElement>('input[type="hidden"][name="value"]')?.value
		).toBe('yes');
		await expect.element(page.getByText('开启')).toBeInTheDocument();
	});

	it('renders email validation variant and disabled state', async () => {
		const { container } = await render(ConfigField, {
			name: 'value',
			label: '联系邮箱',
			param: { type: 'email' },
			value: 'invalid-email'
		});

		expect(container.querySelector('.ui-input-variant')).not.toBeNull();
		await expect.element(page.getByText('请输入有效的邮箱地址')).toBeInTheDocument();

		const disabled = await render(ConfigField, {
			name: 'value',
			label: '禁用字段',
			param: { type: 'input', attrs: { disabled: true } },
			value: '只读'
		});
		await expect.element(page.getByLabelText('禁用字段')).toBeDisabled();
		expect(disabled.container.querySelector('.ui-input-disabled')).not.toBeNull();
	});
});
