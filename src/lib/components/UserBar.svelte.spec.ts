import { page } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import UserBar from './UserBar.svelte';

describe('UserBar.svelte', () => {
	it('prefers nick and opens menu on hover with account actions', async () => {
		await render(UserBar, { user: { name: '李白', nick: '青莲居士' } });

		const trigger = page.getByRole('button', { name: '账号菜单' });
		await expect.element(trigger).toHaveTextContent('李 青莲居士');

		await trigger.hover();

		await expect
			.element(page.getByRole('menuitem', { name: '个人资料' }))
			.toHaveAttribute('href', '/adm/my/profile');
		await expect
			.element(page.getByRole('menuitem', { name: '修改密码' }))
			.toHaveAttribute('href', '/adm/my/passwd');
		await expect
			.element(page.getByRole('menuitem', { name: '退出' }))
			.toHaveAttribute('type', 'submit');
	});

	it('falls back to name when nick is empty', async () => {
		await render(UserBar, { user: { name: '王维', nick: '  ' } });

		const trigger = page.getByRole('button', { name: '账号菜单' });
		await expect.element(trigger).toHaveTextContent('王 王维');
	});

	it('wraps trigger in admin link when enabled and keeps admin out of menu', async () => {
		await render(UserBar, { user: { name: '李白' }, showAdminLink: true });

		const trigger = page.getByRole('link', { name: '账号菜单' });
		await expect.element(trigger).toHaveAttribute('href', '/adm');

		await trigger.hover();

		await expect
			.element(page.getByRole('menuitem', { name: '个人资料' }))
			.toHaveAttribute('href', '/adm/my/profile');
		await expect.element(page.getByRole('menuitem', { name: '后管端' })).not.toBeInTheDocument();
	});

	it('hides admin link by default', async () => {
		await render(UserBar, { user: { name: '李白' } });

		const trigger = page.getByRole('button', { name: '账号菜单' });
		await trigger.hover();

		await expect.element(page.getByRole('menuitem', { name: '后管端' })).not.toBeInTheDocument();
	});
});
