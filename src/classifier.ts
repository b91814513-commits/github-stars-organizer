import { includesKeyword, normalize } from './utils/text.js';
import { ClassificationResult, Repo, Rule, SubcategoryRule } from './types.js';

function scoreSubcategory(
  repo: Pick<Repo, 'topics' | 'description'>,
  subcategories: SubcategoryRule[]
): { finalSubcategory: string | null; subScoreBreakdown: Record<string, number> } {
  const subScoreBreakdown: Record<string, number> = {};
  const desc = normalize(repo.description || '');

  for (const sub of subcategories) {
    let score = 0;
    for (const t of repo.topics) {
      for (const kw of sub.topicKeywords) {
        if (includesKeyword(t, kw)) score += 2;
      }
    }
    for (const kw of sub.descKeywords) {
      if (includesKeyword(desc, kw)) score += 1;
    }
    subScoreBreakdown[sub.name] = score;
  }

  const maxScore = Math.max(...Object.values(subScoreBreakdown), 0);
  if (maxScore <= 0) return { finalSubcategory: null, subScoreBreakdown };

  const subMap = new Map(subcategories.map((s) => [s.name, s]));
  const candidates = Object.entries(subScoreBreakdown)
    .filter(([, s]) => s === maxScore)
    .map(([name]) => name)
    .sort((a, b) => {
      const pa = subMap.get(a)?.priority ?? 0;
      const pb = subMap.get(b)?.priority ?? 0;
      if (pa !== pb) return pb - pa;
      return a.localeCompare(b);
    });

  return { finalSubcategory: candidates[0], subScoreBreakdown };
}

export function classifyRepo(
  repo: Pick<Repo, 'topics' | 'description'>,
  rules: Rule[],
  options?: { minScore?: number; tieBreakPriority?: string[] }
): ClassificationResult {
  const scoreBreakdown: Record<string, number> = {};
  const matchedByRule: Record<string, { topics: string[]; desc: string[] }> = {};
  const minScore = options?.minScore ?? 2;
  const tieBreakPriority = options?.tieBreakPriority ?? rules.map((r) => r.name);
  const desc = normalize(repo.description || '');
  const normalizedTopics = repo.topics.map(t => normalize(t));

  for (const rule of rules) {
    let score = 0;
    const topics: string[] = [];
    const descKeywords: string[] = [];

    for (let i = 0; i < normalizedTopics.length; i++) {
      const normalizedTopic = normalizedTopics[i];
      for (const kw of rule.topicKeywords) {
        if (normalizedTopic.includes(normalize(kw))) {
          score += rule.topicWeight;
          topics.push(kw);
        }
      }
    }
    for (const kw of rule.descKeywords) {
      if (desc.includes(normalize(kw))) {
        score += rule.descWeight;
        descKeywords.push(kw);
      }
    }
    for (const kw of rule.excludeKeywords) {
      if (desc.includes(normalize(kw))) {
        score -= Math.max(rule.descWeight, 1);
      }
    }

    scoreBreakdown[rule.name] = score;
    matchedByRule[rule.name] = { topics, desc: descKeywords };
  }

  const maxScore = Math.max(...Object.values(scoreBreakdown), 0);
  if (maxScore < minScore) {
    return {
      finalCategory: 'uncategorized',
      finalSubcategory: null,
      scoreBreakdown,
      subScoreBreakdown: {},
      matchedTopics: [],
      matchedDescKeywords: []
    };
  }

  const ruleMap = new Map(rules.map((r) => [r.name, r]));
  const candidates = Object.entries(scoreBreakdown)
    .filter(([, s]) => s === maxScore)
    .map(([name]) => name);

  candidates.sort((a, b) => {
    const pa = ruleMap.get(a)?.priority ?? 0;
    const pb = ruleMap.get(b)?.priority ?? 0;
    if (pa !== pb) return pb - pa;

    const ai = tieBreakPriority.indexOf(a);
    const bi = tieBreakPriority.indexOf(b);
    if (ai === -1 && bi === -1) return a.localeCompare(b);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  const finalCategory = candidates[0];
  const winningRule = ruleMap.get(finalCategory);
  const sub = winningRule?.subcategories?.length
    ? scoreSubcategory(repo, winningRule.subcategories)
    : { finalSubcategory: null, subScoreBreakdown: {} };

  return {
    finalCategory,
    finalSubcategory: sub.finalSubcategory,
    scoreBreakdown,
    subScoreBreakdown: sub.subScoreBreakdown,
    matchedTopics: matchedByRule[finalCategory]?.topics ?? [],
    matchedDescKeywords: matchedByRule[finalCategory]?.desc ?? []
  };
}
