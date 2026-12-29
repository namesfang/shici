import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	TITLE: {
		public: true,
		schema: (value) => value || '中华诗词网',
		description: '站点公共标题（前台/后管端通用）'
	}
});
