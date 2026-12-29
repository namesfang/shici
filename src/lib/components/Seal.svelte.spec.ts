import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Seal from './Seal.svelte';

describe('Seal.svelte', () => {
	it('renders text seal', async () => {
		const { container } = await render(Seal, { text: '空' });

		const seal = container.querySelector('.seal')!;
		expect(seal.textContent?.trim()).toBe('空');
		expect(seal.classList.contains('seal-grid')).toBe(true);
		expect(seal.classList.contains('seal-logo')).toBe(false);
		expect(seal.querySelector('img')).toBeNull();
	});

	it('renders text seal with size and solid', async () => {
		const { container } = await render(Seal, { text: '读', size: 'sm', solid: true });

		const seal = container.querySelector('.seal')!;
		expect(seal.classList.contains('seal-sm')).toBe(true);
		expect(seal.classList.contains('seal-solid')).toBe(true);
	});

	it('supports large size', async () => {
		const { container } = await render(Seal, { text: '唐', size: 'lg' });

		const seal = container.querySelector('.seal')!;
		expect(seal.classList.contains('seal-lg')).toBe(true);
		expect(seal.classList.contains('seal-sm')).toBe(false);
	});
});
