import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { ADMIN_NAV } from '#lib/admin-nav.js';
import { getSessionUser } from '#lib/server/auth.js';

export const load: LayoutServerLoad = async ({ cookies, url }) => {
	const user = await getSessionUser(cookies);
	if (!user) {
		redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname + url.search)}`);
	}

	const nav = ADMIN_NAV.map((group) => ({
		...group,
		items: group.items.filter((item) => item.common || user.isSuperAdmin)
	})).filter((group) => group.items.length > 0);

	return { user, nav };
};
