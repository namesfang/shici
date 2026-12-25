#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/ecae5a1a3f8d13c34f64c8832afa28d4488aac76f47e8ad1b62762037f078376/contract';
import endContract from '../../snapshots/ecae5a1a3f8d13c34f64c8832afa28d4488aac76f47e8ad1b62762037f078376/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ef0b3f2142f7bc767840136ca4493b4ef8a5530e3d15794beecd4520f0f57236/contract';
import startContract from '../../snapshots/ef0b3f2142f7bc767840136ca4493b4ef8a5530e3d15794beecd4520f0f57236/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-sqlite/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [...this.renameColumn({ table: 'content', column: 'visite_count', to: 'visit_count' })];
  }
}

MigrationCLI.run(import.meta.url, M);
