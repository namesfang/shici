import type { Actions, PageServerLoad } from './$types';
import { SESSION_COOKIE } from '#lib/server/auth.js';

export const load: PageServerLoad = () => ({});

export const actions: Actions = {
	default: ({ cookies }) => {
		cookies.delete(SESSION_COOKIE, { path: '/' });
		return { done: true, message: '已退出登录' };
	}
};
