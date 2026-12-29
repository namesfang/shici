import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireSuperAdmin } from '#lib/server/admin.js';
import { parseForm, requiredStr } from '#lib/server/form.js';
import {
	decodeConfigValue,
	isConfigValueHidden,
	parseConfigParam,
	type ConfigOption,
	type ConfigParam
} from '#lib/components/(adm)/config-param.js';
import { encodeConfigInput, resolveConfigOptions } from '#lib/server/config-values.js';
import { repositories } from '#lib/server/repository/index.js';

const rawText = z.preprocess((value) => (typeof value === 'string' ? value : ''), z.string());

interface AdminConfigField {
	id: number;
	key: string;
	label: string;
	desc: string;
	param: ConfigParam;
	value: string;
	options: ConfigOption[];
	hidden: boolean;
	hasValue: boolean;
	isClassified: boolean;
}

interface AdminConfigGroup {
	key: string;
	id: number | null;
	label: string;
	desc: string;
	fields: AdminConfigField[];
}

async function prepareFields(
	rows: Awaited<ReturnType<typeof repositories.configuration.listOrdered>>,
	fetchFn: typeof fetch
): Promise<AdminConfigField[]> {
	return Promise.all(
		rows.map(async (row) => {
			const param = parseConfigParam(row.param);
			const hidden = isConfigValueHidden(param);
			const decoded = decodeConfigValue(row.value);
			return {
				id: row.id,
				key: row.key,
				label: row.label,
				desc: row.desc,
				param,
				hidden,
				hasValue: decoded.trim() !== '',
				isClassified: row.isClassified,
				value: hidden ? '' : decoded || param.value || '',
				options: await resolveConfigOptions(param, fetchFn)
			};
		})
	);
}

export const load: PageServerLoad = async ({ cookies, url, fetch }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const all = await repositories.configuration.listOrdered();
	const parentIds = new Set(
		all.map((row) => row.parentId).filter((id): id is number => id !== null)
	);

	const groups: AdminConfigGroup[] = [];
	for (const row of all) {
		if (!parentIds.has(row.id)) continue;
		const children = all.filter((child) => child.parentId === row.id);
		if (children.length === 0) continue;
		groups.push({
			key: `group-${row.id}`,
			id: row.id,
			label: row.label,
			desc: row.desc,
			fields: await prepareFields(children, fetch)
		});
	}

	// 兼容尚未挂到分组下的顶层配置项
	const orphanRows = all.filter((row) => row.parentId === null && !parentIds.has(row.id));
	if (orphanRows.length > 0) {
		groups.push({
			key: 'group-ungrouped',
			id: null,
			label: '其他配置',
			desc: '',
			fields: await prepareFields(orphanRows, fetch)
		});
	}

	return {
		groups,
		totalFields: groups.reduce((sum, group) => sum + group.fields.length, 0)
	};
};

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(
			request,
			z.object({
				key: requiredStr('配置项无效'),
				value: rawText
			})
		);
		if (!parsed.ok) return fail(400, { message: parsed.message });

		const row = await repositories.configuration.findByKey(parsed.data.key);
		if (!row) return fail(404, { message: '配置项不存在' });
		if ((await repositories.configuration.countByParentId(row.id)) > 0) {
			return fail(400, { message: '分组节点不能直接修改' });
		}

		const param = parseConfigParam(row.param);
		const encoded = encodeConfigInput(param, parsed.data.value);
		if (!encoded.skip) {
			await repositories.configuration.updateValueById(row.id, encoded.stored);
		}
		return {
			message: '已保存',
			key: row.key,
			cleared: encoded.cleared,
			at: Date.now()
		};
	}
};
