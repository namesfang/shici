#!/usr/bin/env node
/**
 * 构建并打包线上部署包（SvelteKit adapter-node + Prisma 8 / SQLite）
 *
 * 用法：
 *   pnpm deploy:pack            # 重新构建并打包
 *   node scripts/build-deploy.mjs --skip-build   # 复用已有 build/ 目录，仅重新打包
 *
 * 产物：release/shici-<version>-<YYYYMMDD-HHmmss>.zip
 * 服务器端解压后执行 `pnpm install`，再 `pm2 start ecosystem.config.cjs` 即可。
 */
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const deployTemplateDir = path.join(rootDir, 'deploy');
const releaseDir = path.join(rootDir, 'release');
const stageDir = path.join(releaseDir, '.stage');
const appName = 'shici';
const stageAppDir = path.join(stageDir, appName);

const args = new Set(process.argv.slice(2));
const skipBuild = args.has('--skip-build');

function log(message) {
	console.log(`\n[deploy] ${message}`);
}

function run(commandLine, cwd) {
	log(commandLine);
	const result = spawnSync(commandLine, {
		cwd,
		stdio: 'inherit',
		shell: true,
		env: process.env
	});
	if (result.error) throw result.error;
	if (result.status !== 0) {
		throw new Error(`命令执行失败（退出码 ${result.status}）：${commandLine}`);
	}
}

/* ------------------------------------------------------------------ */
/* 1. 构建                                                             */
/* ------------------------------------------------------------------ */

if (!skipBuild) {
	log('执行生产构建 pnpm build ...');
	run('pnpm build', rootDir);
} else {
	log('跳过构建（--skip-build），复用现有 build/ 目录');
}

const buildDir = path.join(rootDir, 'build');
if (!fs.existsSync(path.join(buildDir, 'index.js'))) {
	throw new Error('未找到 build/index.js，请先执行 pnpm build');
}

/* ------------------------------------------------------------------ */
/* 2. 组装部署目录                                                     */
/* ------------------------------------------------------------------ */

log('组装部署目录 ...');
fs.rmSync(stageDir, { recursive: true, force: true });
fs.mkdirSync(stageAppDir, { recursive: true });

fs.cpSync(buildDir, path.join(stageAppDir, 'build'), { recursive: true });
fs.mkdirSync(path.join(stageAppDir, 'data'), { recursive: true });
fs.mkdirSync(path.join(stageAppDir, 'logs'), { recursive: true });

// 部署模板文件
for (const file of ['ecosystem.config.cjs', '.env.example', 'DEPLOY.md']) {
	const src = path.join(deployTemplateDir, file);
	if (!fs.existsSync(src)) throw new Error(`缺少部署模板文件：${src}`);
	fs.copyFileSync(src, path.join(stageAppDir, file));
}

// .npmrc（镜像源等）
const rootNpmrc = path.join(rootDir, '.npmrc');
if (fs.existsSync(rootNpmrc)) {
	fs.copyFileSync(rootNpmrc, path.join(stageAppDir, '.npmrc'));
} else {
	fs.writeFileSync(path.join(stageAppDir, '.npmrc'), 'registry=https://registry.npmmirror.com\n');
}

// 生产版 package.json：仅保留运行时字段与 dependencies
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const deployPkg = {
	name: pkg.name,
	version: pkg.version,
	private: true,
	type: pkg.type ?? 'module',
	dependencies: pkg.dependencies
};
fs.writeFileSync(path.join(stageAppDir, 'package.json'), JSON.stringify(deployPkg, null, 2) + '\n');

// pnpm 12 的构建脚本白名单（esbuild 由 @prisma/orm-toolchain 间接依赖，需要允许 postinstall）
fs.writeFileSync(
	path.join(stageAppDir, 'pnpm-workspace.yaml'),
	[
		'allowBuilds:',
		'  esbuild: true',
		'permissions:',
		"  '@prisma/orm-sqlite':",
		'    skills: true',
		'  prisma:',
		'    skills: true',
		''
	].join('\n')
);

// 生成可直接使用的 .env（随机 SESSION_SECRET），.env.example 保留为模板
const envTemplate = fs.readFileSync(path.join(stageAppDir, '.env.example'), 'utf8');
const envContent = envTemplate.replace(
	/^SESSION_SECRET=.*$/m,
	`SESSION_SECRET=${randomBytes(32).toString('hex')}`
);
fs.writeFileSync(path.join(stageAppDir, '.env'), envContent);

log('生成生产依赖锁文件 pnpm-lock.yaml ...');
run('pnpm install --lockfile-only --ignore-scripts', stageAppDir);

/* ------------------------------------------------------------------ */
/* 3. 打包 zip（纯 Node 实现，无额外依赖）                              */
/* ------------------------------------------------------------------ */

const CRC_TABLE = (() => {
	const table = new Uint32Array(256);
	for (let n = 0; n < 256; n++) {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		table[n] = c >>> 0;
	}
	return table;
})();

function crc32(buffer) {
	let crc = 0xffffffff;
	for (let i = 0; i < buffer.length; i++) {
		crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
	}
	return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date) {
	const year = Math.max(date.getFullYear(), 1980);
	const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
	const day = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
	return { time, day };
}

