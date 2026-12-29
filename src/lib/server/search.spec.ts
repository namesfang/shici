import { describe, expect, it } from 'vitest';
import {
	SEARCH_MAX_KEYWORD_LENGTH,
	SEARCH_TYPES,
	isSearchType,
	normalizeSearchKeyword,
	searchPosts
} from './search.js';

describe('isSearchType', () => {
	it('仅接受 title / author / content', () => {
		for (const type of SEARCH_TYPES) {
			expect(isSearchType(type)).toBe(true);
		}
		expect(isSearchType('dynasty')).toBe(false);
		expect(isSearchType('')).toBe(false);
	});
});

describe('normalizeSearchKeyword', () => {
	it('去除首尾空白并截断到上限', () => {
		expect(normalizeSearchKeyword('  明月  ')).toBe('明月');
		expect(normalizeSearchKeyword(null)).toBe('');
		expect(normalizeSearchKeyword(undefined)).toBe('');
		const long = 'a'.repeat(SEARCH_MAX_KEYWORD_LENGTH + 10);
		expect(normalizeSearchKeyword(long)).toHaveLength(SEARCH_MAX_KEYWORD_LENGTH);
	});
});

describe('searchPosts', () => {
	it('空关键字直接返回空结果且保持分页字段', async () => {
		const result = await searchPosts('title', '', 3, 10);
		expect(result).toEqual({
			type: 'title',
			keyword: '',
			total: 0,
			page: 3,
			totalPages: 1,
			posts: []
		});
	});
});
