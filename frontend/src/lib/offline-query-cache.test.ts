import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import {
  deletePersistedQueryNamespace,
  getPersistedQuerySnapshots,
  offlineDb,
  persistQuerySnapshot,
  queryCacheNamespace,
} from './offline-storage';

afterEach(async () => {
  await offlineDb.persistedQueries.clear();
});

describe('offline query cache namespaces', () => {
  it('persists personal muscle ranks under the account namespace for offline hydration', async () => {
    const ranksKey = ['ranks', 17] as const;
    expect(queryCacheNamespace(ranksKey, 17)).toBe('user:17');

    await persistQuerySnapshot('user:17', ranksKey, { muscles: [{ muscle: 'CHEST', bestOneRm: 60 }] }, 13);

    expect(await getPersistedQuerySnapshots('user:17')).toMatchObject([
      { queryKey: ranksKey, data: { muscles: [{ muscle: 'CHEST', bestOneRm: 60 }] } },
    ]);
  });

  it('isolates private snapshots by account and clears only that account', async () => {
    const userQueryKey = ['profile', 17] as const;
    const otherUserQueryKey = ['profile', 29] as const;
    expect(queryCacheNamespace(userQueryKey, 17)).toBe('user:17');
    expect(queryCacheNamespace(otherUserQueryKey, 29)).toBe('user:29');

    await persistQuerySnapshot('public', ['routines', 'templates', 'ALL'], ['public-template'], 10);
    await persistQuerySnapshot('user:17', userQueryKey, { nickname: 'Atleta 17' }, 11);
    await persistQuerySnapshot('user:29', otherUserQueryKey, { nickname: 'Atleta 29' }, 12);

    await deletePersistedQueryNamespace('user:17');

    expect(await getPersistedQuerySnapshots('user:17')).toHaveLength(0);
    expect(await getPersistedQuerySnapshots('user:29')).toHaveLength(1);
    expect(await getPersistedQuerySnapshots('public')).toHaveLength(1);
  });
});
