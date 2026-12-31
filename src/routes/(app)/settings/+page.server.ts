import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { TITLE } from '$app/env/public';
import { getSessionUser } from '#lib/server/auth.js';
import { repositories } from '#lib/server/repository/index.js';
import { requireSuperAdmin } from '#lib/server/admin.js';
import { parseForm, str } from '#lib/server/form.js';
import {
	parseConfigParam,
	type ConfigOption,
	type ConfigParam
} from '#lib/components/(adm)/config-param.js';
import {
	encodeConfigInput,
	resolveConfigOptions,
	resolveDisplayConfigValue
} from '#lib/server/config-values.js';

interface ConfigField {
	id: number;
	key: string;
	label: string;
	desc: string;
	value: string;
	value2: string;
	param: ConfigParam;
	options: ConfigOption[];
}

interface ConfigGroup {
	id: number | null;
	label: string;
	desc: string;
	fields: ConfigField[];
}

export const load: PageServerLoad = async ({ cookies, fetch }) => {
	const [user, rows] = await Promise.all([
		getSessionUser(cookies),
		repositories.configuration.listPublic()
	]);

	const visibleIds = new Set(rows.map((r) => r.id));
	const parentIds = new Set(rows.map((r) => r.parentId).filter((id): id is number => id !== null));
	const groups: ConfigGroup[] = [];
	const groupMap = new Map<number | null, ConfigGroup>();
	const ensureGroup = (id: number | null, label: string, desc: string): ConfigGroup => {
		let group = groupMap.get(id);
		if (!group) {
			group = { id, label, desc, fields: [] };
			groupMap.set(id, group);
			groups.push(group);
		}
		return group;
	};
	const topLevel = ensureGroup(null, '站点设置', '');

	// 父节点仅作分组标题，不生成表单项
	for (const row of rows) {
		if (parentIds.has(row.id)) ensureGroup(row.id, row.label, row.desc);
	}

	const fields: { group: ConfigGroup; row: (typeof rows)[number]; param: ConfigParam }[] = [];
	for (const row of rows) {
		if (parentIds.has(row.id)) continue;
		const parentId = row.parentId !== null && visibleIds.has(row.parentId) ? row.parentId : null;
		const group = parentId === null ? topLevel : ensureGroup(parentId, '', '');
		fields.push({ group, row, param: parseConfigParam(row.param) });
	}
	const resolved = await Promise.all(
		fields.map(async (f) => ({ ...f, options: await resolveConfigOptions(f.param, fetch) }))
	);
	for (const f of resolved) {
		f.group.fields.push({
			id: f.row.id,
			key: f.row.key,
			label: f.row.label,
			desc: f.row.desc,
			value: resolveDisplayConfigValue(f.row.value, f.param),
			value2: f.row.value2,
			param: f.param,
			options: f.options
		});
	}

	return {
		canEdit: user?.isSuperAdmin ?? false,
		groups: groups.filter((g) => g.fields.length > 0),
		description: `${TITLE}站点设置：查看并修改公开的系统配置项。`
	};
};

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ keys: str }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		let keys: unknown;
		try {
			keys = JSON.parse(parsed.data.keys);
		} catch {
			return fail(400, { message: '提交的配置项无效' });
		}
		if (!Array.isArray(keys) || !keys.every((k) => typeof k === 'string')) {
			return fail(400, { message: '提交的配置项无效' });
		}
		const allowed = new Set(keys);
		const rows = await repositories.configuration.listPublic();
		const parentIds = new Set(
			rows.map((r) => r.parentId).filter((id): id is number => id !== null)
		);
		const byKey = new Map(rows.filter((r) => !parentIds.has(r.id)).map((r) => [r.key, r]));
		for (const key of allowed) {
			const row = byKey.get(key);
			if (!row) continue;
			const param = parseConfigParam(row.param);
			const raw = parsed.raw[`c:${key}`];
			const text = typeof raw === 'string' ? raw : '';
			const encoded = encodeConfigInput(param, text);
			if (encoded.skip) continue;
			await repositories.configuration.updateValueById(row.id, encoded.stored);
		}
		return { message: '已保存' };
	}
};
