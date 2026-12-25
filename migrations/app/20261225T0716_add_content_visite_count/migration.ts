#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/ae5ae37bc809a856b0ae40606728383a10a5ce0ff4f001e6d22b386a613f7da1/contract';
import startContract from '../../snapshots/ae5ae37bc809a856b0ae40606728383a10a5ce0ff4f001e6d22b386a613f7da1/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ef0b3f2142f7bc767840136ca4493b4ef8a5530e3d15794beecd4520f0f57236/contract';
import endContract from '../../snapshots/ef0b3f2142f7bc767840136ca4493b4ef8a5530e3d15794beecd4520f0f57236/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-sqlite/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        table: 'content',
        column: {
          name: 'visite_count',
          typeSql: 'INTEGER',
          default: { kind: 'literal', value: '0' },
          codecRef: { codecId: 'sqlite/integer@1' },
          nullable: false,
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
