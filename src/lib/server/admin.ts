import { error, redirect, type Cookies } from '@sveltejs/kit';
import { getSessionUser, type SessionUser } from './auth.js';

export async function requireSuperAdmin(cookies: Cookies, returnTo = '/adm'): Promise<SessionUser> {
	const user = await getSessionUser(cookies);
	if (!user) {
		redirect(303, `/login?redirectTo=${encodeURIComponent(returnTo)}`);
	}
	if (!user.isSuperAdmin) {
		error(403, '仅超级管理员可访问该模块');
	}
	return user;
}

export async function requireLogin(cookies: Cookies, returnTo = '/adm'): Promise<SessionUser> {
	const user = await getSessionUser(cookies);
	if (!user) {
		redirect(303, `/login?redirectTo=${encodeURIComponent(returnTo)}`);
	}
	return user;
}

const ADMIN_PAGE_SIZE = 20;

export function keywordParam(url: URL, max = 80): string {
	return (url.searchParams.get('keyword') ?? '').trim().slice(0, max);
}

export function paging(page: number, total: number, size = ADMIN_PAGE_SIZE) {
	return {
		page,
		total,
		size,
		totalPages: Math.max(1, Math.ceil(total / size)),
		offset: (page - 1) * size
	};
}

export function likePattern(keyword: string): string {
	return `%${keyword}%`;
}
