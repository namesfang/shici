import { createRawSnippet } from 'svelte';
import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Brand from './Brand.svelte';
import Button from './Button.svelte';
import Card from './Card.svelte';
import Input from './Input.svelte';
import InputNumber from './InputNumber.svelte';
import InputVariant from './InputVariant.svelte';
import Pagination from './Pagination.svelte';
import Select from './Select.svelte';
import Segmented from './Segmented.svelte';
import Switch from './Switch.svelte';
import Tabs from './Tabs.svelte';
import Textarea from './Textarea.svelte';

describe('Brand.svelte', () => {
	it('renders seal with trailing title', async () => {
		const { container } = await render(Brand, {
			text: '诗',
			solid: true,
			trailing: '诗词'
		});

		const root = container.querySelector('.brand')!;
		expect(root).not.toBeNull();
		expect(root.querySelector('.seal')?.textContent?.trim()).toBe('诗');
		expect(root.querySelector('.seal')?.classList.contains('seal-solid')).toBe(true);
		expect(root.querySelector('.brand-title')?.textContent).toBe('诗词');
	});

	it('renders only seal when trailing is empty', async () => {
		const { container } = await render(Brand, { text: '印' });

		expect(container.querySelector('.brand')).toBeNull();
		expect(container.querySelector('.brand-title')).toBeNull();
		expect(container.querySelector('.seal')?.textContent?.trim()).toBe('印');
	});
});

describe('Button.svelte', () => {
	it('renders and triggers click', async () => {
		const onclick = vi.fn();
		await render(Button, {
			type: 'primary',
			onclick,
			children: createRawSnippet(() => ({ render: () => '<span>保存</span>' }))
		});

		const button = page.getByRole('button', { name: '保存' });
		await expect.element(button).toHaveClass(/ui-btn-primary/);
		await button.click();
		expect(onclick).toHaveBeenCalledTimes(1);
	});

	it('does not fire click when disabled or loading', async () => {
		const onclick = vi.fn();
		await render(Button, {
			loading: true,
			onclick,
			children: createRawSnippet(() => ({ render: () => '<span>提交</span>' }))
		});

		const button = page.getByRole('button', { name: '提交' });
		await expect.element(button).toBeDisabled();
		await button.click({ force: true });
		expect(onclick).not.toHaveBeenCalled();
	});
});

describe('Input.svelte', () => {
	it('toggles password visibility', async () => {
		await render(Input, { password: true, value: 'secret', ariaLabel: '密码' });

		const input = page.getByLabelText('密码');
		await expect.element(input).toHaveAttribute('type', 'password');

		const toggle = page.getByRole('button', { name: '显示密码' });
		await toggle.click();
		await expect.element(input).toHaveAttribute('type', 'text');
		await expect.element(page.getByRole('button', { name: '隐藏密码' })).toBeInTheDocument();

		await page.getByRole('button', { name: '隐藏密码' }).click();
		await expect.element(input).toHaveAttribute('type', 'password');
	});

	it('clears value when allowClear is enabled', async () => {
		const onClear = vi.fn();
		await render(Input, { value: '王维', allowClear: true, ariaLabel: '诗人', onClear });

		await page.getByRole('button', { name: '清空' }).click();
		await expect.element(page.getByLabelText('诗人')).toHaveValue('');
		expect(onClear).toHaveBeenCalledTimes(1);
	});
});

