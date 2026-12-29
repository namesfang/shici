export type SelectValue = string | number;
export type SelectOption = {
	value: SelectValue;
	label: string;
	disabled?: boolean;
};
export type SelectSize = 'small' | 'middle' | 'large';
export type SelectStatus = 'error' | 'warning';
