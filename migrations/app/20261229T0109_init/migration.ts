#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/9b96a0f96d1a448a152a4feb416af98800f5461ce995c3817b566f23148ff8a4/contract';
import endContract from '../../snapshots/9b96a0f96d1a448a152a4feb416af98800f5461ce995c3817b566f23148ff8a4/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  foreignKey,
  lit,
  sql,
  unique,
} from '@prisma/orm-sqlite/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        table: 'author',
        columns: [
          col('birth', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('courtesy', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('death', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('dynasty_id', 'INTEGER', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
          col('fullname', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('profiles', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('pseudonym', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('updated_at', 'TEXT', {
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('visit_count', 'INTEGER', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
        ],
        constraints: [foreignKey(['dynasty_id'], 'dynasty', ['id'])],
      }),
      this.createTable({
        table: 'configuration',
        columns: [
          col('desc', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('disabled', 'INTEGER', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('is_classified', 'INTEGER', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('key', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('label', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('order_number', 'INTEGER', {
            notNull: true,
            default: lit('99'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
          col('param', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('parent_id', 'INTEGER', { codecRef: { codecId: 'sqlite/integer@1' } }),
          col('value', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('value2', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
        ],
        constraints: [unique(['key']), foreignKey(['parent_id'], 'configuration', ['id'])],
      }),
      this.createTable({
        table: 'content',
        columns: [
          col('content', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('post_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
          col('visit_count', 'INTEGER', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
        ],
        constraints: [foreignKey(['post_id'], 'post', ['id'])],
      }),
      this.createTable({
        table: 'correction',
        columns: [
          col('content', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('post_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
          col('processed', 'INTEGER', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('processed_at', 'TEXT', { codecRef: { codecId: 'sqlite/datetime@1' } }),
          col('type', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
          col('user_id', 'INTEGER', { codecRef: { codecId: 'sqlite/integer@1' } }),
        ],
        constraints: [
          foreignKey(['post_id'], 'post', ['id']),
          foreignKey(['user_id'], 'user', ['id']),
        ],
      }),
      this.createTable({
        table: 'dict',
        columns: [
          col('disabled', 'INTEGER', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('is_classified', 'INTEGER', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('key', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('label', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('order_number', 'INTEGER', {
            notNull: true,
            default: lit('99'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
          col('parent_id', 'INTEGER', { codecRef: { codecId: 'sqlite/integer@1' } }),
          col('value', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('value2', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
        ],
        constraints: [foreignKey(['parent_id'], 'dict', ['id'])],
      }),
      this.createTable({
        table: 'donation',
        columns: [
          col('amount_cents', 'INTEGER', {
            notNull: true,
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('donated_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('name', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
        ],
      }),
      this.createTable({
        table: 'dynasty',
        columns: [
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('name', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
        ],
      }),
      this.createTable({
        table: 'form',
        columns: [
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('name', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
        ],
      }),
      this.createTable({
        table: 'menu',
        columns: [
          col('disabled', 'INTEGER', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('hint', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('href', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('icon', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('is_common', 'INTEGER', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('label', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('order_number', 'INTEGER', {
            notNull: true,
            default: lit('99'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
          col('parent_id', 'INTEGER', { codecRef: { codecId: 'sqlite/integer@1' } }),
        ],
        constraints: [foreignKey(['parent_id'], 'menu', ['id'])],
      }),
      this.createTable({
        table: 'password_reset_token',
        columns: [
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('expires_at', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/datetime@1' } }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('token_hash', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('used', 'INTEGER', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('used_at', 'TEXT', { codecRef: { codecId: 'sqlite/datetime@1' } }),
          col('user_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
        ],
        constraints: [
          unique(['token_hash']),
          foreignKey(['user_id'], 'user', ['id'], { onDelete: 'cascade' }),
        ],
      }),
      this.createTable({
        table: 'post',
        columns: [
          col('author_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('dynasty_id', 'INTEGER', {
            notNull: true,
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
          col('form_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('title', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('updated_at', 'TEXT', {
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('visit_count', 'INTEGER', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
        ],
        constraints: [
          foreignKey(['author_id'], 'author', ['id']),
          foreignKey(['dynasty_id'], 'dynasty', ['id']),
          foreignKey(['form_id'], 'form', ['id']),
        ],
      }),
      this.createTable({
        table: 'post_tag',
        columns: [
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('post_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
          col('tag_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
        ],
        constraints: [
          unique(['post_id', 'tag_id']),
          foreignKey(['post_id'], 'post', ['id']),
          foreignKey(['tag_id'], 'tag', ['id']),
        ],
      }),
      this.createTable({
        table: 'quote',
        columns: [
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('end_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('post_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
          col('remark', 'TEXT', { codecRef: { codecId: 'sqlite/text@1' } }),
          col('start_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
          col('status', 'INTEGER', {
            notNull: true,
            default: lit('1'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
          col('weight', 'INTEGER', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
        ],
        constraints: [
          foreignKey(['end_id'], 'content', ['id']),
          foreignKey(['post_id'], 'post', ['id']),
          foreignKey(['start_id'], 'content', ['id']),
        ],
      }),
      this.createTable({
        table: 'tag',
        columns: [
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('name', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('slug', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
        ],
        constraints: [unique(['name']), unique(['slug'])],
      }),
      this.createTable({
        table: 'user',
        columns: [
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('disabled', 'INTEGER', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('email', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('group_id', 'INTEGER', { codecRef: { codecId: 'sqlite/integer@1' } }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('name', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('nick', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
        ],
        constraints: [foreignKey(['group_id'], 'user_group', ['id'])],
      }),
      this.createTable({
        table: 'user_collection',
        columns: [
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('link_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
          col('type', 'INTEGER', {
            notNull: true,
            default: lit('2'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
          col('user_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
        ],
        constraints: [
          unique(['user_id', 'type', 'link_id']),
          foreignKey(['user_id'], 'user', ['id']),
        ],
      }),
      this.createTable({
        table: 'user_credential',
        columns: [
          col('hash', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('user_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
        ],
        constraints: [
          unique(['user_id']),
          foreignKey(['user_id'], 'user', ['id'], { onDelete: 'cascade' }),
        ],
      }),
      this.createTable({
        table: 'user_group',
        columns: [
          col('code', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('name', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('remark', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
        ],
        constraints: [unique(['name'])],
      }),
      this.createIndex({
        table: 'author',
        index: 'author_dynasty_id_fullname_idx_41214161',
        columns: ['dynasty_id', 'fullname'],
      }),
      this.createIndex({
        table: 'author',
        index: 'author_dynasty_id_idx_4e891888',
        columns: ['dynasty_id'],
      }),
      this.createIndex({
        table: 'author',
        index: 'author_fullname_idx_8b9238b4',
        columns: ['fullname'],
      }),
      this.createIndex({
        table: 'author',
        index: 'author_visit_count_idx_c84d87f5',
        columns: ['visit_count'],
      }),
      this.createIndex({
        table: 'configuration',
        index: 'configuration_disabled_order_number_idx_e1085c94',
        columns: ['disabled', 'order_number'],
      }),
      this.createIndex({
        table: 'configuration',
        index: 'configuration_parent_id_idx_ab33b399',
        columns: ['parent_id'],
      }),
      this.createIndex({
        table: 'configuration',
        index: 'configuration_parent_id_order_number_idx_60c701e2',
        columns: ['parent_id', 'order_number'],
      }),
      this.createIndex({
        table: 'content',
        index: 'content_post_id_id_idx_971e23e8',
        columns: ['post_id', 'id'],
      }),
      this.createIndex({
        table: 'content',
        index: 'content_post_id_idx_865a6df2',
        columns: ['post_id'],
      }),
      this.createIndex({
        table: 'correction',
        index: 'correction_post_id_idx_865a6df2',
        columns: ['post_id'],
      }),
      this.createIndex({
        table: 'correction',
        index: 'correction_post_id_processed_idx_d6235108',
        columns: ['post_id', 'processed'],
      }),
      this.createIndex({
        table: 'correction',
        index: 'correction_processed_created_at_idx_7a1cbbdf',
        columns: ['processed', 'created_at'],
      }),
      this.createIndex({
        table: 'correction',
        index: 'correction_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        table: 'dict',
        index: 'dict_key_order_number_idx_123dd742',
        columns: ['key', 'order_number'],
      }),
      this.createIndex({
        table: 'dict',
        index: 'dict_parent_id_idx_ab33b399',
        columns: ['parent_id'],
      }),
      this.createIndex({
        table: 'dict',
        index: 'dict_parent_id_order_number_idx_60c701e2',
        columns: ['parent_id', 'order_number'],
      }),
      this.createIndex({
        table: 'donation',
        index: 'donation_donated_at_id_idx_4977b24d',
        columns: ['donated_at', 'id'],
      }),
      this.createIndex({ table: 'dynasty', index: 'dynasty_name_idx_ce87e6ba', columns: ['name'] }),
      this.createIndex({
        table: 'menu',
        index: 'menu_disabled_order_number_idx_e1085c94',
        columns: ['disabled', 'order_number'],
      }),
      this.createIndex({
        table: 'menu',
        index: 'menu_parent_id_idx_ab33b399',
        columns: ['parent_id'],
      }),
      this.createIndex({
        table: 'menu',
        index: 'menu_parent_id_order_number_idx_60c701e2',
        columns: ['parent_id', 'order_number'],
      }),
      this.createIndex({
        table: 'password_reset_token',
        index: 'password_reset_token_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        table: 'password_reset_token',
        index: 'password_reset_token_user_id_used_idx_25868b72',
        columns: ['user_id', 'used'],
      }),
      this.createIndex({
        table: 'post',
        index: 'post_author_id_idx_f3862461',
        columns: ['author_id'],
      }),
      this.createIndex({
        table: 'post',
        index: 'post_author_id_title_idx_0ae91595',
        columns: ['author_id', 'title'],
      }),
      this.createIndex({
        table: 'post',
        index: 'post_dynasty_id_idx_4e891888',
        columns: ['dynasty_id'],
      }),
      this.createIndex({
        table: 'post',
        index: 'post_dynasty_id_title_idx_cbdcfa44',
        columns: ['dynasty_id', 'title'],
      }),
      this.createIndex({
        table: 'post',
        index: 'post_dynasty_id_visit_count_idx_b4a83766',
        columns: ['dynasty_id', 'visit_count'],
      }),
      this.createIndex({ table: 'post', index: 'post_form_id_idx_fd1b617b', columns: ['form_id'] }),
      this.createIndex({
        table: 'post',
        index: 'post_form_id_visit_count_idx_825d45ff',
        columns: ['form_id', 'visit_count'],
      }),
      this.createIndex({
        table: 'post',
        index: 'post_visit_count_idx_c84d87f5',
        columns: ['visit_count'],
      }),
      this.createIndex({
        table: 'post_tag',
        index: 'post_tag_post_id_idx_865a6df2',
        columns: ['post_id'],
      }),
      this.createIndex({
        table: 'post_tag',
        index: 'post_tag_tag_id_idx_94b47830',
        columns: ['tag_id'],
      }),
      this.createIndex({
        table: 'post_tag',
        index: 'post_tag_tag_id_post_id_idx_b36b406c',
        columns: ['tag_id', 'post_id'],
      }),
      this.createIndex({ table: 'quote', index: 'quote_end_id_idx_65d5cc11', columns: ['end_id'] }),
      this.createIndex({
        table: 'quote',
        index: 'quote_post_id_idx_865a6df2',
        columns: ['post_id'],
      }),
      this.createIndex({
        table: 'quote',
        index: 'quote_start_id_idx_947e8a50',
        columns: ['start_id'],
      }),
      this.createIndex({
        table: 'quote',
        index: 'quote_status_weight_idx_5f9defda',
        columns: ['status', 'weight'],
      }),
      this.createIndex({ table: 'user', index: 'user_email_idx_46df9cad', columns: ['email'] }),
      this.createIndex({
        table: 'user',
        index: 'user_group_id_idx_704354b6',
        columns: ['group_id'],
      }),
      this.createIndex({ table: 'user', index: 'user_name_idx_ce87e6ba', columns: ['name'] }),
      this.createIndex({
        table: 'user_collection',
        index: 'user_collection_type_link_id_idx_caabe4b5',
        columns: ['type', 'link_id'],
      }),
      this.createIndex({
        table: 'user_collection',
        index: 'user_collection_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
