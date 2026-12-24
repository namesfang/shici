import { describe, expect, it } from 'vitest';
import {
	DEFAULT_UPLOAD_ACCEPT,
	getAcceptAttribute,
	getFileExtension,
	isExtensionAccepted,
	resolveAccept
} from './upload.js';

describe('resolveAccept', () => {
	it('组件默认类型规则仅图片', () => {
		const result = resolveAccept([...DEFAULT_UPLOAD_ACCEPT]);
		expect(result).toContain('jpg');
		expect(result).not.toContain('pdf');
		expect(result).not.toContain('zip');
	});

	it('默认展开全部内置分组', () => {
		const result = resolveAccept();
		expect(result).toContain('jpg');
		expect(result).toContain('docx');
		expect(result).toContain('zip');
	});

	it('支持 image / office / tallball 分组组合（含 tarball 别名）', () => {
		const result = resolveAccept(['image', 'office', 'tallball']);
		expect(result).toContain('png');
		expect(result).toContain('pdf');
		expect(result).toContain('7z');
		expect(resolveAccept(['tarball'])).toContain('rar');
	});

	it('支持 image!svg,png 语法排除指定格式', () => {
		const result = resolveAccept(['image!svg,png']);
		expect(result).toContain('jpg');
		expect(result).toContain('webp');
		expect(result).not.toContain('svg');
		expect(result).not.toContain('png');
		expect(result).not.toContain('pdf');
	});

	it('支持直接写扩展名与全局 ! 排除', () => {
		expect(resolveAccept(['pdf', '.docx'])).toEqual(['pdf', 'docx']);
		const globalExcluded = resolveAccept(['image', '!gif,svg']);
		expect(globalExcluded).not.toContain('gif');
		expect(globalExcluded).not.toContain('svg');
	});
});

describe('accept helpers', () => {
	it('生成原生 accept 属性并忽略被排除项', () => {
		const attr = getAcceptAttribute(['image!svg,png']);
		const tokens = attr.split(',');
		expect(tokens).toContain('.jpg');
		expect(tokens).not.toContain('.svg');
		expect(tokens).not.toContain('.png');
	});

	it('按文件名大小写不敏感地校验格式', () => {
		expect(isExtensionAccepted('photo.JPG', ['image!svg'])).toBe(true);
		expect(isExtensionAccepted('icon.svg', ['image!svg'])).toBe(false);
		expect(isExtensionAccepted('virus.exe', undefined)).toBe(false);
		expect(isExtensionAccepted('no-extension', undefined)).toBe(false);
		expect(getFileExtension('a.tar.gz')).toBe('gz');
	});
});
