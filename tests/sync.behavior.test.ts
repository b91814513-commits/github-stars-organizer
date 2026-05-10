import { describe, expect, it } from 'vitest';
import { runSync } from '../src/sync.js';

describe('runSync', () => {
  it('resolves real username when username option is not provided', async () => {
    const result = await runSync({
      token: 'x',
      dryRun: true,
      fetcher: async () => [],
      resolveUsername: async () => 'real-user'
    });

    expect(result.username).toBe('real-user');
  });

  it('returns ai stats for observability', async () => {
    const result = await runSync({
      token: 'x',
      dryRun: true,
      aiSummary: true,
      aiMax: 2,
      fetcher: async () => [
        {
          name: 'r1',
          fullName: 'u/r1',
          url: 'https://github.com/u/r1',
          description: '',
          topics: ['react'],
          language: 'TypeScript',
          stars: 1
        }
      ],
      resolveUsername: async () => 'u'
    });

    expect(result.aiAttempted).toBeGreaterThanOrEqual(1);
    expect(result.aiGenerated).toBe(0);
  });
});
