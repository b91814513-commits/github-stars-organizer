import { describe, expect, it } from 'vitest';
import { buildDefaultSummary, summarizeRepos } from '../src/summary.js';

describe('summary', () => {
  it('uses description when present', () => {
    const out = buildDefaultSummary({ name: 'repo', description: 'A useful tool project', topics: ['tool'], language: 'TS' });
    expect(out).toContain('A useful tool project');
  });

  it('falls back when description is empty', () => {
    const out = buildDefaultSummary({ name: 'repo', description: '', topics: ['tool'], language: 'TS' });
    expect(out.toLowerCase()).toContain('tool');
  });

  it('honors ai max limit', async () => {
    const repos = Array.from({ length: 5 }).map((_, i) => ({
      name: `r${i}`,
      fullName: `u/r${i}`,
      url: `https://github.com/u/r${i}`,
      description: '',
      topics: [],
      language: null,
      stars: 0,
      finalCategory: 'uncategorized',
      scoreBreakdown: {},
      matchedTopics: [],
      matchedDescKeywords: []
    }));
    const out = await summarizeRepos(repos, { aiEnabled: true, aiMax: 2, summarizeWithAI: async () => 'x' });
    expect(out.filter((x) => x.summarySource === 'ai').length).toBe(2);
  });
});