describe('Textarea.svelte', () => {
	it('binds value and updates count with maxlength', async () => {
		const oninput = vi.fn();
		await render(Textarea, {
			value: '明月',
			maxlength: 20,
			showCount: true,
			ariaLabel: '内容',
			oninput
		});

		const textarea = page.getByLabelText('内容');
		await expect.element(textarea).toHaveValue('明月');
		await expect.element(page.getByText('2 / 20')).toBeInTheDocument();
		await expect.element(textarea).toHaveAttribute('rows', '3');
		await expect.element(textarea).toHaveAttribute('maxlength', '20');

		await textarea.fill('举头望明月');
		expect(oninput).toHaveBeenCalled();
		await expect.element(page.getByText('5 / 20')).toBeInTheDocument();
	});

	it('applies size, status and disabled state', async () => {
		const { container } = await render(Textarea, {
			value: '内容',
			size: 'small',
			status: 'error',
			disabled: true,
			rows: 5,
			ariaLabel: '备注'
		});

		const root = container.querySelector('.ui-textarea')!;
		expect(root.classList.contains('ui-textarea-small')).toBe(true);
		expect(root.classList.contains('ui-textarea-error')).toBe(true);
		expect(root.classList.contains('ui-textarea-disabled')).toBe(true);

		const textarea = page.getByLabelText('备注');
		await expect.element(textarea).toBeDisabled();
		await expect.element(textarea).toHaveAttribute('rows', '5');
		await expect.element(textarea).toHaveAttribute('aria-invalid', 'true');
	});

	it('auto-sizes with content and caps at maxRows', async () => {
		await render(Textarea, {
			value: '第一行'.repeat(40),
			autoSize: { minRows: 2, maxRows: 4 },
			ariaLabel: '自适应'
		});

		const textarea = page.getByLabelText('自适应');
		await expect
			.poll(() => (textarea.element() as HTMLTextAreaElement).style.height)
			.toMatch(/px$/);
		const el = textarea.element() as HTMLTextAreaElement;
		expect(el.style.overflowY).toBe('auto');
	});
});

describe('InputNumber.svelte', () => {
	it('steps with +/- buttons and clamps at boundaries', async () => {
		const onchange = vi.fn();
		await render(InputNumber, { value: 1, min: 0, max: 2, ariaLabel: '数量', onchange });

		const input = page.getByRole('spinbutton', { name: '数量' });
		await expect.element(input).toHaveValue('1');

		await page.getByRole('button', { name: '增加' }).click();
		expect(onchange).toHaveBeenLastCalledWith(2);
		await expect.element(input).toHaveValue('2');
		await expect.element(page.getByRole('button', { name: '增加' })).toBeDisabled();

		await page.getByRole('button', { name: '减少' }).click();
		await page.getByRole('button', { name: '减少' }).click();
		expect(onchange).toHaveBeenLastCalledWith(0);
		await expect.element(input).toHaveValue('0');
		await expect.element(page.getByRole('button', { name: '减少' })).toBeDisabled();
	});

	it('supports custom step, precision and keyboard arrows', async () => {
		await render(InputNumber, {
			value: 0,
			step: 0.1,
			precision: 2,
			ariaLabel: '权重'
		});

		const input = page.getByRole('spinbutton', { name: '权重' });
		await expect.element(input).toHaveValue('0.00');

		await page.getByRole('button', { name: '增加' }).click();
		await page.getByRole('button', { name: '增加' }).click();
		await page.getByRole('button', { name: '增加' }).click();
		await expect.element(input).toHaveValue('0.30');

		const el = input.element() as HTMLInputElement;
		el.focus();
		el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
		await expect.element(input).toHaveValue('0.20');
		el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
		await expect.element(input).toHaveValue('0.30');
	});

	it('clamps typed value on blur', async () => {
		const onchange = vi.fn();
		await render(InputNumber, { value: 5, min: 0, max: 10, ariaLabel: '数量', onchange });

		const input = page.getByRole('spinbutton', { name: '数量' });
		await input.fill('99');
		expect(onchange).toHaveBeenLastCalledWith(99);

		(input.element() as HTMLInputElement).blur();
		await expect.element(input).toHaveValue('10');
		expect(onchange).toHaveBeenLastCalledWith(10);
	});

	it('supports controls position', async () => {
		const { container } = await render(InputNumber, {
			value: 1,
			controlsPosition: 'both',
			ariaLabel: '数量'
		});

		const root = container.querySelector('.ui-input-number')!;
		const children = Array.from(root.children);
		expect(children[0].getAttribute('aria-label')).toBe('减少');
		expect(children[1].tagName).toBe('INPUT');
		expect(children[2].getAttribute('aria-label')).toBe('增加');

		await render(InputNumber, { value: 1, controlsPosition: 'left', ariaLabel: '左侧' });
		const leftRoot = document.querySelectorAll('.ui-input-number-pos-left')[0];
		expect(leftRoot.firstElementChild?.classList.contains('ui-input-number-handlers')).toBe(true);
	});

	it('does not step when disabled or controls hidden', async () => {
		const onchange = vi.fn();
		await render(InputNumber, { value: 3, disabled: true, ariaLabel: '禁用', onchange });

		const input = page.getByRole('spinbutton', { name: '禁用' });
		await expect.element(input).toBeDisabled();
		await expect.element(page.getByRole('button', { name: '增加' })).toBeDisabled();

		const { container } = await render(InputNumber, { value: 3, controls: false });
		expect(container.querySelectorAll('button')).toHaveLength(0);
		expect(onchange).not.toHaveBeenCalled();
	});
});

