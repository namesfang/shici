import type { RequestHandler } from './$types';
import { createCaptcha } from '#lib/server/captcha.js';

/** 更换验证码：返回自包含签名令牌，无需服务端存储 */
export const GET: RequestHandler = () =>
	Response.json(createCaptcha(), { headers: { 'cache-control': 'no-store' } });
