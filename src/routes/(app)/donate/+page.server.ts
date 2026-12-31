import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { TITLE } from '$app/env/public';
import { decodeConfigValue } from '#lib/components/(adm)/config-param.js';
import { DONATION_ALIPAY_KEY, DONATION_WECHAT_KEY } from '#lib/donation.js';
import { donationEnabled } from '#lib/server/donation.js';
import { repositories } from '#lib/server/repository/index.js';

export const load: PageServerLoad = async () => {
	if (!(await donationEnabled())) error(404, '页面不存在');

	const [alipayRow, wechatRow, donations] = await Promise.all([
		repositories.configuration.findEnabledValueByKey(DONATION_ALIPAY_KEY),
		repositories.configuration.findEnabledValueByKey(DONATION_WECHAT_KEY),
		repositories.donation.listLatest()
	]);

	return {
		alipay: decodeConfigValue(alipayRow?.value).trim(),
		wechat: decodeConfigValue(wechatRow?.value).trim(),
		description: `支持${TITLE}持续维护：使用支付宝或微信扫码请作者喝杯咖啡，感谢每一份支持。`,
		donations: donations.map((row) => ({
			id: row.id,
			name: row.name,
			amountCents: row.amountCents,
			donatedAt: row.donatedAt
		}))
	};
};