describe('InputVariant.svelte', () => {
	it('shows email hint when email is enabled', async () => {
		await render(InputVariant, { email: true, ariaLabel: '邮箱' });

		const input = page.getByLabelText('邮箱');
		await input.fill('invalid-email');
		await expect.element(page.getByText('请输入有效的邮箱地址')).toBeInTheDocument();

		await input.fill('poet@example.com');
		await expect.element(page.getByText('请输入有效的邮箱地址')).not.toBeInTheDocument();
	});

	it('shows tel hint when tel is enabled', async () => {
		await render(InputVariant, { tel: true, ariaLabel: '电话' });

		const input = page.getByLabelText('电话');
		await input.fill('12345');
		await expect.element(page.getByText('请输入有效的电话号码')).toBeInTheDocument();

		await input.fill('13800138000');
		await expect.element(page.getByText('请输入有效的电话号码')).not.toBeInTheDocument();
	});

	it('shows url hint when url is enabled and stays silent for empty value', async () => {
		await render(InputVariant, { url: true, ariaLabel: '网址' });

		await expect.element(page.getByText(/请输入有效的网址/)).not.toBeInTheDocument();

		const input = page.getByLabelText('网址');
		await input.fill('example.com');
		await expect.element(page.getByText(/请输入有效的网址/)).toBeInTheDocument();

		await input.fill('https://example.com');
		await expect.element(page.getByText(/请输入有效的网址/)).not.toBeInTheDocument();
	});

	it('shows no hint without any variant flag', async () => {
		await render(InputVariant, { value: 'not-an-email', ariaLabel: '普通' });

		await expect.element(page.getByRole('status')).not.toBeInTheDocument();
	});
});

describe('Select.svelte', () => {
	const options = [
		{ value: 'tang', label: '唐' },
		{ value: 'song', label: '宋' },
		{ value: 'yuan', label: '元', disabled: true }
	];

	it('opens dropdown and selects an option', async () => {
		await render(Select, { options, name: 'dynasty', placeholder: '选择朝代' });

		await page.getByRole('combobox').click();
		await expect.element(page.getByRole('listbox')).toBeVisible();
		await page.getByRole('option', { name: '宋' }).click();

		await expect.element(page.getByRole('combobox')).toHaveTextContent('宋');
		expect(document.querySelector<HTMLInputElement>('input[type="hidden"]')?.value).toBe('song');
	});

	it('respects disabled options', async () => {
		await render(Select, { options, placeholder: '选择朝代' });

		await page.getByRole('combobox').click();
		await expect
			.element(page.getByRole('option', { name: '元' }))
			.toHaveAttribute('aria-disabled', 'true');
	});
});

