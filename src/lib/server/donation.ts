import { parseConfigSwitch, decodeConfigValue } from '../components/(adm)/config-param.js';
import { DONATION_DISABLED_KEY } from '../donation.js';
import { repositories } from './repository/index.js';

/**
 * 赞助入口开关：读取 disabled_donation，值为 0 时开启。
 * 配置缺失、被禁用或值无法识别时一律视为关闭。
 */
export async function donationEnabled(): Promise<boolean> {
	const row = await repositories.configuration.findEnabledByKey(DONATION_DISABLED_KEY);
	if (!row) return false;
	return !parseConfigSwitch(decodeConfigValue(row.value), true);
}
