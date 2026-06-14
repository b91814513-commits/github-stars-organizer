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
  const sortedCategories = Array.from(categories.entries()).sort((a, b) => b[1].length - a[1].length);
  return {
    generatedAt: new Date().toISOString(),
    username: input.username,
    totalStarred: input.repos.length,
    categories: sortedCategories.map(([name, repos]) => ({ name, count: repos.length, repos })),
    uncategorized,
    summary: {
      categorizedCount,
      uncategorizedCount: uncategorized.length,
      coverage: input.repos.length === 0 ? 0 : categorizedCount / input.repos.length
    }
  };
}
