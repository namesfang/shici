import { db } from '../prisma/db.js';
import { BaseRepository } from './base.js';
import type { Orm } from './types.js';
import { likePattern } from './types.js';

export interface PostAdminPageQuery {
	keyword?: string;
	dynastyId?: number;
	formId?: number;
	page: number;
	size: number;
}

export interface PostDynastyPageQuery {
	keyword?: string;
	page: number;
	size: number;
}

export class PostRepository extends BaseRepository<'Post', typeof db.orm.Post> {
	constructor(orm: Orm = db.orm) {
		super(orm, orm.Post);
	}

	listOrdered() {
		return this.query()
			.orderBy((p) => p.id.asc())
			.all();
	}

	listFirst(limit: number) {
		return this.query()
			.orderBy((p) => p.id.asc())
			.limit(limit)
			.all();
	}

	listPopular(limit: number) {
		return this.query()
			.orderBy((p) => p.visitCount.desc())
			.limit(limit)
			.all();
	}

	listByIds(ids: number[]) {
		return this.query()
			.where((p) => p.id.in(ids))
			.all();
	}

	listBasicByIds(ids: number[]) {
		return this.query()
			.where((p) => p.id.in(ids))
			.select('id', 'title', 'dynastyId', 'authorId')
			.all();
	}

	listTitleByIds(ids: number[]) {
		return this.query()
			.where((p) => p.id.in(ids))
			.select('id', 'title')
			.all();
	}

	/** 站点地图分片：按 id 升序分页返回生成 URL 与 lastmod 所需字段 */
	listSitemapEntries(offset: number, limit: number) {
		return this.query()
			.orderBy((p) => p.id.asc())
			.select('id', 'dynastyId', 'createdAt', 'updatedAt')
			.limit(limit)
			.offset(offset)
			.all();
	}

	listWithAuthorAndDynasty(ids: number[]) {
		return this.query()
			.where((p) => p.id.in(ids))
			.include('author', (a) => a.select('id', 'fullname'))
			.include('dynasty', (d) => d.select('id', 'name'))
			.all();
	}

	findDetail(dynastyId: number, postId: number) {
		return this.query()
			.where((p) => p.id.eq(postId))
			.where((p) => p.dynastyId.eq(dynastyId))
			.include('author', (a) => a)
			.include('dynasty', (d) => d)
			.include('form', (f) => f)
			.first();
	}

	countByDynastyId(dynastyId: number): Promise<number> {
		return this.countWhere((p) => p.dynastyId.eq(dynastyId));
	}

	countByAuthorId(authorId: number): Promise<number> {
		return this.countWhere((p) => p.authorId.eq(authorId));
	}

	countByFormId(formId: number): Promise<number> {
		return this.countWhere((p) => p.formId.eq(formId));
	}

	countGroupedByDynasty() {
		return this.query()
			.groupBy('dynastyId')
			.aggregate((a) => ({ count: a.count() }));
	}

	countGroupedByForm() {
		return this.query()
			.groupBy('formId')
			.aggregate((a) => ({ count: a.count() }));
	}

	countGroupedByAuthor() {
		return this.query()
			.groupBy('authorId')
			.aggregate((a) => ({ count: a.count() }));
	}

	findPrevInDynasty(dynastyId: number, postId: number) {
		return this.query()
			.where((p) => p.dynastyId.eq(dynastyId))
			.where((p) => p.id.lt(postId))
			.orderBy((p) => p.id.desc())
			.limit(1)
			.first();
	}

	findNextInDynasty(dynastyId: number, postId: number) {
		return this.query()
			.where((p) => p.dynastyId.eq(dynastyId))
			.where((p) => p.id.gt(postId))
			.orderBy((p) => p.id.asc())
			.limit(1)
			.first();
	}

	listOtherByAuthor(authorId: number, postId: number, limit = 6) {
		return this.query()
			.where((p) => p.authorId.eq(authorId))
			.where((p) => p.id.neq(postId))
			.orderBy((p) => p.id.asc())
			.limit(limit)
			.all();
	}

	async listPageAdmin({ keyword, dynastyId = 0, formId = 0, page, size }: PostAdminPageQuery) {
		let base = this.query().orderBy((p) => p.id.asc());
		if (keyword) base = base.where((p) => p.title.like(likePattern(keyword)));
		if (dynastyId > 0) base = base.where((p) => p.dynastyId.eq(dynastyId));
		if (formId > 0) base = base.where((p) => p.formId.eq(formId));

		const [total, items] = await Promise.all([
			base.aggregate((a) => ({ count: a.count() })),
			base
				.limit(size)
				.offset((page - 1) * size)
				.all()
		]);
		return { total: total.count, items };
	}

	async listPageByAuthor(authorId: number, { page, size }: { page: number; size: number }) {
		const base = this.query().where((p) => p.authorId.eq(authorId));
		const [total, items] = await Promise.all([
			base.aggregate((a) => ({ count: a.count() })),
			base
				.orderBy((p) => p.id.asc())
				.limit(size)
				.offset((page - 1) * size)
				.all()
		]);
		return { total: total.count, items };
	}

	async listPageByDynasty(dynastyId: number, { keyword, page, size }: PostDynastyPageQuery) {
		const pattern = keyword ? likePattern(keyword) : null;
		let base = this.query().where((p) => p.dynastyId.eq(dynastyId));
		if (pattern) base = base.where((p) => p.title.like(pattern));

		const [total, items] = await Promise.all([
			base.aggregate((a) => ({ count: a.count() })),
			base
				.orderBy((p) => p.id.asc())
				.limit(size)
				.offset((page - 1) * size)
				.all()
		]);
		return { total: total.count, items };
	}

	async searchPageByTitle(pattern: string, page: number, size: number) {
		const base = this.query().where((p) => p.title.like(pattern));
		const [total, items] = await Promise.all([
			base.aggregate((a) => ({ count: a.count() })),
			base
				.orderBy((p) => p.id.asc())
				.limit(size)
				.offset((page - 1) * size)
				.all()
		]);
		return { total: total.count, items };
	}

	async searchPageByAuthorIds(ids: number[], page: number, size: number) {
		const base = this.query().where((p) => p.authorId.in(ids));
		const [total, items] = await Promise.all([
			base.aggregate((a) => ({ count: a.count() })),
			base
				.orderBy((p) => p.id.asc())
				.limit(size)
				.offset((page - 1) * size)
				.all()
		]);
		return { total: total.count, items };
	}

	async searchPageByIds(ids: number[], page: number, size: number) {
		const base = this.query().where((p) => p.id.in(ids));
		const [total, items] = await Promise.all([
			base.aggregate((a) => ({ count: a.count() })),
			base
				.orderBy((p) => p.id.asc())
				.limit(size)
				.offset((page - 1) * size)
				.all()
		]);
		return { total: total.count, items };
	}

	/** 删除诗词及其关联的收藏、纠错、标签关联 */
	async deleteWithRelations(id: number): Promise<void> {
		await this.orm.UserCollection.where((c) => c.type.eq(2))
			.where((c) => c.linkId.eq(id))
			.deleteAll();
		await this.orm.Correction.where((c) => c.postId.eq(id)).deleteAll();
		await this.orm.PostTag.where((pt) => pt.postId.eq(id)).deleteAll();
		await this.deleteById(id);
	}
}
