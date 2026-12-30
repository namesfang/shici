export type DropdownSize = 'small' | 'middle' | 'large';

export type DropdownItem = {
	label: string;
	/** 点击后跳转的地址；与 post 同时设置时以 POST 表单提交 */
	href?: string;
	/** 为 true 时渲染为 POST 表单（如退出登录），提交到 href */
	post?: boolean;
	/** 额外的点击回调，在跳转或关闭前触发 */
	onclick?: (event: MouseEvent) => void;
	/** 危险操作，悬停时以朱砂色强调 */
	danger?: boolean;
};
