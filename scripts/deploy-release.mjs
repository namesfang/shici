#!/usr/bin/env node
/**
 * 构建并同步生产部署产物到同级 shici-release 仓库（服务器直接 git pull 部署）
 *
 * 用法：
 *   pnpm deploy:push                   # 构建 + 同步 + 提交 + 推送
 *   node scripts/deploy-release.mjs --skip-build     # 复用已有 build/
 *   node scripts/deploy-release.mjs --no-push        # 只同步并提交到本地仓库
 *   node scripts/deploy-release.mjs --no-commit      # 只同步文件，不执行 git 操作
 *   node scripts/deploy-release.mjs --dir ../other   # 指定产物仓库路径
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const args = new Set(argv);

if (args.has('--help') || args.has('-h')) {
	console.log(`
用法：pnpm deploy:push [选项]

选项：
  --skip-build     跳过 pnpm build，复用根目录现有 build/
  --no-commit      仅同步文件，不执行 git add / commit / push
  --no-push        同步并提交到本地产物仓库，不推送远端
  --dir <路径>     产物仓库路径（默认 ../shici-release）
`);
	process.exit(0);
}

let releaseDir = path.resolve(rootDir, '..', 'shici-release');
const dirIndex = argv.indexOf('--dir');
if (dirIndex !== -1) {
	if (!argv[dirIndex + 1]) throw new Error('--dir 需要一个路径参数');
	releaseDir = path.resolve(rootDir, argv[dirIndex + 1]);
}

const skipBuild = args.has('--skip-build');
const noCommit = args.has('--no-commit');
const noPush = noCommit || args.has('--no-push');

// 由脚本全权维护的顶层文件/目录；其余已跟踪的陈旧文件也会被清理
const MANAGED = [
	'build',
	'var',
	'logs',
	'package.json',
	'pnpm-lock.yaml',
	'pnpm-workspace.yaml',
	'.npmrc',
	'.env.example',
	'.gitignore'
];
// 不删除/覆盖：Git 元数据、服务器本地文件，以及直接维护在产物仓库中的 PM2 配置、部署文档与带前缀的页头片段（如 baidu_analytics.html）
const PROTECTED_TOP =
	/^(\.git|\.env(\..*)?|node_modules|ecosystem\.config\.cjs|DEPLOY\.md|[a-z0-9]+_[^/]*\.html)$/;

function log(message) {
	console.log(`\n[deploy] ${message}`);
}

function run(command, cwd) {
	log(command);
	const result = spawnSync(command, { cwd, stdio: 'inherit', shell: true, env: process.env });
	if (result.error) throw result.error;
	if (result.status !== 0) {
		throw new Error(`命令执行失败（退出码 ${result.status}）：${command}`);
	}
}

function git(argsList, cwd) {
	const result = spawnSync('git', argsList, { cwd, encoding: 'utf8' });
	if (result.error) throw result.error;
	if (result.status !== 0) {
		throw new Error(`git ${argsList.join(' ')} 失败：${result.stderr?.trim() || ''}`);
	}
	return result.stdout.trim();
}

function timestamp(date = new Date()) {
	const pad = (n) => String(n).padStart(2, '0');
	return (
		`${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
		`-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
	);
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
/* 2. 准备产物仓库                                                     */
/* ------------------------------------------------------------------ */

if (!fs.existsSync(path.join(releaseDir, '.git'))) {
	throw new Error(`目标目录不是 Git 仓库：${releaseDir}\n请先初始化并关联远端仓库后再执行部署`);
}

log(`同步产物到 ${releaseDir}`);

const tracked = git(['ls-files'], releaseDir)
	.split(/\r?\n/)
	.filter(Boolean)
	.map((file) => file.split('/')[0]);
const toClean = new Set([...MANAGED, ...tracked]);

function cleanDirKeepLocal(dir, keep) {
	if (!fs.existsSync(dir)) return;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (keep(entry.name)) continue;
		fs.rmSync(path.join(dir, entry.name), { recursive: true, force: true });
	}
}

for (const name of toClean) {
	if (PROTECTED_TOP.test(name)) continue;
	const target = path.join(releaseDir, name);
	if (name === 'var') {
		cleanDirKeepLocal(
			target,
			(f) => f === '.gitkeep' || /\.(db|sqlite3?)(-wal|-shm|-journal)?$/i.test(f)
		);
	} else if (name === 'logs') {
		cleanDirKeepLocal(target, (f) => f === '.gitkeep' || f.endsWith('.log'));
	} else {
		fs.rmSync(target, { recursive: true, force: true });
	}
}

