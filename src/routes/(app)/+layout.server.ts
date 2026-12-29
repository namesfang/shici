import type { LayoutServerLoad } from './$types';
import * as publicEnv from '$app/env/public';
import { isConfigValueHidden, parseConfigParam } from '#lib/components/(adm)/config-param.js';
import { getSessionUser } from '#lib/server/auth.js';
import { donationEnabled } from '#lib/server/donation.js';
import { repositories } from '#lib/server/repository/index.js';

async function getLayoutData() {
	const [dynasties, authorCount, postCount, dict, configurations, canDonate] = await Promise.all([
		repositories.dynasty.listOrdered(),
		repositories.author.count(),
		repositories.post.count(),
		repositories.dict.listPublic(),
		repositories.configuration.listPublic(),
		donationEnabled()
	]);

	const dictMap: Record<string, { value: string; label: string }[]> = {};
	for (const row of dict) {
		(dictMap[row.key] ??= []).push({ value: row.value, label: row.label });
	}

	// 有下级的父节点仅作分组，不作为配置项下发
	const parentIds = new Set(
		configurations.map((c) => c.parentId).filter((id): id is number => id !== null)
	);
	const control: Record<string, string> = {};
	for (const row of configurations) {
		if (parentIds.has(row.id)) continue;
		if (isConfigValueHidden(parseConfigParam(row.param))) continue;
		control[row.key] = row.value;
	}

	return {
		dynasties,
		authorCount,
		postCount,
		dict: dictMap,
		control,
		donationEnabled: canDonate,
		// 注入全部公共环境变量（src/env.ts 中 public: true 的项）
		env: { ...publicEnv }
	};
}

export const load: LayoutServerLoad = async ({ cookies }) => {
	const [data, user] = await Promise.all([getLayoutData(), getSessionUser(cookies)]);
	return { ...data, user };
};
