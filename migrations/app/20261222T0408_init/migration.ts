#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/38b16022db2495ba64108203df1c047f72b10b38f899980d0251ee601b1bff00/contract';
import endContract from '../../snapshots/38b16022db2495ba64108203df1c047f72b10b38f899980d0251ee601b1bff00/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  foreignKey,
  lit,
  sql,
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
          col('visited', 'INTEGER', {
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
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('key', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('label', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('value', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
        ],
      }),
      this.createTable({
        table: 'content',
        columns: [
          col('content', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('post_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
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
          col('enabled', 'INTEGER', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('key', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('label', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('order_number', 'INTEGER', {
            notNull: true,
            default: lit('99'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
          col('parent_id', 'INTEGER', { codecRef: { codecId: 'sqlite/integer@1' } }),
          col('value', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
        ],
        constraints: [foreignKey(['parent_id'], 'dict', ['id'])],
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
          col('visited', 'INTEGER', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'sqlite/integer@1' },
          }),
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
          col('tags', 'TEXT', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sqlite/text@1' },
          }),
          col('title', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('updated_at', 'TEXT', {
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('visited', 'INTEGER', {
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
        table: 'user',
        columns: [
          col('adm', 'INTEGER', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('frozen', 'INTEGER', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'sqlite/boolean@1' },
          }),
          col('fullname', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('hash', 'TEXT', { notNull: true, codecRef: { codecId: 'sqlite/text@1' } }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
        ],
      }),
      this.createTable({
        table: 'user_favorite',
        columns: [
          col('created_at', 'TEXT', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'sqlite/datetime@1' },
          }),
          col('id', 'INTEGER PRIMARY KEY AUTOINCREMENT'),
          col('post_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
          col('user_id', 'INTEGER', { notNull: true, codecRef: { codecId: 'sqlite/integer@1' } }),
        ],
        constraints: [
          foreignKey(['post_id'], 'post', ['id']),
          foreignKey(['user_id'], 'user', ['id']),
        ],
      }),
      this.createIndex({
        table: 'author',
        index: 'author_dynasty_id_idx_4e891888',
        columns: ['dynasty_id'],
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
        index: 'correction_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
      this.createIndex({
        table: 'dict',
        index: 'dict_parent_id_idx_ab33b399',
        columns: ['parent_id'],
      }),
      this.createIndex({
        table: 'post',
        index: 'post_author_id_idx_f3862461',
        columns: ['author_id'],
      }),
      this.createIndex({
        table: 'post',
        index: 'post_dynasty_id_idx_4e891888',
        columns: ['dynasty_id'],
      }),
      this.createIndex({ table: 'post', index: 'post_form_id_idx_fd1b617b', columns: ['form_id'] }),
      this.createIndex({
        table: 'user_favorite',
        index: 'user_favorite_post_id_idx_865a6df2',
        columns: ['post_id'],
      }),
      this.createIndex({
        table: 'user_favorite',
        index: 'user_favorite_user_id_idx_6c952402',
        columns: ['user_id'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
