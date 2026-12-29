import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { paging, requireLogin } from '#lib/server/admin.js';
import { int, parseForm } from '#lib/server/form.js';
import {
	COLLECTION_TYPE_AUTHOR,
	COLLECTION_TYPE_POST,
	collectionTypeFromOption,
	repositories
} from '#lib/server/repository/index.js';

/** 收藏分类字典 key */
const COLLECTION_OPTIONS_KEY = 'collection_options';

interface CollectionTab {
	key: string;
	label: string;
	type: number | null;
}

const FALLBACK_TABS: CollectionTab[] = [
	{ key: 'content', label: '诗词', type: COLLECTION_TYPE_POST },
	{ key: 'author', label: '作者', type: COLLECTION_TYPE_AUTHOR }
];

/** 从字典 collection_options 读取收藏分类，字典为空时回退默认分类 */
async function loadCollectionTabs(): Promise<CollectionTab[]> {
	const rows = await repositories.dict.listEnabledByKey(COLLECTION_OPTIONS_KEY);
	const seen = new Set<string>();
	const tabs: CollectionTab[] = [];
	for (const row of rows) {
		const key = row.value.trim();
		if (!key || seen.has(key)) continue;
		seen.add(key);
		tabs.push({ key, label: row.label, type: collectionTypeFromOption(key) });
	}
	return tabs.length ? tabs : FALLBACK_TABS;
}

export const load: PageServerLoad = async ({ cookies, url }) => {
	const user = await requireLogin(cookies, url.pathname + url.search);
	const page = Math.max(1, Number(url.searchParams.get('page')) || 1);

	const tabs = await loadCollectionTabs();
	const requested = url.searchParams.get('tab');
	const activeTab = tabs.find((tab) => tab.key === requested) ?? tabs[0];

	const [{ total, items: rows }, allTotal] = await Promise.all([
		activeTab.type === null
			? Promise.resolve({ total: 0, items: [] })
			: repositories.userCollection.listPageByUserId(user.id, {
					page,
					size: 20,
					type: activeTab.type
				}),
		repositories.userCollection.countByUserId(user.id)
	]);

	const postIds = [
		...new Set(rows.filter((r) => r.type === COLLECTION_TYPE_POST).map((r) => r.linkId))
	];
	const authorIds = [
		...new Set(rows.filter((r) => r.type === COLLECTION_TYPE_AUTHOR).map((r) => r.linkId))
	];
	const [posts, favoriteAuthors] = await Promise.all([
		postIds.length ? repositories.post.listBasicByIds(postIds) : Promise.resolve([]),
		authorIds.length ? repositories.author.listNameByIds(authorIds) : Promise.resolve([])
	]);
	const postMap = new Map(posts.map((p) => [p.id, p]));
	const allAuthorIds = [...new Set([...authorIds, ...posts.map((p) => p.authorId)])];
	const authorRows = allAuthorIds.length
		? await repositories.author.listNameByIds(allAuthorIds)
		: [];
	const authorMap = new Map(authorRows.map((a) => [a.id, a.fullname]));
	const favoriteAuthorMap = new Map(favoriteAuthors.map((a) => [a.id, a.fullname]));

	return {
		...paging(page, total, 20),
		allTotal,
		tab: activeTab.key,
		tabs: tabs.map(({ key, label }) => ({ key, label })),
		items: rows.map((c) => {
			const post = c.type === COLLECTION_TYPE_POST ? postMap.get(c.linkId) : undefined;
			const authorName =
				c.type === COLLECTION_TYPE_AUTHOR ? favoriteAuthorMap.get(c.linkId) : undefined;
			return {
				...c,
				title:
					c.type === COLLECTION_TYPE_AUTHOR
						? (authorName ?? `#${c.linkId}`)
						: (post?.title ?? `#${c.linkId}`),
				authorName: post ? (authorMap.get(post.authorId) ?? '') : '',
				dynastyId: post?.dynastyId ?? 0
			};
		})
	};
};

export const actions: Actions = {
	remove: async ({ request, cookies, url }) => {
		const user = await requireLogin(cookies, url.pathname);
		const parsed = await parseForm(request, z.object({ id: int() }));
		if (!parsed.ok) return fail(400, { message: parsed.message });
		const { id } = parsed.data;
		await repositories.userCollection.deleteOwnedById(id, user.id);
		return { message: '已取消收藏' };
	}
};
