export type FormModel = Record<string, unknown>;
export type FormErrors = Record<string, string[]>;
export type LabelPosition = 'left' | 'right' | 'top';
export type ValidateTrigger = 'blur' | 'change' | 'input' | 'submit';
export type RuleTrigger = ValidateTrigger | ValidateTrigger[];
export type RuleType = 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'email' | 'url';

export interface RuleValidatorContext {
	rule: FieldRule;
	model: FormModel;
	label: string;
	field?: string;
}

export type RuleValidatorResult = boolean | string | Error | void | null;
export type FieldValidator = (
	value: unknown,
	context: RuleValidatorContext
) => RuleValidatorResult | Promise<RuleValidatorResult>;

export interface FieldRule {
	required?: boolean;
	message?: string;
	trigger?: RuleTrigger;
	type?: RuleType;
	/** 字符串/数组长度，或 number 类型规则的数值下限 */
	min?: number;
	/** 字符串/数组长度，或 number 类型规则的数值上限 */
	max?: number;
	/** 字符串/数组长度 */
	len?: number;
	pattern?: RegExp;
	enum?: readonly unknown[];
	/** 为 true 时纯空白字符串也视为未填写（required 默认按此规则处理） */
	whitespace?: boolean;
	validator?: FieldValidator;
}

export type FieldRules = FieldRule | FieldRule[];
export type FormRules = Record<string, FieldRules>;

export interface FormFieldRegistration {
	readonly name: string;
	readonly element?: HTMLElement;
	validate: () => Promise<boolean>;
	setErrors: (errors: string[]) => void;
	getErrors: () => string[];
	clearValidate: () => void;
	reset: (value: unknown) => void;
	scrollTo: () => void;
}

export interface FormContextValue {
	readonly model: FormModel;
	readonly rules: FormRules;
	readonly labelWidth: string | number;
	readonly labelPosition: LabelPosition;
	readonly requiredMark: boolean;
	readonly disabled: boolean;
	readonly showMessage: boolean;
	readonly showAllErrors: boolean;
	readonly validateTrigger: ValidateTrigger[];
	getFieldValue: (name: string) => unknown;
	setFieldValue: (name: string, value: unknown) => void;
	hasInModel: (name: string) => boolean;
	getFormRules: (name: string) => FieldRule[];
	registerField: (field: FormFieldRegistration) => void;
	unregisterField: (field: FormFieldRegistration) => void;
	notifyChange: (name: string) => void;
}