/* ------------------------------------------------------------------ */
/* 3. 写入构建产物与必要文件                                            */
/* ------------------------------------------------------------------ */

fs.cpSync(buildDir, path.join(releaseDir, 'build'), { recursive: true });

fs.mkdirSync(path.join(releaseDir, 'var'), { recursive: true });
fs.mkdirSync(path.join(releaseDir, 'logs'), { recursive: true });
fs.writeFileSync(path.join(releaseDir, 'var', '.gitkeep'), '');
fs.writeFileSync(path.join(releaseDir, 'logs', '.gitkeep'), '');

const rootNpmrc = path.join(rootDir, '.npmrc');
fs.writeFileSync(
	path.join(releaseDir, '.npmrc'),
	fs.existsSync(rootNpmrc)
		? fs.readFileSync(rootNpmrc, 'utf8')
		: 'registry=https://registry.npmmirror.com\n'
);

// 环境变量模板：路径与端口对齐生产 PM2 配置；.env 本身不入库
const envExample = fs
	.readFileSync(path.join(rootDir, '.env.example'), 'utf8')
	.replace(/\r\n/g, '\n')
	.replace(/^DATABASE_URL=.*$/m, 'DATABASE_URL="./var/dev.db"')
	.replace(/^PORT=.*$/m, 'PORT=8081');
fs.writeFileSync(path.join(releaseDir, '.env.example'), envExample);

// 产物仓库忽略服务器本地配置、数据库、日志与依赖，保证 git pull 不覆盖线上数据
fs.writeFileSync(
	path.join(releaseDir, '.gitignore'),
	[
		'node_modules',
		'.env',
		'.env.*',
		'!.env.example',
		'var/*',
		'!var/.gitkeep',
		'logs/*',
		'!logs/.gitkeep',
		'.DS_Store',
		'Thumbs.db',
		''
	].join('\n')
);

// 生产版 package.json：仅运行时字段与依赖
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const releasePkg = {
	name: pkg.name,
	version: pkg.version,
	private: true,
	type: pkg.type ?? 'module',
	dependencies: pkg.dependencies
};
fs.writeFileSync(path.join(releaseDir, 'package.json'), JSON.stringify(releasePkg, null, 2) + '\n');

// pnpm 12 构建脚本白名单（esbuild 由 @prisma/orm-toolchain 间接依赖，需允许 postinstall）
const workspaceYaml = fs
	.readFileSync(path.join(rootDir, 'pnpm-workspace.yaml'), 'utf8')
	.replace(/\r\n/g, '\n');
fs.writeFileSync(
	path.join(releaseDir, 'pnpm-workspace.yaml'),
	workspaceYaml.split(/^skills:/m)[0].trimEnd() + '\n'
);

log('生成生产依赖锁文件 pnpm-lock.yaml ...');
run('pnpm install --lockfile-only --ignore-scripts', releaseDir);

/* ------------------------------------------------------------------ */
/* 4. 提交并推送产物仓库                                               */
/* ------------------------------------------------------------------ */

if (noCommit) {
	log('已同步文件（--no-commit，跳过 git 提交与推送）');
} else {
	git(['add', '-A'], releaseDir);
	const staged = spawnSync('git', ['diff', '--cached', '--quiet'], { cwd: releaseDir });
	if (staged.error) throw staged.error;

	if (staged.status === 0) {
		log('产物无变化，无需提交');
	} else {
		const message = `deploy: ${pkg.version} ${timestamp()}`;
		log(`git commit -m "${message}"`);
		run(`git commit -m "${message}"`, releaseDir);
	}

	if (!noPush) {
		const remotes = git(['remote'], releaseDir).split(/\r?\n/);
		if (!remotes.includes('origin')) {
			throw new Error('产物仓库未配置 origin 远端，已提交到本地，请手动添加远端后执行 git push');
		}
		run('git push', releaseDir);
	}
}

const footer = noPush
	? '产物已同步到本地仓库，尚未推送；确认后执行：git -C ' + releaseDir + ' push'
	: [
			'服务器更新部署：',
			'  cd /www/shici',
			'  git pull --ff-only',
			'  pnpm install --frozen-lockfile   # 依赖或锁文件有变化时执行',
			'  pm2 restart shici'
		].join('\n');
console.log(`\n产物已同步：${releaseDir}\n${footer}\n详见包内 DEPLOY.md。\n`);
