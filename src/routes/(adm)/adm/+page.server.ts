import type { PageServerLoad } from './$types';
import { requireLogin } from '#lib/server/admin.js';
import { repositories } from '#lib/server/repository/index.js';

async function getDashboardData() {
	const [
		postCount,
		authorCount,
		contentCount,
		quoteCount,
		userCount,
		favoriteCount,
		correctionCount,
		pendingCorrections,
		postsByDynasty,
		postsByForm,
		topPosts,
		recentCorrections
	] = await Promise.all([
		repositories.post.count(),
		repositories.author.count(),
		repositories.content.count(),
		repositories.quote.count(),
		repositories.user.count(),
		repositories.userCollection.count(),
		repositories.correction.count(),
		repositories.correction.countPending(),
		repositories.post.countGroupedByDynasty(),
		repositories.post.countGroupedByForm(),
		repositories.post.listPopular(6),
		repositories.correction.recentPending(5)
	]);

	const [dynasties, forms] = await Promise.all([
		repositories.dynasty.listOrdered(),
		repositories.form.listOrdered()
	]);

	const dynastyName = new Map(dynasties.map((d) => [d.id, d.name]));
	const formName = new Map(forms.map((f) => [f.id, f.name]));

	return {
		counts: {
			post: postCount,
			author: authorCount,
			content: contentCount,
			quote: quoteCount,
			user: userCount,
			favorite: favoriteCount,
			correction: correctionCount,
			pendingCorrections
		},
		dynastyChart: postsByDynasty
			.map((row) => ({
				label: dynastyName.get(row.dynastyId) ?? `#${row.dynastyId}`,
				value: row.count
			}))
			.sort((a, b) => b.value - a.value),
		formChart: postsByForm
			.map((row) => ({ label: formName.get(row.formId) ?? `#${row.formId}`, value: row.count }))
			.sort((a, b) => b.value - a.value),
		topPosts,
		recentCorrections
	};
}

export const load: PageServerLoad = async ({ cookies, url }) => {
	const user = await requireLogin(cookies, url.pathname);
	const canViewStats = user.isSuperAdmin;
	const canHandleCorrection = user.isSuperAdmin;

	const [favoriteCount, correctionCount, pendingCorrections, recentFavorites, recentCorrections] =
		await Promise.all([
			repositories.userCollection.countByUserId(user.id),
			repositories.correction.countByUserId(user.id),
			repositories.correction.countPendingByUserId(user.id),
			repositories.userCollection.recentByUserId(user.id, 5),
			repositories.correction.recentByUserId(user.id, 5)
		]);

	return {
		user,
		canViewStats,
		canHandleCorrection,
		mine: {
			favoriteCount,
			correctionCount,
			pendingCorrections,
			recentFavorites,
			recentCorrections
		},
		stats: canViewStats ? await getDashboardData() : null
	};
};