function collectZipEntries(dir, prefix, list) {
	const entries = fs
		.readdirSync(dir, { withFileTypes: true })
		.sort((a, b) => a.name.localeCompare(b.name));
	for (const entry of entries) {
		const abs = path.join(dir, entry.name);
		const rel = `${prefix}/${entry.name}`;
		if (entry.isDirectory()) {
			list.push({ name: `${rel}/`, dir: true });
			collectZipEntries(abs, rel, list);
		} else if (entry.isFile()) {
			list.push({ name: rel, abs, dir: false });
		}
	}
}

function createZip(sourceDir, topName, outFile) {
	const entries = [{ name: `${topName}/`, dir: true }];
	collectZipEntries(sourceDir, topName, entries);

	const now = new Date();
	const { time, day } = dosDateTime(now);
	const parts = [];
	const central = [];
	let offset = 0;

	for (const entry of entries) {
		const nameBuf = Buffer.from(entry.name, 'utf8');
		let method = 0;
		let data = Buffer.alloc(0);
		let crc = 0;

		if (!entry.dir) {
			const raw = fs.readFileSync(entry.abs);
			crc = crc32(raw);
			const deflated = zlib.deflateRawSync(raw, { level: 9 });
			if (deflated.length < raw.length) {
				method = 8;
				data = deflated;
			} else {
				data = raw;
			}
		}

		const localHeader = Buffer.alloc(30);
		localHeader.writeUInt32LE(0x04034b50, 0);
		localHeader.writeUInt16LE(20, 4);
		localHeader.writeUInt16LE(0x0800, 6); // UTF-8 文件名
		localHeader.writeUInt16LE(method, 8);
		localHeader.writeUInt16LE(time, 10);
		localHeader.writeUInt16LE(day, 12);
		localHeader.writeUInt32LE(crc, 14);
		localHeader.writeUInt32LE(data.length, 18);
		localHeader.writeUInt32LE(entry.dir ? 0 : fs.statSync(entry.abs).size, 22);
		localHeader.writeUInt16LE(nameBuf.length, 26);
		localHeader.writeUInt16LE(0, 28);

		parts.push(localHeader, nameBuf, data);

		// Unix 权限：普通文件 0644（.env 0600），目录 0755
		let externalAttrs;
		if (entry.dir) {
			externalAttrs = ((0o040755 << 16) | 0x10) >>> 0;
		} else if (path.basename(entry.name) === '.env') {
			externalAttrs = (0o100600 << 16) >>> 0;
		} else {
			externalAttrs = (0o100644 << 16) >>> 0;
		}

		const centralHeader = Buffer.alloc(46);
		centralHeader.writeUInt32LE(0x02014b50, 0);
		centralHeader.writeUInt16LE((3 << 8) | 20, 4);
		centralHeader.writeUInt16LE(20, 6);
		centralHeader.writeUInt16LE(0x0800, 8);
		centralHeader.writeUInt16LE(method, 10);
		centralHeader.writeUInt16LE(time, 12);
		centralHeader.writeUInt16LE(day, 14);
		centralHeader.writeUInt32LE(crc, 16);
		centralHeader.writeUInt32LE(data.length, 20);
		centralHeader.writeUInt32LE(entry.dir ? 0 : fs.statSync(entry.abs).size, 24);
		centralHeader.writeUInt16LE(nameBuf.length, 28);
		centralHeader.writeUInt16LE(0, 30);
		centralHeader.writeUInt16LE(0, 32);
		centralHeader.writeUInt16LE(0, 34);
		centralHeader.writeUInt16LE(0, 36);
		centralHeader.writeUInt32LE(externalAttrs, 38);
		centralHeader.writeUInt32LE(offset, 42);
		central.push(centralHeader, nameBuf);

		offset += localHeader.length + nameBuf.length + data.length;
	}

	const centralBuf = Buffer.concat(central);
	const eocd = Buffer.alloc(22);
	eocd.writeUInt32LE(0x06054b50, 0);
	eocd.writeUInt16LE(0, 4);
	eocd.writeUInt16LE(0, 6);
	eocd.writeUInt16LE(entries.length, 8);
	eocd.writeUInt16LE(entries.length, 10);
	eocd.writeUInt32LE(centralBuf.length, 12);
	eocd.writeUInt32LE(offset, 16);
	eocd.writeUInt16LE(0, 20);

	fs.writeFileSync(outFile, Buffer.concat([...parts, centralBuf, eocd]));
}

function timestamp(date = new Date()) {
	const pad = (n, width = 2) => String(n).padStart(width, '0');
	return (
		`${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
		`-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
	);
}

log('打包 zip ...');
fs.mkdirSync(releaseDir, { recursive: true });
const zipFile = path.join(releaseDir, `${appName}-${pkg.version}-${timestamp()}.zip`);
createZip(stageAppDir, appName, zipFile);
fs.rmSync(stageDir, { recursive: true, force: true });

const sizeMb = (fs.statSync(zipFile).size / 1024 / 1024).toFixed(2);
log(`完成：${zipFile}（${sizeMb} MB）`);
console.log(`
服务器部署步骤：
  1. unzip ${path.basename(zipFile)} -d /www && cd /www/${appName}
  2. 上传数据库文件到 data/shici.db（或在 .env 中修改 DATABASE_URL）
  3. pnpm install
  4. pm2 start ecosystem.config.cjs
详见包内 DEPLOY.md。
`);
