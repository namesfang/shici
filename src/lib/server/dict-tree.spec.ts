import { describe, expect, it } from 'vitest';
import { buildDictTree, type DictTreeRow } from './dict-tree.js';

function row(
	id: number,
	parentId: number | null,
	key: string,
	label: string,
	orderNumber = 99
): DictTreeRow {
	return {
		id,
		parentId,
		key,
		label,
		value: '',
		value2: '',
		orderNumber,
		isClassified: false,
		disabled: false
	};
}

const rows: DictTreeRow[] = [
	row(1, null, 'switch_options', '开关选项'),
	row(2, 1, 'switch_options', '开启'),
	row(3, 1, 'switch_options', '关闭'),
	row(4, null, 'collection_options', '收藏类型'),
	row(5, 4, 'collection_options', '诗词'),
	row(6, 4, 'collection_options', '作者'),
	row(7, 5, 'collection_options', '子分类')
];

describe('buildDictTree', () => {
	it('按父子关系深度优先展开，并标注层级与是否有子项', () => {
		const tree = buildDictTree(rows);
		expect(
			tree.map((item) => [item.id, item.depth, item.hasChildren, item.isGroup, item.parentLabel])
		).toEqual([
			[1, 0, true, true, '（顶级分组）'],
			[2, 1, false, false, '开关选项'],
			[3, 1, false, false, '开关选项'],
			[4, 0, true, true, '（顶级分组）'],
			[5, 1, true, true, '收藏类型'],
			[7, 2, false, false, '诗词'],
			[6, 1, false, false, '收藏类型']
		]);
	});

	it('父级不存在的孤立项与成环数据兜底为顶级展示', () => {
		const dirty: DictTreeRow[] = [
			row(10, null, 'k', '根'),
			row(11, 999, 'k', '孤立项'),
			row(12, 13, 'k', '环甲'),
			row(13, 12, 'k', '环乙')
		];
		const tree = buildDictTree(dirty);
		expect(tree.map((item) => [item.id, item.depth, item.parentLabel])).toEqual([
			[10, 0, '（顶级分组）'],
			[11, 0, '#999'],
			[12, 0, '环乙'],
			[13, 1, '环甲']
		]);
	});

	it('关键词匹配 key 或名称，并保留祖先与后代上下文', () => {
		const byKey = buildDictTree(rows, 'switch');
		expect(byKey.map((item) => item.id)).toEqual([1, 2, 3]);

		const byLabel = buildDictTree(rows, '作者');
		expect(byLabel.map((item) => [item.id, item.depth])).toEqual([
			[4, 0],
			[6, 1]
		]);

		const byGroupLabel = buildDictTree(rows, '收藏类型');
		expect(byGroupLabel.map((item) => item.id)).toEqual([4, 5, 7, 6]);

		expect(buildDictTree(rows, '不存在的关键词')).toEqual([]);
	});
});
