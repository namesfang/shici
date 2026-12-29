export type AutoCompleteSize = 'small' | 'middle' | 'large';

export type AutoCompleteOption = {
	value: string | number;
	label: string;
	/** 辅助说明，仅在下拉项中展示，不写入输入框 */
	description?: string;
};

export type AutoCompleteFetcher = (
	keyword: string,
	options: { signal: AbortSignal }
) => Promise<AutoCompleteOption[]>;
