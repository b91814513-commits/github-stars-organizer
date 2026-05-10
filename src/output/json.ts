import { RepoWithClassification } from '../types.js';

export function buildJsonReport(input: {
  username: string;
  repos: RepoWithClassification[];
}) {
  const categories = new Map<string, RepoWithClassification[]>();
  for (const repo of input.repos) {
    const key = repo.finalCategory;
    if (!categories.has(key)) categories.set(key, []);
    categories.get(key)!.push(repo);
  }
  const uncategorized = categories.get('uncategorized') ?? [];
  const categorizedCount = input.repos.length - uncategorized.length;
  return {
    generatedAt: new Date().toISOString(),
    username: input.username,
    totalStarred: input.repos.length,
    categories: Array.from(categories.entries()).map(([name, repos]) => ({ name, count: repos.length, repos })),
    uncategorized,
    summary: {
      categorizedCount,
      uncategorizedCount: uncategorized.length,
      coverage: input.repos.length === 0 ? 0 : categorizedCount / input.repos.length
    }
  };
}
