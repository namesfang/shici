import { db } from '../prisma/db.js';
import { AuthorRepository } from './author.repository.js';
import { BaseRepository } from './base.js';
import { ConfigurationRepository } from './configuration.repository.js';
import { ContentRepository } from './content.repository.js';
import { CorrectionRepository } from './correction.repository.js';
import { DictRepository } from './dict.repository.js';
import { DonationRepository } from './donation.repository.js';
import { DynastyRepository } from './dynasty.repository.js';
import { FormRepository } from './form.repository.js';
import { MenuRepository } from './menu.repository.js';
import { PasswordResetTokenRepository } from './password-reset-token.repository.js';
import { PostRepository } from './post.repository.js';
import { PostTagRepository } from './post-tag.repository.js';
import { QuoteRepository } from './quote.repository.js';
import { TagRepository } from './tag.repository.js';
import { UserCredentialRepository } from './user-credential.repository.js';
import { UserCollectionRepository } from './user-collection.repository.js';
import { UserGroupRepository } from './user-group.repository.js';
import { UserRepository } from './user.repository.js';
import type { Orm } from './types.js';

export { BaseRepository };
export * from './types.js';
export {
	AuthorRepository,
	ConfigurationRepository,
	ContentRepository,
	CorrectionRepository,
	DictRepository,
	DonationRepository,
	DynastyRepository,
	FormRepository,
	MenuRepository,
	PasswordResetTokenRepository,
	PostRepository,
	PostTagRepository,
	QuoteRepository,
	TagRepository,
	UserCredentialRepository,
	UserCollectionRepository,
	UserGroupRepository,
	UserRepository
};
export type { AuthorPageQuery } from './author.repository.js';
export {
	COLLECTION_TYPE_AUTHOR,
	COLLECTION_TYPE_POST,
	collectionTypeFromOption
} from './user-collection.repository.js';
export type { ContentPageQuery } from './content.repository.js';
export type { CorrectionPageQuery } from './correction.repository.js';
export type { PostAdminPageQuery, PostDynastyPageQuery } from './post.repository.js';
export type { UserPageQuery } from './user.repository.js';

/** 基于指定 ORM 实例（可为事务上下文）构建全部仓储 */
export function createRepositories(orm: Orm = db.orm) {
	return {
		dynasty: new DynastyRepository(orm),
		author: new AuthorRepository(orm),
		form: new FormRepository(orm),
		menu: new MenuRepository(orm),
		post: new PostRepository(orm),
		content: new ContentRepository(orm),
		quote: new QuoteRepository(orm),
		tag: new TagRepository(orm),
		postTag: new PostTagRepository(orm),
		userGroup: new UserGroupRepository(orm),
		user: new UserRepository(orm),
		userCredential: new UserCredentialRepository(orm),
		passwordResetToken: new PasswordResetTokenRepository(orm),
		userCollection: new UserCollectionRepository(orm),
		correction: new CorrectionRepository(orm),
		dict: new DictRepository(orm),
		donation: new DonationRepository(orm),
		configuration: new ConfigurationRepository(orm)
	};
}

export type Repositories = ReturnType<typeof createRepositories>;

/** 全局单例：业务代码统一通过 repositories 访问数据库 */
export const repositories = createRepositories();

/** 在事务中使用同一套仓储 API；可传入自定义 client 便于测试隔离 */
export function transaction<T>(
	fn: (repos: Repositories) => Promise<T>,
	client: typeof db = db
): Promise<T> {
	return client.transaction(async (tx) => fn(createRepositories(tx.orm)));
}
