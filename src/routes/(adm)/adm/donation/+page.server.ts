import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { keywordParam, paging, requireSuperAdmin } from '#lib/server/admin.js';
import { int, parseForm, positiveId, requiredStr, str } from '#lib/server/form.js';
import { DONATION_AMOUNT_MAX_CENTS, parseDateInput, parseYuanToCents } from '#lib/donation.js';
import { repositories } from '#lib/server/repository/index.js';

const saveSchema = z
	.object({
		id: int(0),
		// 捐赠名称：用于在捐赠列表中展示
		name: requiredStr('请填写捐赠名称'),
		// 金额（元），最多两位小数
		amount: str,
		// 捐赠日期 YYYY-MM-DD
		donatedAt: str
	})
	.superRefine((v, ctx) => {
		if (v.name.length > 40) {
			ctx.addIssue({ code: 'custom', message: '捐赠名称不能超过 40 个字符', path: ['name'] });
		}
		const cents = parseYuanToCents(v.amount);
		if (cents === null || cents <= 0) {
			ctx.addIssue({
				code: 'custom',
				message: '请填写正确的捐赠金额（元，最多两位小数）',
				path: ['amount']
			});
		} else if (cents > DONATION_AMOUNT_MAX_CENTS) {
			ctx.addIssue({ code: 'custom', message: '单笔捐赠金额不能超过 100 万元', path: ['amount'] });
		}
		if (!parseDateInput(v.donatedAt)) {
			ctx.addIssue({ code: 'custom', message: '请选择正确的捐赠日期', path: ['donatedAt'] });
		}
	});

export const load: PageServerLoad = async ({ cookies, url }) => {
	await requireSuperAdmin(cookies, url.pathname + url.search);
	const keyword = keywordParam(url, 40);
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
	const rows = await repositories.donation.listLatest();
	const filtered = keyword
		? rows.filter((row) => row.name.toLowerCase().includes(keyword.toLowerCase()))
		: rows;
	const pageRows = filtered.slice((page - 1) * 20, page * 20);

	return {
		keyword,
		...paging(page, filtered.length, 20),
		items: pageRows.map((row) => ({
			id: row.id,
			name: row.name,
			amountCents: row.amountCents,
			donatedAt: row.donatedAt,
			createdAt: row.createdAt
		}))
	};
};

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, saveSchema);
		if (!parsed.ok) return fail(400, { message: parsed.message });

		const { id } = parsed.data;
		const amountCents = parseYuanToCents(parsed.data.amount);
		const donatedAt = parseDateInput(parsed.data.donatedAt);
		if (amountCents === null || !donatedAt) {
			return fail(400, { message: '请填写正确的捐赠金额与日期' });
		}
		const data = { name: parsed.data.name, amountCents, donatedAt };

		if (id > 0) {
			const updated = await repositories.donation.updateById(id, data);
			if (!updated) return fail(404, { message: '捐赠记录不存在' });
		} else {
			await repositories.donation.create(data);
		}
		return { message: '已保存' };
	},
	delete: async ({ request, cookies, url }) => {
		await requireSuperAdmin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: positiveId }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		await repositories.donation.deleteById(parsed.data.id);
		return { message: '已删除' };
	}
};
