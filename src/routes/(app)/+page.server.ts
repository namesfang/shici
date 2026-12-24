import type { PageServerLoad } from './$types';
import { repositories } from '#lib/server/repository/index.js';

/** 名句拾遗：按 weight 取已上架名句，文本来自 content 的 [start_id, end_id] 区间 */
async function getQuoteHighlights(limit = 8) {
	const quotes = await repositories.quote.listActive(limit);
	if (!quotes.length) return [];

	const contentIds = quotes.flatMap((q) => {
		const ids: number[] = [];
		for (let id = q.startId; id <= q.endId; id++) ids.push(id);
		return ids;
	});
	const postIds = [...new Set(quotes.map((q) => q.postId))];

	const [lines, posts] = await Promise.all([
		contentIds.length ? repositories.content.listByIds(contentIds) : Promise.resolve([]),
		repositories.post.listWithAuthorAndDynasty(postIds)
	]);

	const lineMap = new Map(lines.map((c) => [c.id, c.content]));
	const postMap = new Map(posts.map((p) => [p.id, p]));

	return quotes.flatMap((q) => {
		const post = postMap.get(q.postId);
		if (!post) return [];

		const text: string[] = [];
		for (let id = q.startId; id <= q.endId; id++) {
			const row = lineMap.get(id);
			if (!row) continue;
			for (const part of row.split(/[\r\n]+/)) {
				const trimmed = part.trim();
				if (trimmed) text.push(trimmed);
			}
		}
		if (!text.length) return [];

		return [
			{
				id: q.id,
				text,
				remark: q.remark,
				postId: post.id,
				title: post.title,
				dynastyId: post.dynastyId,
				dynastyName: post.dynasty?.name ?? '',
				authorName: post.author?.fullname ?? ''
			}
		];
	});
}

/** 首页：按日期确定性挑选一批「今日读诗」+ 热门诗词 + 朝代概览 */
async function getHomeData() {
	const [dynasties, authorCount, postCount, featured, popular, forms, quotes] = await Promise.all([
		repositories.dynasty.listOrdered(),
		repositories.author.count(),
		repositories.post.count(),
		repositories.post.listFirst(40),
		repositories.post.listPopular(8),
		repositories.form.listOrdered(),
		getQuoteHighlights()
	]);

	const dayIndex = Math.floor(Date.now() / 86_400_000) % Math.max(featured.length, 1);
	const pick = featured.slice(dayIndex % Math.max(featured.length - 4, 1));
	const todayIds = pick.slice(0, 4).map((p) => p.id);

	const [todayPosts, countsByDynasty, todayContents] = await Promise.all([
		todayIds.length ? repositories.post.listWithAuthorAndDynasty(todayIds) : Promise.resolve([]),
		repositories.post.countGroupedByDynasty(),
		todayIds.length ? repositories.content.listByPostIds(todayIds) : Promise.resolve([])
	]);

	const firstLine = new Map<number, string>();
	for (const row of todayContents) {
		if (!firstLine.has(row.postId)) {
			firstLine.set(row.postId, row.content.split(/[\r\n，。？！；]/)[0].trim());
		}
	}

	const countMap = new Map(countsByDynasty.map((r) => [r.dynastyId, r.count]));
	const popularWithAuthor = popular.length
		? await repositories.post.listWithAuthorAndDynasty(popular.map((x) => x.id))
		: [];

	return {
		dynasties: dynasties.map((d) => ({ ...d, postCount: countMap.get(d.id) ?? 0 })),
		authorCount,
		postCount,
		today: todayPosts.map((p) => ({ ...p, excerpt: firstLine.get(p.id) ?? '' })),
		popular: popularWithAuthor.sort((a, b) => b.visited - a.visited),
		forms,
		quotes
	};
}

export const load: PageServerLoad = async () => ({
	...(await getHomeData()),
	title: '首页'
});
