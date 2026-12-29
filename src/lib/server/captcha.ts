import { randomInt } from 'node:crypto';
import { hmac } from './auth.js';

// 去掉 I/O/0/1 等易混淆字符
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 4;
export const TTL = 10 * 60 * 1000; // 一张验证码 10 分钟内有效

interface CaptchaChallenge {
	/** 可直接用于 <img src> 的 SVG data URI */
	svg: string;
	/** 自包含签名令牌：过期时间 + 答案的 HMAC，答案本身不下发 */
	token: string;
}

function renderSvg(answer: string): string {
	let glyphs = '';
	for (let i = 0; i < answer.length; i++) {
		const ch = answer[i] ?? 'A';
		const x = 18 + i * 30;
		const y = 36 + randomInt(-5, 6);
		const rotate = randomInt(-20, 21);
		const size = randomInt(25, 31);
		glyphs += `<text x="${x}" y="${y}" font-size="${size}" font-family="Georgia,serif" font-weight="700" fill="#3a3227" transform="rotate(${rotate} ${x} ${y})">${ch}</text>`;
	}
	let noise = '';
	for (let i = 0; i < 4; i++) {
		const x1 = randomInt(0, 30);
		const y1 = randomInt(8, 46);
		const x2 = randomInt(100, 140);
		const y2 = randomInt(8, 46);
		noise += `<path d="M${x1} ${y1} Q70 ${randomInt(0, 52)} ${x2} ${y2}" fill="none" stroke="#b9a98d" stroke-width="1" opacity="0.7"/>`;
	}
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="52" viewBox="0 0 140 52"><rect width="140" height="52" rx="4" fill="#f6f1e7"/>${noise}${glyphs}</svg>`;
	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** 生成一张图形验证码及其签名令牌，无需服务端存储状态 */
export function createCaptcha(): CaptchaChallenge {
	let answer = '';
	for (let i = 0; i < CODE_LENGTH; i++) answer += ALPHABET[randomInt(ALPHABET.length)] ?? 'A';
	const exp = Date.now() + TTL;
	return { svg: renderSvg(answer), token: `${exp}.${hmac(`${answer}|${exp}`)}` };
}
