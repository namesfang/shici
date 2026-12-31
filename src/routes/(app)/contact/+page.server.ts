import { TITLE } from '$app/env/public';
import { decodeConfigValue } from '#lib/components/(adm)/config-param.js';
import { repositories } from '#lib/server/repository/index.js';
import type { PageServerLoad } from './$types';

/** 联系邮箱配置键 */
const CONTACT_EMAIL_CONFIG_KEY = 'contact_email';
/** 微信二维码 / 微信号配置键 */
const CONTACT_WECHAT_CONFIG_KEY = 'contact_wechat';
/** QQ 讨论群配置键 */
const CONTACT_QQ_GROUP_CONFIG_KEY = 'contact_qq_group';

export const load: PageServerLoad = async () => {
	const [emailRow, wechatRow, qqGroupRow] = await Promise.all([
		repositories.configuration.findEnabledValueByKey(CONTACT_EMAIL_CONFIG_KEY),
		repositories.configuration.findEnabledValueByKey(CONTACT_WECHAT_CONFIG_KEY),
		repositories.configuration.findEnabledValueByKey(CONTACT_QQ_GROUP_CONFIG_KEY)
	]);

	return {
		email: decodeConfigValue(emailRow?.value).trim(),
		wechat: decodeConfigValue(wechatRow?.value).trim(),
		qqGroup: decodeConfigValue(qqGroupRow?.value).trim(),
		description: `联系${TITLE}：通过联系邮箱、QQ 讨论群或微信与我们取得联系。`
	};
};