describe('Switch.svelte', () => {
	it('toggles checked state and notifies', async () => {
		const onchange = vi.fn();
		await render(Switch, { onchange, ariaLabel: '启用' });

		const toggle = page.getByRole('switch', { name: '启用' });
		await expect.element(toggle).toHaveAttribute('aria-checked', 'false');
		await toggle.click();
		await expect.element(toggle).toHaveAttribute('aria-checked', 'true');
		expect(onchange).toHaveBeenCalledWith(true);
	});

	it('stays unchanged when disabled', async () => {
		await render(Switch, { disabled: true, ariaLabel: '禁用开关' });

		const toggle = page.getByRole('switch', { name: '禁用开关' });
		await expect.element(toggle).toBeDisabled();
		await toggle.click({ force: true });
		await expect.element(toggle).toHaveAttribute('aria-checked', 'false');
	});
});

describe('Card.svelte', () => {
	it('renders title, extra, body and footer', async () => {
		await render(Card, {
			title: '唐诗',
			extra: '共 1 首',
			footer: '备注',
			children: createRawSnippet(() => ({ render: () => '<p>静夜思</p>' }))
		});

		await expect.element(page.getByText('唐诗')).toBeInTheDocument();
		await expect.element(page.getByText('共 1 首')).toBeInTheDocument();
		await expect.element(page.getByText('静夜思')).toBeInTheDocument();
		await expect.element(page.getByText('备注')).toBeInTheDocument();
	});
});

