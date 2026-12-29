import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import sqlite from '@prisma/orm-sqlite/runtime';
import { contractFromJson } from '@prisma/orm-sqlite/static';
import type { Contract } from '../prisma/contract.d.js';
import contractJson from '../prisma/contract.json' with { type: 'json' };
import { createRepositories, likePattern, transaction, type Repositories } from './index.js';

/** 按项目迁移文件在临时目录构建隔离数据库，避免触碰 dev.db */
function createTestDatabase(): { path: string; close: () => void } {
	const dir = mkdtempSync(join(tmpdir(), 'shici-repo-'));
	const path = join(dir, 'test.db');
	const raw = new DatabaseSync(path);
	const migrationsDir = join(process.cwd(), 'migrations/app');
	const dirs = readdirSync(migrationsDir)
		.filter((name) => /^\d{8}T/.test(name))
		.sort();
	for (const name of dirs) {
		const ops = JSON.parse(readFileSync(join(migrationsDir, name, 'ops.json'), 'utf8')) as {
			execute?: { sql: string }[];
		}[];
		for (const op of ops) {
			for (const stmt of op.execute ?? []) raw.exec(stmt.sql);
		}
	}
	raw.exec(`CREATE TABLE IF NOT EXISTS "prisma_signatures" (
		"space" TEXT NOT NULL PRIMARY KEY,
		"core_hash" TEXT NOT NULL,
		"profile_hash" TEXT NOT NULL,
		"invariants" TEXT NOT NULL DEFAULT '[]',
		"signed_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
	)`);
	raw.exec(
		`INSERT INTO prisma_signatures (space, core_hash, profile_hash, invariants)
		 VALUES ('app', '${contractJson.storage.storageHash}', '${contractJson.profileHash}', '[]')`
	);
	raw.close();
	return { path, close: () => rmSync(dir, { recursive: true, force: true }) };
}

