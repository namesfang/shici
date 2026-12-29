import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Brand from './Brand.svelte';

describe('Brand.svelte', () => {
	it('renders logo seal with trailing title', async () => {
		const { container } = await render(Brand, {
			solid: true,
			trailing: '诗词'
		});

		const root = container.querySelector('.brand')!;
		expect(root).not.toBeNull();
		const seal = root.querySelector('.seal')!;
		expect(seal.classList.contains('seal-solid')).toBe(true);
		expect(seal.querySelector('img')?.getAttribute('src')).toBe('/logo_128.png');
		expect(root.querySelector('.brand-title')?.textContent).toBe('诗词');
	});

	it('renders only logo seal when trailing is empty', async () => {
		const { container } = await render(Brand);

		expect(container.querySelector('.brand')).toBeNull();
		expect(container.querySelector('.brand-title')).toBeNull();
		expect(container.querySelector('.seal img')?.getAttribute('src')).toBe('/logo_128.png');
	});
});