describe('Tabs.svelte', () => {
	const items = [
		{
			key: 'a',
			label: '唐诗',
			children: createRawSnippet(() => ({ render: () => '<p>李白</p>' }))
		},
		{
			key: 'b',
			label: '宋词',
			children: createRawSnippet(() => ({ render: () => '<p>苏轼</p>' }))
		},
		{ key: 'c', label: '元曲', disabled: true }
	];

	it('switches active panel on tab click', async () => {
		const onchange = vi.fn();
		await render(Tabs, { items, onchange });

		await expect
			.element(page.getByRole('tab', { name: '唐诗' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.element(page.getByText('李白')).toBeInTheDocument();

		await page.getByRole('tab', { name: '宋词' }).click();
		await expect
			.element(page.getByRole('tab', { name: '宋词' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.element(page.getByText('苏轼')).toBeInTheDocument();
		expect(onchange).toHaveBeenCalledWith('b');

		await expect.element(page.getByRole('tab', { name: '元曲' })).toBeDisabled();
	});
});

describe('Segmented.svelte', () => {
	const options = [
		{ label: '诗词', value: 'content' },
		{ label: '作者', value: 'author' },
		{ label: '其他', value: 'other', disabled: true }
	];

	it('selects an option on click and notifies', async () => {
		const onchange = vi.fn();
		await render(Segmented, { options, value: 'content', onchange });

		const content = page.getByRole('radio', { name: '诗词' });
		await expect.element(content).toBeChecked();

		await page.getByText('作者', { exact: true }).click();
		await expect.element(page.getByRole('radio', { name: '作者' })).toBeChecked();
		await expect.element(content).not.toBeChecked();
		expect(onchange).toHaveBeenCalledTimes(1);
		expect(onchange).toHaveBeenCalledWith('author');
	});

	it('does not select a disabled option', async () => {
		const onchange = vi.fn();
		await render(Segmented, { options, value: 'content', onchange });

		const other = page.getByRole('radio', { name: '其他' });
		await expect.element(other).toBeDisabled();
		await page.getByText('其他', { exact: true }).click({ force: true });
		await expect.element(page.getByRole('radio', { name: '诗词' })).toBeChecked();
		await expect.element(other).not.toBeChecked();
		expect(onchange).not.toHaveBeenCalled();
	});

	it('disables all options when the whole group is disabled', async () => {
		await render(Segmented, { options, value: 'content', disabled: true });

		const group = page.getByRole('radiogroup');
		await expect.element(group).toHaveAttribute('aria-disabled', 'true');
		for (const name of ['诗词', '作者', '其他']) {
			await expect.element(page.getByRole('radio', { name })).toBeDisabled();
		}
	});

	it('supports shorthand options, size, shape and block classes', async () => {
		const { container } = await render(Segmented, {
			options: ['唐诗', '宋词'],
			value: '唐诗',
			size: 'large',
			shape: 'round',
			block: true,
			ariaLabel: '体裁'
		});

		const root = container.querySelector('.ui-segmented')!;
		expect(root.classList.contains('ui-segmented-large')).toBe(true);
		expect(root.classList.contains('ui-segmented-round')).toBe(true);
		expect(root.classList.contains('ui-segmented-block')).toBe(true);
		await expect.element(page.getByRole('radio', { name: '唐诗' })).toBeChecked();
	});
});

describe('Pagination.svelte', () => {
	it('switches pages by buttons and disables prev/next at boundaries', async () => {
		const onchange = vi.fn();
		await render(Pagination, { current: 1, total: 30, pageSize: 10, onchange });

		await expect.element(page.getByRole('button', { name: '上一页' })).toBeDisabled();
		await expect
			.element(page.getByText('1', { exact: true }))
			.toHaveAttribute('aria-current', 'page');

		await page.getByRole('button', { name: '下一页' }).click();
		expect(onchange).toHaveBeenCalledWith(2, 10);

		await page.getByRole('button', { name: '第 3 页' }).click();
		expect(onchange).toHaveBeenCalledWith(3, 10);
		await expect.element(page.getByRole('button', { name: '下一页' })).toBeDisabled();
	});

	it('collapses distant pages with ellipsis', async () => {
		await render(Pagination, { current: 50, totalPages: 100 });

		await expect.element(page.getByRole('button', { name: '第 49 页' })).toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: '第 51 页' })).toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: '第 2 页' })).not.toBeInTheDocument();
		expect(document.querySelectorAll('.ui-pagination-ellipsis')).toHaveLength(2);
	});

	it('renders links when href is provided', async () => {
		await render(Pagination, {
			current: 2,
			totalPages: 3,
			href: (p) => `/authors?page=${p}`
		});

		await expect
			.element(page.getByRole('link', { name: '上一页' }))
			.toHaveAttribute('href', '/authors?page=1');
		await expect
			.element(page.getByRole('link', { name: '下一页' }))
			.toHaveAttribute('href', '/authors?page=3');
		await expect
			.element(page.getByText('2', { exact: true }))
			.toHaveAttribute('aria-current', 'page');
	});

	it('supports total text and page size changer', async () => {
		const onPageSizeChange = vi.fn();
		const onchange = vi.fn();
		await render(Pagination, {
			current: 4,
			total: 100,
			pageSize: 10,
			showTotal: true,
			showSizeChanger: true,
			onPageSizeChange,
			onchange
		});

		await expect.element(page.getByText('共 100 条')).toBeInTheDocument();
		await page.getByRole('combobox', { name: '每页条数' }).click();
		await page.getByRole('option', { name: '50 条/页' }).click();

		expect(onPageSizeChange).toHaveBeenCalledWith(50);
		expect(onchange).toHaveBeenCalledWith(2, 50);
		await expect
			.element(page.getByText('2', { exact: true }))
			.toHaveAttribute('aria-current', 'page');
	});

	it('hides single page by default and supports simple/disabled modes', async () => {
		await render(Pagination, { current: 1, total: 5, pageSize: 10 });
		await expect
			.element(page.getByRole('navigation', { name: '分页导航' }))
			.not.toBeInTheDocument();
	});

	it('respects hideOnSinglePage=false and disabled', async () => {
		await render(Pagination, {
			current: 1,
			totalPages: 1,
			hideOnSinglePage: false,
			disabled: true
		});

		await expect.element(page.getByRole('navigation', { name: '分页导航' })).toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: '上一页' })).toBeDisabled();
		await expect.element(page.getByRole('button', { name: '下一页' })).toBeDisabled();
	});

	it('renders simple mode', async () => {
		await render(Pagination, { current: 2, totalPages: 5, simple: true });

		await expect.element(page.getByText('第 2 / 5 页')).toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: '第 3 页' })).not.toBeInTheDocument();
	});
});