describe('repository 层', () => {
	let temp: { path: string; close: () => void };
	let client: ReturnType<typeof sqlite<Contract>>;
	let repos: Repositories;

	beforeAll(() => {
		temp = createTestDatabase();
		client = sqlite({
			contract: contractFromJson<Contract>(contractJson),
			path: temp.path
		});
		repos = createRepositories(client.orm);
	});

	afterAll(() => {
		try {
			temp.close();
		} catch {
			// Windows 下 SQLite 连接可能仍持有文件句柄，忽略临时目录清理失败
		}
	});

	it('导出全部 18 个模型仓储并保留类型化 query 入口', () => {
		expect(Object.keys(repos).sort()).toEqual([
			'author',
			'configuration',
			'content',
			'correction',
			'dict',
			'donation',
			'dynasty',
			'form',
			'menu',
			'passwordResetToken',
			'post',
			'postTag',
			'quote',
			'tag',
			'user',
			'userCollection',
			'userCredential',
			'userGroup'
		]);
		expect(repos.dynasty.query()).toBe(client.orm.Dynasty);
		expect(likePattern('李白')).toBe('%李白%');
	});

	it('donation 仓储按 id 倒序返回（最新登记在前）', async () => {
		const oldest = await repos.donation.create({
			name: '甲',
			amountCents: 1000,
			donatedAt: new Date('2026-03-01T12:00:00')
		});
		const middle = await repos.donation.create({
			name: '乙',
			amountCents: 2000,
			donatedAt: new Date('2026-01-01T12:00:00')
		});
		const newest = await repos.donation.create({
			name: '丙',
			amountCents: 500,
			donatedAt: new Date('2026-02-01T12:00:00')
		});

		const rows = await repos.donation.listLatest();
		expect(rows.map((row) => row.id)).toEqual([newest.id, middle.id, oldest.id]);
		expect(rows[0]).toMatchObject({ name: '丙', amountCents: 500 });
	});

	it('menu 仓储按排序号返回并统计下级', async () => {
		const group = await repos.menu.create({
			label: '内容管理',
			hint: '超管可见',
			orderNumber: 2
		});
		const first = await repos.menu.create({
			parentId: group.id,
			label: '诗词管理',
			href: '/adm/post',
			icon: 'BookOpen',
			orderNumber: 1
		});
		const second = await repos.menu.create({
			parentId: group.id,
			label: '诗人管理',
			href: '/adm/author',
			icon: 'UserRound',
			orderNumber: 2
		});
		expect(await repos.menu.countByParentId(group.id)).toBe(2);
		const rows = await repos.menu.listOrdered();
		expect(rows.map((row) => row.id)).toEqual([first.id, group.id, second.id]);
		expect(rows.find((row) => row.id === first.id)?.parentId).toBe(group.id);
		await repos.menu.deleteById(first.id);
		await repos.menu.deleteById(second.id);
		await repos.menu.deleteById(group.id);
		expect(await repos.menu.count()).toBe(0);
	});

	it('基础 CRUD 与计数通过契约默认值工作', async () => {
		const created = await repos.dynasty.create({ name: '唐' });
		expect(created.id).toBeGreaterThan(0);
		expect(await repos.dynasty.findById(created.id)).toMatchObject({ name: '唐' });
		expect(await repos.dynasty.existsById(created.id)).toBe(true);
		expect(await repos.dynasty.count()).toBe(1);
		expect(await repos.dynasty.countWhere((d) => d.name.eq('唐'))).toBe(1);

		await repos.dynasty.updateById(created.id, { name: '盛唐' });
		expect((await repos.dynasty.findById(created.id))?.name).toBe('盛唐');

		await repos.dynasty.deleteById(created.id);
		expect(await repos.dynasty.count()).toBe(0);
	});

	it('事务内复用仓储 API 保持原子性', async () => {
		await expect(
			transaction(async (tx) => {
				const group = await tx.userGroup.create({ name: '管理员', code: 'admin' });
				const user = await tx.user.create({ name: 'admin', groupId: group.id });
				await tx.userCredential.create({ userId: user.id, hash: 'hashed-password' });
			}, client)
		).resolves.toBeUndefined();

		const user = await repos.user.findLoginByName('admin');
		expect(user?.name).toBe('admin');
		const credential = await repos.userCredential.findSelectedHashByUserId(user!.id);
		expect(credential?.hash).toBe('hashed-password');

		// upsertHash 先更新已有凭据，再为另一用户新建凭据
		await repos.userCredential.upsertHash(user!.id, 'new-hash');
		expect((await repos.userCredential.findSelectedHashByUserId(user!.id))?.hash).toBe('new-hash');
		const other = await repos.user.create({ name: 'guest' });
		await repos.userCredential.upsertHash(other.id, 'guest-hash');
		expect((await repos.userCredential.findByUserId(other.id))?.hash).toBe('guest-hash');
	});

	it('收藏列表按类型分类分页查询', async () => {
		const user = await repos.user.create({ name: 'collector' });
		const postItem = await repos.userCollection.create({
			userId: user.id,
			linkId: 101,
			type: 2
		});
		const authorItem = await repos.userCollection.create({
			userId: user.id,
			linkId: 202,
			type: 1
		});

		const posts = await repos.userCollection.listPageByUserId(user.id, {
			page: 1,
			size: 20,
			type: 2
		});
		expect(posts.total).toBe(1);
		expect(posts.items.map((item) => item.id)).toEqual([postItem.id]);

		const authors = await repos.userCollection.listPageByUserId(user.id, {
			page: 1,
			size: 20,
			type: 1
		});
		expect(authors.total).toBe(1);
		expect(authors.items.map((item) => item.id)).toEqual([authorItem.id]);

		const all = await repos.userCollection.listPageByUserId(user.id, { page: 1, size: 20 });
		expect(all.total).toBe(2);
	});

	it('通用查询与级联删除方法行为正确', async () => {
		const dynasty = await repos.dynasty.create({ name: '宋' });
		const author = await repos.author.create({
			dynastyId: dynasty.id,
			fullname: '苏轼',
			profiles: '北宋文学家'
		});
		const form = await repos.form.create({ name: '词' });
		const post = await repos.post.create({
			dynastyId: dynasty.id,
			authorId: author.id,
			formId: form.id,
			title: '水调歌头'
		});
		const content = await repos.content.create({ postId: post.id, content: '明月几时有' });
		const quote = await repos.quote.create({
			postId: post.id,
			startId: content.id,
			endId: content.id,
			weight: 10
		});
		await repos.userCollection.create({ userId: 1, linkId: post.id, type: 2 });
		const correction = await repos.correction.create({
			postId: post.id,
			userId: 1,
			type: 2,
			content: '勘误'
		});

		expect((await repos.quote.listActive(8))[0]?.postId).toBe(post.id);
		expect(await repos.quote.isReferencedByContent(content.id)).toBe(true);
		expect(await repos.author.countByDynastyId(dynasty.id)).toBe(1);
		expect(await repos.post.countByAuthorId(author.id)).toBe(1);
		expect((await repos.author.listPage({ keyword: '苏', page: 1, size: 20 })).total).toBe(1);
		expect(await repos.correction.countPending()).toBe(1);
		await repos.correction.markProcessed(correction.id, true);
		expect(await repos.correction.countPending()).toBe(0);

		await repos.quote.deleteById(quote.id);
		await repos.content.deleteById(content.id);
		await repos.post.deleteWithRelations(post.id);
		expect(await repos.post.findById(post.id)).toBeNull();
		expect(await repos.userCollection.countByPostId(post.id)).toBe(0);
		expect(await repos.correction.countByPostId(post.id)).toBe(0);
	});

	it('content.createMany 按传入顺序批量创建同一诗词的诗句', async () => {
		const dynasty = await repos.dynasty.create({ name: '唐' });
		const author = await repos.author.create({
			dynastyId: dynasty.id,
			fullname: '李白',
			profiles: '唐代诗人'
		});
		const form = await repos.form.create({ name: '诗' });
		const post = await repos.post.create({
			dynastyId: dynasty.id,
			authorId: author.id,
			formId: form.id,
			title: '静夜思'
		});
		const lines = ['床前明月光，', '疑是地上霜。', '举头望明月，', '低头思故乡。'];
		const created = await repos.content.createMany(post.id, lines);
		expect(created.map((row) => row.content)).toEqual(lines);
		const stored = await repos.content.listByPostId(post.id);
		expect(stored.map((row) => row.content)).toEqual(lines);
	});

	it('站点地图分片查询按 id 升序返回 URL 与时间字段', async () => {
		const dynasty = await repos.dynasty.create({ name: '元' });
		const author = await repos.author.create({
			dynastyId: dynasty.id,
			fullname: '马致远',
			profiles: '元曲四大家之一'
		});
		const form = await repos.form.create({ name: '曲' });
		const first = await repos.post.create({
			dynastyId: dynasty.id,
			authorId: author.id,
			formId: form.id,
			title: '天净沙·秋思'
		});
		const second = await repos.post.create({
			dynastyId: dynasty.id,
			authorId: author.id,
			formId: form.id,
			title: '寿阳曲·江天暮雪'
		});

		const allPosts = await repos.post.listSitemapEntries(0, 100);
		const firstIndex = allPosts.findIndex((row) => row.id === first.id);
		expect(firstIndex).toBeGreaterThanOrEqual(0);
		const postPage = await repos.post.listSitemapEntries(firstIndex, 1);
		expect(postPage).toHaveLength(1);
		expect(postPage[0]).toMatchObject({ id: first.id, dynastyId: dynasty.id });
		expect(postPage[0]?.createdAt).toBeInstanceOf(Date);
		expect(postPage[0]?.updatedAt ?? postPage[0]?.createdAt).toBeInstanceOf(Date);
		expect(second.id).toBeGreaterThan(first.id);

		const allAuthors = await repos.author.listSitemapEntries(0, 100);
		const authorRow = allAuthors.find((row) => row.id === author.id);
		expect(authorRow).toMatchObject({ id: author.id });
		expect(authorRow?.createdAt).toBeInstanceOf(Date);
	});
});
