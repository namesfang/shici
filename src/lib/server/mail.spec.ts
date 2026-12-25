import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	buildPasswordResetMail,
	buildRegistrationMail,
	checkMailDomain,
	formatTtl,
	getMailConfig,
	isValidEmail,
	normalizeEmail,
	resolveSiteOrigin,
	sendRegistrationNotice
} from './mail.js';

afterEach(() => {
	vi.unstubAllEnvs();
	vi.restoreAllMocks();
});

describe('邮箱校验与归一化', () => {
	it('归一化会去空白并转小写', () => {
		expect(normalizeEmail('  Foo.Bar@Example.COM ')).toBe('foo.bar@example.com');
	});

	it('接受常见邮箱格式', () => {
		expect(isValidEmail('user@example.com')).toBe(true);
		expect(isValidEmail('a.b+tag@sub.example.cn')).toBe(true);
	});

	it('拒绝空值、无 @、无域名后缀、超长与连续点', () => {
		for (const bad of ['', 'abc', 'a@b', 'a@b.', '@b.com', 'a@b..com', 'a b@c.com', 'a@b@c.com']) {
			expect(isValidEmail(bad)).toBe(false);
		}
		expect(isValidEmail(`${'a'.repeat(65)}@example.com`)).toBe(false);
		expect(isValidEmail(`a@${'b'.repeat(255)}.com`)).toBe(false);
	});
});

describe('SMTP 配置读取', () => {
	it('未配置 SMTP_HOST 时返回 null', () => {
		vi.stubEnv('SMTP_HOST', '');
		expect(getMailConfig()).toBeNull();
	});

	it('按端口推断默认加密方式，并回退发件地址为 SMTP_USER', () => {
		vi.stubEnv('SMTP_HOST', 'smtp.example.com');
		vi.stubEnv('SMTP_PORT', '');
		vi.stubEnv('SMTP_SECURE', '');
		vi.stubEnv('SMTP_USER', 'noreply@example.com');
		vi.stubEnv('SMTP_PASS', 'secret');
		vi.stubEnv('MAIL_FROM', '');
		vi.stubEnv('MAIL_FROM_NAME', '');
		const config = getMailConfig();
		expect(config).toMatchObject({
			host: 'smtp.example.com',
			port: 465,
			secure: true,
			from: 'noreply@example.com',
			fromName: '中华诗词网'
		});
	});

	it('SMTP_SECURE=false 时使用非 SSL 端口配置', () => {
		vi.stubEnv('SMTP_HOST', 'smtp.example.com');
		vi.stubEnv('SMTP_PORT', '587');
		vi.stubEnv('SMTP_SECURE', 'false');
		vi.stubEnv('SMTP_USER', 'u@example.com');
		vi.stubEnv('MAIL_FROM', 'noreply@example.com');
		const config = getMailConfig();
		expect(config?.port).toBe(587);
		expect(config?.secure).toBe(false);
		expect(config?.from).toBe('noreply@example.com');
	});
});

describe('站点地址与时长文案', () => {
	it('SITE_ORIGIN 优先并去掉末尾斜杠', () => {
		vi.stubEnv('SITE_ORIGIN', 'https://shici.example.com///');
		expect(resolveSiteOrigin('http://localhost:5173')).toBe('https://shici.example.com');
	});

	it('未配置 SITE_ORIGIN 时使用回退来源', () => {
		vi.stubEnv('SITE_ORIGIN', '');
		expect(resolveSiteOrigin('http://localhost:5173/')).toBe('http://localhost:5173');
	});

	it('小时数格式化为中文时长', () => {
		expect(formatTtl(24)).toBe('24 小时');
		expect(formatTtl(1)).toBe('1 小时');
		expect(formatTtl(0.5)).toBe('30 分钟');
		expect(formatTtl(1.5)).toBe('1 小时 30 分钟');
	});
});

describe('邮件模板', () => {
	it('注册通知包含账号名与登录地址', () => {
		const mail = buildRegistrationMail({ name: '李白', origin: 'https://shici.example.com/' });
		expect(mail.subject).toContain('注册成功');
		expect(mail.text).toContain('李白');
		expect(mail.text).toContain('https://shici.example.com/login');
		expect(mail.html).toContain('https://shici.example.com/login');
	});

	it('注册通知对 HTML 特殊字符转义', () => {
		const mail = buildRegistrationMail({ name: '<b>&"', origin: 'https://a.example.com' });
		expect(mail.html).toContain('&lt;b&gt;&amp;&quot;');
		expect(mail.html).not.toContain('<b>&"');
	});

	it('找回密码邮件包含一次性链接与有效期', () => {
		const mail = buildPasswordResetMail({
			name: '杜甫',
			origin: 'https://shici.example.com',
			token: 'tok_en+1',
			ttlHours: 24
		});
		expect(mail.subject).toContain('找回密码');
		expect(mail.text).toContain('https://shici.example.com/reset-password?token=tok_en%2B1');
		expect(mail.text).toContain('24 小时');
		expect(mail.html).toContain('https://shici.example.com/reset-password?token=tok_en%2B1');
		expect(mail.text).not.toContain('验证码');
		expect(mail.html).not.toContain('验证码');
	});
});

describe('发送降级与域名预检', () => {
	it('非法收件地址直接跳过', async () => {
		const result = await sendRegistrationNotice({
			to: 'not-an-email',
			name: '测试',
			origin: 'https://example.com'
		});
		expect(result).toEqual({ delivered: false, skipped: 'invalid' });
	});

	it('SMTP 未配置时不发信，仅记录日志并返回 unconfigured', async () => {
		vi.stubEnv('SMTP_HOST', '');
		const info = vi.spyOn(console, 'info').mockImplementation(() => {});
		const result = await sendRegistrationNotice({
			to: 'user@example.com',
			name: '测试',
			origin: 'https://example.com'
		});
		expect(result).toEqual({ delivered: false, skipped: 'unconfigured' });
		expect(info).toHaveBeenCalledOnce();
		expect(String(info.mock.calls[0]?.[0])).toContain('https://example.com/login');
	});

	it('缺少域名的地址判定为不可达', async () => {
		expect(await checkMailDomain('invalid')).toBe('unreachable');
	});
});
