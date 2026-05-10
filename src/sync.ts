import fs from 'node:fs/promises';
import path from 'node:path';
import { classifyRepo } from './classifier.js';
import { resolveRuntimeConfig } from './config.js';
import { fetchStarredRepos, resolveViewerUsername } from './github.js';
import { buildJsonReport } from './output/json.js';
import { renderMarkdownReport } from './output/markdown.js';
import { summarizeWithAI } from './ai.js';
import { summarizeRepos } from './summary.js';
import { RuntimeInput, Rule } from './types.js';
import { writeTextFile } from './utils/fs.js';

function parseJsonWithBom<T>(text: string): T {
  const stripped = text.replace(/^\uFEFF/, '');
  return JSON.parse(stripped) as T;
}

export async function runSync(
  input: RuntimeInput & {
    fetcher?: typeof fetchStarredRepos;
    resolveUsername?: (token: string) => Promise<string>;
  }
) {
  const config = resolveRuntimeConfig(input);
  const fetcher = input.fetcher ?? fetchStarredRepos;
  const resolveUsername = input.resolveUsername ?? resolveViewerUsername;
  const repos = await fetcher(config.token, config.username);
  const rulesRaw = await fs.readFile(config.rulesPath, 'utf-8');
  const rules = parseJsonWithBom<Rule[]>(rulesRaw);

  const classified = repos.map((repo) => ({ ...repo, ...classifyRepo(repo, rules, { minScore: 2, tieBreakPriority: rules.map((r) => r.name) }) }));

  let aiAttempted = 0;
  let aiGenerated = 0;
  const enriched = await summarizeRepos(classified, {
    aiEnabled: config.aiEnabled,
    aiMax: config.aiMax,
    summarizeWithAI: async (repo) => {
      aiAttempted += 1;
      const text = await summarizeWithAI(repo);
      aiGenerated += 1;
      return text;
    }
  });

  const username = config.username ?? (await resolveUsername(config.token));
  const jsonPayload = buildJsonReport({ username, repos: enriched });
  const markdown = renderMarkdownReport({ username, repos: enriched });

  if (!config.dryRun) {
    await writeTextFile(config.outputJsonPath, JSON.stringify(jsonPayload, null, 2));
    await writeTextFile(config.outputMarkdownPath, markdown);
  }

  const uncategorizedCount = enriched.filter((r) => r.finalCategory === 'uncategorized').length;
  return {
    written: !config.dryRun,
    outputMarkdownPath: config.outputMarkdownPath,
    outputJsonPath: config.outputJsonPath,
    total: enriched.length,
    uncategorized: uncategorizedCount,
    username,
    aiAttempted,
    aiGenerated
  };
}

export async function initRulesTemplate(targetPath?: string): Promise<string> {
  const out = targetPath ?? path.resolve('rules.custom.json');
  const base = await fs.readFile(path.resolve('src/rules/default-rules.json'), 'utf-8');
  await writeTextFile(out, base);
  return out;
}
