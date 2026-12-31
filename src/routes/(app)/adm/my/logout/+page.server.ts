import type { Actions, PageServerLoad } from './$types';
import { TITLE } from '$app/env/public';
import { SESSION_COOKIE } from '#lib/server/auth.js';

export const load: PageServerLoad = () => ({ description: `退出${TITLE}账号登录。` });

export const actions: Actions = {
	default: ({ cookies }) => {
		cookies.delete(SESSION_COOKIE, { path: '/' });
		return { done: true, message: '已退出登录' };
	}
};
