import { RepoWithClassification } from '../types.js';

export function renderMarkdownReport(input: {
  username: string;
  repos: RepoWithClassification[];
}): string {
  const byCategory = new Map<string, RepoWithClassification[]>();
  for (const repo of input.repos) {
    const key = repo.finalCategory;
    if (!byCategory.has(key)) byCategory.set(key, []);
    byCategory.get(key)!.push(repo);
  }
  const uncategorized = byCategory.get('uncategorized') ?? [];
  const categorizedCount = input.repos.length - uncategorized.length;
  const coverage = input.repos.length === 0 ? 0 : (categorizedCount / input.repos.length) * 100;

  const sortedCategories = Array.from(byCategory.entries()).sort((a, b) => b[1].length - a[1].length);
  const sortedCategoriesAlpha = Array.from(byCategory.entries()).sort((a, b) => a[0].localeCompare(b[0]));

  const lines: string[] = [];
  lines.push('# GitHub Stars Report');
  lines.push('');
  lines.push('## Overview');
  lines.push(`- User: ${input.username}`);
  lines.push(`- Total: ${input.repos.length}`);
  lines.push(`- Categorized: ${categorizedCount}`);
  lines.push(`- Uncategorized: ${uncategorized.length}`);
  lines.push(`- Coverage: ${coverage.toFixed(2)}%`);
  lines.push('');
  lines.push('## Categories');
  lines.push('| Category | Count |');
  lines.push('| --- | ---: |');
  for (const [name, repos] of sortedCategories) {
    lines.push(`| ${name} | ${repos.length} |`);
  }

  for (const [name, repos] of sortedCategoriesAlpha) {
    lines.push('');
    lines.push(`## ${name}`);
    for (const repo of repos) {
      const categoryPath = repo.finalSubcategory ? `${repo.finalCategory}/${repo.finalSubcategory}` : repo.finalCategory;
      lines.push(`- [${repo.fullName}](${repo.url})`);
      lines.push(`  - Category: ${categoryPath}`);
      lines.push(`  - Summary: ${repo.summary}`);
      lines.push(`  - Matched topics: ${repo.matchedTopics.join(', ') || 'none'}`);
      lines.push(`  - Matched description keywords: ${repo.matchedDescKeywords.join(', ') || 'none'}`);
    }
  }

  lines.push('');
  lines.push('## Rule Improvement Hints');
  lines.push('- Review uncategorized repositories and add high-frequency terms into `descKeywords` or `topicKeywords`.');
  return lines.join('\n');
}
