export interface DictTreeRow {
	id: number;
	parentId: number | null;
	key: string;
	label: string;
	value: string;
	value2: string;
	orderNumber: number;
	isClassified: boolean;
	disabled: boolean;
}

export interface DictTreeItem extends DictTreeRow {
	/** 层级深度，顶级为 0 */
	depth: number;
	/** 是否有子项（子项受关键词过滤影响） */
	hasChildren: boolean;
	/** 是否分组：顶级节点（按 key 分组）或带子项的节点 */
	isGroup: boolean;
	/** 父级展示名；顶级显示「（顶级分组）」 */
	parentLabel: string;
}

/**
 * 按 parentId 把字典行组装为深度优先的先序树列表。
 * - 行顺序决定同级顺序（仓储已按 id 升序排序）；
 * - 父级不存在的孤立项、以及父级引用成环的脏数据兜底作为顶级展示；
 * - 传入关键词时同时匹配 key 与名称，命中节点的祖先与后代一并保留以维持树上下文。
 */
export function buildDictTree(rows: readonly DictTreeRow[], keyword = ''): DictTreeItem[] {
	const byId = new Map(rows.map((row) => [row.id, row]));
	const childrenOf = new Map<number, DictTreeRow[]>();
	for (const row of rows) {
		if (row.parentId === null) continue;
		const children = childrenOf.get(row.parentId);
		if (children) children.push(row);
		else childrenOf.set(row.parentId, [row]);
	}

	const kw = keyword.trim().toLowerCase();
	const keep = new Set<number>();
	if (kw) {
		const matched = rows.filter(
			(row) => row.key.toLowerCase().includes(kw) || row.label.toLowerCase().includes(kw)
		);
		for (const row of matched) {
			// 命中节点自身及祖先链
			keep.add(row.id);
			let current = row;
			const seen = new Set<number>([row.id]);
			while (current.parentId !== null) {
				const parent = byId.get(current.parentId);
				if (!parent || seen.has(parent.id)) break;
				seen.add(parent.id);
				keep.add(parent.id);
				current = parent;
			}
		}
		// 命中节点的全部后代（命中分组名称时展示其下字典项）
		const stack = [...matched];
		const expanded = new Set<number>();
		while (stack.length > 0) {
			const row = stack.pop()!;
			if (expanded.has(row.id)) continue;
			expanded.add(row.id);
			for (const child of childrenOf.get(row.id) ?? []) {
				keep.add(child.id);
				if (!expanded.has(child.id)) stack.push(child);
			}
		}
	} else {
		for (const row of rows) keep.add(row.id);
	}

	const roots = rows.filter(
		(row) => keep.has(row.id) && (row.parentId === null || !byId.has(row.parentId))
	);
	const items: DictTreeItem[] = [];
	const visited = new Set<number>();

	const walk = (row: DictTreeRow, depth: number) => {
		if (visited.has(row.id)) return;
		visited.add(row.id);
		const children = (childrenOf.get(row.id) ?? []).filter(
			(child) => keep.has(child.id) && !visited.has(child.id)
		);
		items.push({
			...row,
			depth,
			hasChildren: children.length > 0,
			isGroup: depth === 0 || children.length > 0,
			parentLabel:
				row.parentId === null
					? '（顶级分组）'
					: (byId.get(row.parentId)?.label ?? `#${row.parentId}`)
		});
		for (const child of children) walk(child, depth + 1);
	};

	for (const root of roots) walk(root, 0);
	// 兜底：成环等无法从根遍历到的节点
	for (const row of rows) {
		if (keep.has(row.id) && !visited.has(row.id)) walk(row, 0);
	}
	return items;
}
