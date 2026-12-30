import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/** 兜底未匹配到任何前台路由的路径，交给 (app)/+error.svelte 渲染 404 */
export const load: PageServerLoad = () => {
	error(404, '页面不存在');
};
