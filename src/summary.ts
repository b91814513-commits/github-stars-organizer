import { Repo, RepoWithClassification } from './types.js';

export function buildDefaultSummary(repo: Pick<Repo, 'name' | 'description' | 'topics' | 'language'>): string {
  if (repo.description && repo.description.trim().length >= 12) return repo.description.trim();
  const topics = repo.topics.slice(0, 3).join(', ');
  const language = repo.language ?? 'unknown stack';
  return `${repo.name} is a ${language} repository focused on ${topics || 'general utilities'}.`;
}

type ClassifiedRepo = Repo & {
  finalCategory: string;
  finalSubcategory: string | null;
  scoreBreakdown: Record<string, number>;
  subScoreBreakdown: Record<string, number>;
  matchedTopics: string[];
  matchedDescKeywords: string[];
};

export async function summarizeRepos(
  repos: (RepoWithClassification | ClassifiedRepo)[],
  options: {
    aiEnabled: boolean;
    aiMax: number;
    summarizeWithAI?: (repo: Repo) => Promise<string>;
  }
): Promise<RepoWithClassification[]> {
  const withDefault: RepoWithClassification[] = repos.map((r) => ({
    ...r,
    summary: buildDefaultSummary(r),
    summarySource: 'default'
  }));

  if (!options.aiEnabled || options.aiMax <= 0 || !options.summarizeWithAI) return withDefault;

  let used = 0;
  for (const r of withDefault) {
    if (used >= options.aiMax) break;
    const tooShort = !r.description || r.description.trim().length < 12;
    if (!tooShort) continue;
    try {
      r.summary = await options.summarizeWithAI(r);
      r.summarySource = 'ai';
      used += 1;
    } catch {
      // keep default summary
    }
  }
  return withDefault;
}
