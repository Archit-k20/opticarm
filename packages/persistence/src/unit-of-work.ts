/**
 * Transaction boundary. Multi-table mutations run inside withTransaction.
 */

import type { Kysely } from 'kysely';
import { toOpticarmError } from '@opticarm/core';
import type { Database } from './schema.js';
import { createRepositories, type Repositories } from './repositories.js';

export type { Repositories } from './repositories.js';

export type UnitOfWork = {
  readonly repositories: Repositories;
  withTransaction<T>(work: (repositories: Repositories) => Promise<T>): Promise<T>;
};

export function createUnitOfWork(db: Kysely<Database>): UnitOfWork {
  return {
    repositories: createRepositories(db),
    async withTransaction<T>(work: (repositories: Repositories) => Promise<T>): Promise<T> {
      try {
        return await db.transaction().execute(async (trx) => work(createRepositories(trx)));
      } catch (error: unknown) {
        throw toOpticarmError(error);
      }
    },
  };
}