export interface FormInstance {
	validate: () => Promise<boolean>;
	validateField: (names: string | string[]) => Promise<boolean>;
	resetFields: (names?: string | string[]) => void;
	clearValidate: (names?: string | string[]) => void;
	scrollToField: (name: string) => void;
	submit: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SYMBOL_CONTEXT = Symbol('ui-form-context');

export function getFormContextKey() {
	return SYMBOL_CONTEXT;
}

export function toRuleArray(rules?: FieldRules): FieldRule[] {
	if (!rules) return [];
	return Array.isArray(rules) ? rules : [rules];
}

export function normalizeTriggers(
	trigger: RuleTrigger | undefined,
	fallback: readonly ValidateTrigger[]
): ValidateTrigger[] {
	if (trigger === undefined) return [...fallback];
	const list = Array.isArray(trigger) ? trigger : [trigger];
	return list.includes('submit') && list.length === 1 ? list : list.filter((t) => t !== 'submit');
}

function isBlankString(value: string, disallowWhitespace = true) {
	return disallowWhitespace ? value.trim() === '' : value === '';
}

export function isRequiredEmpty(value: unknown, disallowWhitespace = true): boolean {
	if (value === undefined || value === null) return true;
	if (typeof value === 'string') return isBlankString(value, disallowWhitespace);
	if (Array.isArray(value)) return value.length === 0;
	return false;
}

function isSkippableEmpty(value: unknown): boolean {
	return value === undefined || value === null || value === '';
}

function labelOf(context: RuleValidatorContext, fallback = '该字段') {
	return context.label.trim() || context.field || fallback;
}

function checkType(value: unknown, type: RuleType): boolean {
	switch (type) {
		case 'string':
			return typeof value === 'string';
		case 'boolean':
			return typeof value === 'boolean';
		case 'array':
			return Array.isArray(value);
		case 'number':
			return (
				(typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) &&
				Number.isFinite(Number(value))
			);
		case 'integer':
			return (
				(typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) &&
				Number.isInteger(Number(value))
			);
		case 'email':
			return typeof value === 'string' && EMAIL_PATTERN.test(value);
		case 'url': {
			if (typeof value !== 'string' || !value.trim()) return false;
			try {
				const url = new URL(value);
				return url.protocol === 'http:' || url.protocol === 'https:';
			} catch {
				return false;
			}
		}
	}
}

function sizeOf(value: unknown): number | undefined {
	if (typeof value === 'string' || Array.isArray(value)) return value.length;
	if (typeof value === 'number' && Number.isFinite(value)) return value;
	return undefined;
}

function measureRuleValue(value: unknown, rule: FieldRule): number | undefined {
	if (rule.type === 'number' || rule.type === 'integer') {
		const num = Number(value);
		return Number.isFinite(num) ? num : undefined;
	}
	return sizeOf(value);
}

export async function validateRule(
	value: unknown,
	rule: FieldRule,
	baseContext: Omit<RuleValidatorContext, 'rule'>
): Promise<string | null> {
	const context: RuleValidatorContext = { ...baseContext, rule };
	const label = labelOf(context);
	const disallowWhitespace = rule.whitespace ?? true;

	if (rule.required && isRequiredEmpty(value, disallowWhitespace)) {
		return rule.message || `${label}不能为空`;
	}

	if (
		isSkippableEmpty(value) ||
		(Array.isArray(value) && value.length === 0 && rule.min === undefined)
	) {
		return runCustomValidator(value, rule, context, label);
	}

	const targetLabel = label;

	if (rule.type && !checkType(value, rule.type)) {
		const typeMessages: Record<RuleType, string> = {
			string: '格式不正确',
			number: '须为数字',
			integer: '须为整数',
			boolean: '须为布尔值',
			array: '须为数组',
			email: '邮箱格式不正确',
			url: '链接格式不正确'
		};
		return rule.message || `${targetLabel}${typeMessages[rule.type]}`;
	}

	const measured = measureRuleValue(value, rule);
	if (rule.min !== undefined && measured !== undefined && measured < rule.min) {
		return (
			rule.message ||
			(rule.type === 'number' || rule.type === 'integer'
				? `${targetLabel}不能小于 ${rule.min}`
				: `${targetLabel}长度不能少于 ${rule.min} 个字符`)
		);
	}
	if (rule.max !== undefined && measured !== undefined && measured > rule.max) {
		return (
			rule.message ||
			(rule.type === 'number' || rule.type === 'integer'
				? `${targetLabel}不能大于 ${rule.max}`
				: `${targetLabel}长度不能超过 ${rule.max} 个字符`)
		);
	}
	if (rule.len !== undefined && measured !== undefined && measured !== rule.len) {
		return rule.message || `${targetLabel}长度须为 ${rule.len} 个字符`;
	}
	if (rule.pattern) {
		rule.pattern.lastIndex = 0;
		if (!rule.pattern.test(String(value))) return rule.message || `${targetLabel}格式不正确`;
	}
	if (rule.enum && !rule.enum.some((item) => Object.is(item, value))) {
		return rule.message || `${targetLabel}取值不在允许范围内`;
	}

	return runCustomValidator(value, rule, context, label);
}

async function runCustomValidator(
	value: unknown,
	rule: FieldRule,
	context: RuleValidatorContext,
	label: string
): Promise<string | null> {
	if (!rule.validator) return null;
	try {
		const result = await rule.validator(value, context);
		if (result === false) return rule.message || `${label}校验未通过`;
		if (typeof result === 'string') return result;
		if (result instanceof Error) return result.message;
		return null;
	} catch (error) {
		if (error instanceof Error && error.message) return error.message;
		return rule.message || `${label}校验失败`;
	}
}

/** 顺序执行规则并返回全部错误信息（已跳过未填写且非必填的非必填项规则） */
export async function validateRules(
	value: unknown,
	rules: readonly FieldRule[],
	context: Omit<RuleValidatorContext, 'rule'>
): Promise<string[]> {
	const errors: string[] = [];
	for (const rule of rules) {
		const error = await validateRule(value, rule, context);
		if (error) errors.push(error);
	}
	return errors;
}

export function getPathValue(target: FormModel, path: string): unknown {
	if (!path) return undefined;
	if (Object.prototype.hasOwnProperty.call(target, path)) return target[path];
	const segments = path.split('.');
	let current: unknown = target;
	for (const segment of segments) {
		if (current === null || typeof current !== 'object') return undefined;
		current = (current as Record<string, unknown>)[segment];
	}
	return current;
}

export function setPathValue(target: FormModel, path: string, value: unknown): void {
	if (!path) return;
	const segments = path.split('.');
	if (segments.length === 1 || Object.prototype.hasOwnProperty.call(target, path)) {
		target[path] = value;
		return;
	}

	let current: Record<string, unknown> = target;
	for (let index = 0; index < segments.length - 1; index++) {
		const segment = segments[index];
		if (!isTraversable(current[segment])) current[segment] = {};
		current = current[segment] as Record<string, unknown>;
	}
	current[segments[segments.length - 1]] = value;
}

function isTraversable(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function hasPathValue(target: FormModel, path: string): boolean {
	if (!path) return false;
	if (Object.prototype.hasOwnProperty.call(target, path)) return true;
	const segments = path.split('.');
	let current: unknown = target;
	for (const segment of segments) {
		if (!isTraversable(current) || !Object.prototype.hasOwnProperty.call(current, segment))
			return false;
		current = current[segment];
	}
	return true;
}

export function cloneFormModel<T extends FormModel>(model: T): T {
	return structuredClone(model);
}

export function formatLabelWidth(width: string | number): string {
	return typeof width === 'number' ? `${width}px` : width;
}
