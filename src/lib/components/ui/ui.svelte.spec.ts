import { createRawSnippet } from 'svelte';
import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Button from './Button.svelte';
import Card from './Card.svelte';
import Collapse from './Collapse.svelte';
import DatePicker from './DatePicker.svelte';
import Empty from './Empty.svelte';
import Input from './Input.svelte';
import InputNumber from './InputNumber.svelte';
import InputVariant from './InputVariant.svelte';
import Modal from './Modal.svelte';
import Pagination from './Pagination.svelte';
import Select from './Select.svelte';
import Segmented from './Segmented.svelte';
import Switch from './Switch.svelte';
import Tabs from './Tabs.svelte';
import Textarea from './Textarea.svelte';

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

	it('emits oncommit only on blur or stepping', async () => {
		const oncommit = vi.fn();
		await render(InputNumber, { value: 1, ariaLabel: '数量', oncommit });

		const input = page.getByRole('spinbutton', { name: '数量' });
		await input.fill('5');
		expect(oncommit).not.toHaveBeenCalled();

		(input.element() as HTMLInputElement).blur();
		expect(oncommit).toHaveBeenLastCalledWith(5);

		await page.getByRole('button', { name: '增加' }).click();
		expect(oncommit).toHaveBeenLastCalledWith(6);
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

describe('Collapse.svelte', () => {
	const items = [
		{
			key: 'tang',
			label: '唐诗',
			children: createRawSnippet(() => ({ render: () => '<p>李白</p>' }))
		},
		{
			key: 'song',
			label: '宋词',
			children: createRawSnippet(() => ({ render: () => '<p>苏轼</p>' }))
		},
		{ key: 'yuan', label: '元曲', disabled: true }
	];

	it('expands and collapses panels on header click', async () => {
		const onchange = vi.fn();
		await render(Collapse, { items, activeKey: ['tang'], onchange });

		const tang = page.getByRole('button', { name: '唐诗' });
		const song = page.getByRole('button', { name: '宋词' });
		await expect.element(tang).toHaveAttribute('aria-expanded', 'true');
		await expect.element(song).toHaveAttribute('aria-expanded', 'false');
		await expect.element(page.getByText('李白')).toBeInTheDocument();

		await song.click();
		await expect.element(song).toHaveAttribute('aria-expanded', 'true');
		await expect.element(tang).toHaveAttribute('aria-expanded', 'true');
		expect(onchange).toHaveBeenLastCalledWith(['tang', 'song']);
		await expect.element(page.getByText('苏轼')).toBeInTheDocument();

		await tang.click();
		await expect.element(tang).toHaveAttribute('aria-expanded', 'false');
		expect(onchange).toHaveBeenLastCalledWith(['song']);
	});

	it('keeps only one panel open in accordion mode', async () => {
		const onchange = vi.fn();
		await render(Collapse, { items, activeKey: 'tang', accordion: true, onchange });

		const tang = page.getByRole('button', { name: '唐诗' });
		const song = page.getByRole('button', { name: '宋词' });
		await expect.element(tang).toHaveAttribute('aria-expanded', 'true');

		await song.click();
		await expect.element(song).toHaveAttribute('aria-expanded', 'true');
		await expect.element(tang).toHaveAttribute('aria-expanded', 'false');
		expect(onchange).toHaveBeenLastCalledWith(['song']);

		await song.click();
		await expect.element(song).toHaveAttribute('aria-expanded', 'false');
		expect(onchange).toHaveBeenLastCalledWith([]);
	});

	it('ignores disabled panels and respects arrow options', async () => {
		const onchange = vi.fn();
		await render(Collapse, {
			items: [...items, { key: 'plain', label: '无箭头', showArrow: false, extra: '3 项' }],
			expandIconPosition: 'end',
			onchange
		});

		const disabled = page.getByRole('button', { name: '元曲' });
		await expect.element(disabled).toBeDisabled();
		await disabled.click({ force: true });
		expect(onchange).not.toHaveBeenCalled();

		const plain = page.getByRole('button', { name: /无箭头/ });
		await expect.element(page.getByText('3 项')).toBeInTheDocument();
		expect(plain.element().querySelector('.ui-collapse-arrow')).toBeNull();

		const tang = page.getByRole('button', { name: '唐诗' });
		expect(tang.element().lastElementChild?.classList.contains('ui-collapse-arrow')).toBe(true);
	});
});

describe('DatePicker.svelte', () => {
	it('opens panel and selects a date', async () => {
		const onchange = vi.fn();
		const onOpenChange = vi.fn();
		await render(DatePicker, {
			value: '2026-03-15',
			ariaLabel: '日期',
			name: 'date',
			onchange,
			onOpenChange
		});

		const input = page.getByLabelText('日期');
		await expect.element(input).toHaveValue('2026-03-15');
		expect(document.querySelector<HTMLInputElement>('input[type="hidden"]')?.value).toBe(
			'2026-03-15'
		);

		await input.click();
		await expect.element(page.getByRole('dialog', { name: '选择日期' })).toBeVisible();
		expect(onOpenChange).toHaveBeenCalledWith(true);

		const target = page.getByRole('button', { name: '2026年3月16日' });
		await target.click();

		expect(onchange).toHaveBeenCalledWith('2026-03-16');
		await expect.element(input).toHaveValue('2026-03-16');
		expect(document.querySelector<HTMLInputElement>('input[type="hidden"]')?.value).toBe(
			'2026-03-16'
		);
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
	});

	it('commits typed dates and reverts invalid input', async () => {
		const onchange = vi.fn();
		await render(DatePicker, { ariaLabel: '日期', onchange });

		const input = page.getByLabelText('日期');
		const el = input.element() as HTMLInputElement;

		await input.fill('2026/4/5');
		el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		expect(onchange).toHaveBeenLastCalledWith('2026-04-05');
		await expect.element(input).toHaveValue('2026-04-05');

		await input.fill('2026-13-40');
		el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		await expect.element(input).toHaveValue('2026-04-05');
		expect(onchange).toHaveBeenCalledTimes(1);

		await input.fill('2026-05-06');
		el.blur();
		expect(onchange).toHaveBeenLastCalledWith('2026-05-06');
		await expect.element(input).toHaveValue('2026-05-06');
	});

	it('disables dates via min, max and disabledDate', async () => {
		await render(DatePicker, {
			value: '2026-03-15',
			min: '2026-03-10',
			max: '2026-03-20',
			disabledDate: (date: Date) => date.getDate() === 16,
			ariaLabel: '日期'
		});

		await page.getByLabelText('日期').click();
		await expect.element(page.getByRole('button', { name: '2026年3月9日' })).toBeDisabled();
		await expect.element(page.getByRole('button', { name: '2026年3月16日' })).toBeDisabled();
		await expect.element(page.getByRole('button', { name: '2026年3月21日' })).toBeDisabled();
		await expect.element(page.getByRole('button', { name: '2026年3月17日' })).not.toBeDisabled();
	});

	it('clears value when allowClear is enabled', async () => {
		const onClear = vi.fn();
		const onchange = vi.fn();
		await render(DatePicker, {
			value: '2026-03-15',
			allowClear: true,
			ariaLabel: '日期',
			onClear,
			onchange
		});

		await page.getByRole('button', { name: '清空日期' }).click();
		await expect.element(page.getByLabelText('日期')).toHaveValue('');
		expect(onClear).toHaveBeenCalledTimes(1);
		expect(onchange).toHaveBeenLastCalledWith(null);
	});

	it('navigates months, years and switches month/year panels', async () => {
		await render(DatePicker, { value: '2026-03-15', ariaLabel: '日期' });
		const input = page.getByLabelText('日期');
		await input.click();

		await page.getByRole('button', { name: '上一月' }).click();
		await expect.element(page.getByRole('button', { name: '2026年2月15日' })).toBeVisible();

		await page.getByRole('button', { name: '下一年' }).click();
		await expect.element(page.getByRole('button', { name: '2027年2月15日' })).toBeVisible();

		await page.getByRole('button', { name: '选择月份' }).click();
		await page.getByRole('button', { name: '2027年11月', exact: true }).click();
		await expect.element(page.getByRole('button', { name: '2027年11月15日' })).toBeVisible();

		await page.getByRole('button', { name: '选择年份' }).click();
		await page.getByRole('button', { name: '2024年', exact: true }).click();
		await page.getByRole('button', { name: '2024年11月', exact: true }).click();
		await expect.element(page.getByRole('button', { name: '2024年11月15日' })).toBeVisible();
	});

	it('supports keyboard navigation in the day grid', async () => {
		const onchange = vi.fn();
		await render(DatePicker, { value: '2026-03-15', ariaLabel: '日期', onchange });

		const input = page.getByLabelText('日期');
		const el = input.element() as HTMLInputElement;
		await input.click();
		el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

		await expect.poll(() => document.activeElement?.getAttribute('data-date')).toBe('2026-03-16');

		el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
		expect(onchange).not.toHaveBeenCalled();

		el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
		await expect.poll(() => document.activeElement?.getAttribute('data-date')).toBe('2026-03-15');
		el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
		await expect.poll(() => document.activeElement?.getAttribute('data-date')).toBe('2026-03-16');
		(document.activeElement as HTMLElement).click();
		expect(onchange).toHaveBeenCalledWith('2026-03-16');
		await expect.element(input).toHaveValue('2026-03-16');
	});

	it('applies size, status and disabled state', async () => {
		const { container } = await render(DatePicker, {
			value: '2026-03-15',
			size: 'small',
			status: 'error',
			disabled: true,
			ariaLabel: '日期'
		});

		const root = container.querySelector('.ui-date-picker')!;
		expect(root.classList.contains('ui-date-picker-small')).toBe(true);
		expect(root.classList.contains('ui-date-picker-error')).toBe(true);
		expect(root.classList.contains('ui-date-picker-disabled')).toBe(true);

		const input = page.getByLabelText('日期');
		await expect.element(input).toBeDisabled();
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
		await input.click({ force: true });
		await expect.element(input).toHaveAttribute('aria-expanded', 'false');
	});

	it('does not open when readonly', async () => {
		await render(DatePicker, { value: '2026-03-15', readonly: true, ariaLabel: '只读日期' });

		const readonlyInput = page.getByLabelText('只读日期');
		await expect.element(readonlyInput).toHaveAttribute('readonly');
		await readonlyInput.click();
		await expect.element(readonlyInput).toHaveAttribute('aria-expanded', 'false');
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

describe('Modal.svelte', () => {
	it('renders nothing when closed', async () => {
		await render(Modal, { open: false, title: '新增' });
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	});

	it('renders title/description and closes via close button', async () => {
		const onclose = vi.fn();
		await render(Modal, {
			open: true,
			title: '编辑诗句',
			description: '修改诗句文本',
			onclose
		});

		await expect.element(page.getByRole('dialog', { name: '编辑诗句' })).toBeInTheDocument();
		await expect.element(page.getByText('修改诗句文本')).toBeInTheDocument();

		await page.getByRole('button', { name: '关闭', exact: true }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		expect(onclose).toHaveBeenCalledTimes(1);
	});
});

describe('Empty.svelte', () => {
	it('renders default description and custom actions', async () => {
		await render(Empty, {
			description: '暂无诗句',
			children: createRawSnippet(() => ({
				render: () => '<button type="button">新增诗句</button>'
			}))
		});

		await expect.element(page.getByText('暂无诗句')).toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: '新增诗句' })).toBeInTheDocument();
		await expect.element(page.getByRole('status')).toBeInTheDocument();
	});
});
