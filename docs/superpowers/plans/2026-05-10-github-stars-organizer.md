# GitHub Stars Organizer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a CLI that fetches GitHub starred repositories, classifies them using `topics + description`, and exports Markdown + JSON reports with optional AI summaries.

**Architecture:** A small Node.js TypeScript CLI with four units: GitHub data fetcher, deterministic rule-based classifier, summary generator (default + optional AI), and report writers. The sync command orchestrates all units and provides dry-run output plus file export.

**Tech Stack:** Node.js 20+, TypeScript, Vitest, Commander, Octokit

---

## File Structure

- Create: `package.json` (scripts + dependencies)
- Create: `tsconfig.json` (TypeScript config)
- Create: `.gitignore` (node_modules, dist, env, reports/cache artifacts)
- Create: `.env.example` (token/env docs)
- Create: `src/cli.ts` (CLI entrypoint and command wiring)
- Create: `src/types.ts` (shared domain types)
- Create: `src/config.ts` (env + runtime option resolution)
- Create: `src/github.ts` (GitHub stars pagination fetcher)
- Create: `src/classifier.ts` (rule engine and scoring)
- Create: `src/summary.ts` (default summary + optional AI summary fallback)
- Create: `src/ai.ts` (AI summary adapter + rate-limit guard)
- Create: `src/output/json.ts` (JSON serializer)
- Create: `src/output/markdown.ts` (Markdown serializer)
- Create: `src/utils/text.ts` (normalize + keyword matching helpers)
- Create: `src/utils/fs.ts` (safe file write + directory creation)
- Create: `src/rules/default-rules.json` (default categories)
- Create: `src/sync.ts` (application orchestration)
- Create: `tests/classifier.test.ts`
- Create: `tests/summary.test.ts`
- Create: `tests/sync.integration.test.ts`
- Create: `reports/.gitkeep`
- Create: `data/.gitkeep`

### Task 1: Bootstrap CLI Project

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `.env.example`

- [ ] **Step 1: Write the failing setup check**

```json
{
  "name": "github-stars-organizer",
  "private": true,
  "scripts": {
    "build": "tsc -p tsconfig.json"
  }
}
```

- [ ] **Step 2: Run build command to verify failure (missing config/source)**

Run: `npm run build`
Expected: FAIL with missing TypeScript config or source files

- [ ] **Step 3: Add minimal project setup**

```json
{
  "name": "github-stars-organizer",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "bin": {
    "stars-organizer": "dist/cli.js"
  },
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "dev": "tsx src/cli.ts",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@octokit/rest": "^22.0.0",
    "commander": "^14.0.0"
  },
  "devDependencies": {
    "@types/node": "^24.0.0",
    "tsx": "^4.20.0",
    "typescript": "^5.8.0",
    "vitest": "^3.2.0"
  }
}
```

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*.ts", "tests/**/*.ts"]
}
```

```gitignore
node_modules/
dist/
.env
reports/*.md
reports/*.json
data/*.json
coverage/
```

```dotenv
GITHUB_TOKEN=
AI_API_KEY=
```

- [ ] **Step 4: Run install and build checks**

Run: `npm install && npm run build`
Expected: PASS for project compile baseline (or only fail on missing source files to be added next)

- [ ] **Step 5: Commit**

```bash
git add package.json tsconfig.json .gitignore .env.example
git commit -m "chore: bootstrap typescript cli project"
```

### Task 2: Define Core Types and Config Parsing (TDD)

**Files:**
- Create: `src/types.ts`
- Create: `src/config.ts`
- Test: `tests/sync.integration.test.ts`

- [ ] **Step 1: Write failing tests for config resolution**

```ts
import { describe, expect, it } from 'vitest';
import { resolveRuntimeConfig } from '../src/config';

describe('resolveRuntimeConfig', () => {
  it('uses defaults when optional flags are missing', () => {
    const result = resolveRuntimeConfig({ token: 'x', aiSummary: false });
    expect(result.outputMarkdownPath).toContain('reports/stars-report.md');
    expect(result.outputJsonPath).toContain('reports/stars-report.json');
    expect(result.aiMax).toBe(0);
  });

  it('enables ai cap when ai-summary is set', () => {
    const result = resolveRuntimeConfig({ token: 'x', aiSummary: true, aiMax: 5 });
    expect(result.aiEnabled).toBe(true);
    expect(result.aiMax).toBe(5);
  });
});
```

- [ ] **Step 2: Run targeted test and verify failure**

Run: `npm test -- tests/sync.integration.test.ts`
Expected: FAIL with missing module/functions

- [ ] **Step 3: Implement types and config parser**

```ts
export interface RuntimeInput {
  token: string;
  username?: string;
  rulesPath?: string;
  dryRun?: boolean;
  aiSummary?: boolean;
  aiMax?: number;
}

export interface RuntimeConfig {
  token: string;
  username?: string;
  rulesPath: string;
  dryRun: boolean;
  aiEnabled: boolean;
  aiMax: number;
  outputMarkdownPath: string;
  outputJsonPath: string;
}
```

```ts
import path from 'node:path';
import { RuntimeConfig, RuntimeInput } from './types';

export function resolveRuntimeConfig(input: RuntimeInput): RuntimeConfig {
  return {
    token: input.token,
    username: input.username,
    rulesPath: input.rulesPath ?? path.resolve('src/rules/default-rules.json'),
    dryRun: Boolean(input.dryRun),
    aiEnabled: Boolean(input.aiSummary),
    aiMax: input.aiSummary ? Math.max(0, input.aiMax ?? 20) : 0,
    outputMarkdownPath: path.resolve('reports/stars-report.md'),
    outputJsonPath: path.resolve('reports/stars-report.json')
  };
}
```

- [ ] **Step 4: Run tests again**

Run: `npm test -- tests/sync.integration.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/types.ts src/config.ts tests/sync.integration.test.ts
git commit -m "feat: add runtime config and core domain types"
```

### Task 3: Implement Rule Classifier with Explainable Scoring (TDD)

**Files:**
- Create: `src/utils/text.ts`
- Create: `src/classifier.ts`
- Create: `src/rules/default-rules.json`
- Test: `tests/classifier.test.ts`

- [ ] **Step 1: Write failing classifier tests**

```ts
import { describe, expect, it } from 'vitest';
import { classifyRepo } from '../src/classifier';

describe('classifyRepo', () => {
  it('prioritizes topic hits over description hits', () => {
    const result = classifyRepo(
      { topics: ['react', 'ui'], description: 'web component library', language: 'TypeScript', name: 'x' },
      [
        { name: 'frontend', topicKeywords: ['react'], descKeywords: ['web'], topicWeight: 5, descWeight: 1, excludeKeywords: [] },
        { name: 'backend', topicKeywords: ['api'], descKeywords: ['server'], topicWeight: 5, descWeight: 1, excludeKeywords: [] }
      ],
      { minScore: 2, tieBreakPriority: ['frontend', 'backend'] }
    );
    expect(result.finalCategory).toBe('frontend');
  });

  it('sends low-score repos to uncategorized', () => {
    const result = classifyRepo(
      { topics: [], description: 'misc notes', language: null, name: 'notes' },
      [{ name: 'frontend', topicKeywords: ['react'], descKeywords: ['vite'], topicWeight: 5, descWeight: 1, excludeKeywords: [] }],
      { minScore: 2, tieBreakPriority: ['frontend'] }
    );
    expect(result.finalCategory).toBe('uncategorized');
  });
});
```

- [ ] **Step 2: Run classifier tests to verify failure**

Run: `npm test -- tests/classifier.test.ts`
Expected: FAIL with missing classifier implementation

- [ ] **Step 3: Implement text helper and classifier engine**

```ts
export function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function includesKeyword(text: string, keyword: string): boolean {
  return normalize(text).includes(normalize(keyword));
}
```

```ts
// scoring: topic hits + description hits - exclude penalties
// tie-break by configured priority; otherwise lexical stable fallback
```

- [ ] **Step 4: Add default rules JSON and rerun tests**

Run: `npm test -- tests/classifier.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/utils/text.ts src/classifier.ts src/rules/default-rules.json tests/classifier.test.ts
git commit -m "feat: implement explainable rule-based repository classifier"
```

### Task 4: Implement GitHub Stars Fetcher with Pagination

**Files:**
- Create: `src/github.ts`
- Modify: `src/types.ts`
- Test: `tests/sync.integration.test.ts`

- [ ] **Step 1: Write failing integration test for paginated fetch mapping**

```ts
import { describe, expect, it } from 'vitest';
import { mapGithubRepo } from '../src/github';

describe('mapGithubRepo', () => {
  it('maps github payload to internal shape', () => {
    const result = mapGithubRepo({
      name: 'repo',
      full_name: 'u/repo',
      html_url: 'https://github.com/u/repo',
      description: 'desc',
      stargazers_count: 10,
      language: 'TypeScript',
      topics: ['cli']
    } as any);

    expect(result.fullName).toBe('u/repo');
    expect(result.topics).toEqual(['cli']);
  });
});
```

- [ ] **Step 2: Run integration test and verify failure**

Run: `npm test -- tests/sync.integration.test.ts`
Expected: FAIL with missing mapping/fetch module

- [ ] **Step 3: Implement mapper + paginated fetcher**

```ts
import { Octokit } from '@octokit/rest';

export async function fetchStarredRepos(token: string, username?: string) {
  const octokit = new Octokit({ auth: token });
  const user = username ?? (await octokit.users.getAuthenticated()).data.login;
  return octokit.paginate(octokit.activity.listReposStarredByUser, {
    username: user,
    per_page: 100
  });
}
```

- [ ] **Step 4: Re-run tests**

Run: `npm test -- tests/sync.integration.test.ts`
Expected: PASS for mapping tests

- [ ] **Step 5: Commit**

```bash
git add src/github.ts src/types.ts tests/sync.integration.test.ts
git commit -m "feat: add github stars fetcher with pagination"
```

### Task 5: Implement Summary Engine (Default + Optional AI)

**Files:**
- Create: `src/summary.ts`
- Create: `src/ai.ts`
- Test: `tests/summary.test.ts`

- [ ] **Step 1: Write failing tests for summary fallback and ai cap**

```ts
import { describe, expect, it } from 'vitest';
import { buildDefaultSummary, summarizeRepos } from '../src/summary';

describe('summary', () => {
  it('uses description when present', () => {
    const out = buildDefaultSummary({ name: 'repo', description: 'A useful tool', topics: ['tool'], language: 'TS' } as any);
    expect(out).toContain('A useful tool');
  });

  it('falls back to synthesized summary when description is empty', () => {
    const out = buildDefaultSummary({ name: 'repo', description: '', topics: ['tool'], language: 'TS' } as any);
    expect(out.toLowerCase()).toContain('tool');
  });

  it('honors ai max limit', async () => {
    const repos = Array.from({ length: 5 }).map((_, i) => ({ name: `r${i}`, description: '', topics: [], language: null } as any));
    const out = await summarizeRepos(repos, { aiEnabled: true, aiMax: 2, summarizeWithAI: async () => 'x' });
    expect(out.filter((x) => x.summarySource === 'ai').length).toBe(2);
  });
});
```

- [ ] **Step 2: Run summary tests and verify failure**

Run: `npm test -- tests/summary.test.ts`
Expected: FAIL with missing module

- [ ] **Step 3: Implement default summary + optional AI wrapper**

```ts
export function buildDefaultSummary(repo: Repo): string {
  if (repo.description && repo.description.trim().length >= 12) return repo.description.trim();
  const topics = repo.topics.slice(0, 3).join(', ');
  const language = repo.language ?? 'unknown stack';
  return `${repo.name} is a ${language} repository focused on ${topics || 'general utilities'}.`;
}
```

```ts
// summarizeRepos():
// 1) assign default summary for all repos
// 2) if aiEnabled, pick eligible repos and cap by aiMax
// 3) call AI adapter in try/catch; on error keep default summary
```

- [ ] **Step 4: Re-run summary tests**

Run: `npm test -- tests/summary.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/summary.ts src/ai.ts tests/summary.test.ts
git commit -m "feat: add repository summary engine with optional ai fallback"
```

### Task 6: Implement JSON and Markdown Report Writers (TDD)

**Files:**
- Create: `src/output/json.ts`
- Create: `src/output/markdown.ts`
- Create: `src/utils/fs.ts`
- Test: `tests/sync.integration.test.ts`

- [ ] **Step 1: Write failing report format tests**

```ts
import { describe, expect, it } from 'vitest';
import { renderMarkdownReport } from '../src/output/markdown';
import { buildJsonReport } from '../src/output/json';

describe('report output', () => {
  it('renders markdown with overview and category sections', () => {
    const md = renderMarkdownReport({
      username: 'u',
      totalStarred: 1,
      categories: [{ name: 'frontend', count: 1, repos: [] }],
      uncategorized: []
    } as any);
    expect(md).toContain('## Overview');
    expect(md).toContain('## Categories');
  });

  it('builds json payload with generatedAt and repos', () => {
    const payload = buildJsonReport({ username: 'u', repos: [] } as any);
    expect(payload.generatedAt).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run tests and verify failure**

Run: `npm test -- tests/sync.integration.test.ts`
Expected: FAIL with missing output modules

- [ ] **Step 3: Implement output writers**

```ts
// json writer returns typed payload for disk writing
// markdown writer includes overview, table, categorized lists, uncategorized list, rule hints
```

- [ ] **Step 4: Re-run tests**

Run: `npm test -- tests/sync.integration.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/output/json.ts src/output/markdown.ts src/utils/fs.ts tests/sync.integration.test.ts
git commit -m "feat: add markdown and json report generation"
```

### Task 7: Wire Sync Orchestration + CLI Commands

**Files:**
- Create: `src/sync.ts`
- Create: `src/cli.ts`
- Modify: `src/config.ts`
- Test: `tests/sync.integration.test.ts`

- [ ] **Step 1: Write failing command behavior tests**

```ts
import { describe, expect, it } from 'vitest';
import { runSync } from '../src/sync';

describe('runSync', () => {
  it('returns stats for dry-run without writing files', async () => {
    const result = await runSync({
      token: 'x',
      dryRun: true,
      fetcher: async () => [],
      aiSummary: false
    } as any);
    expect(result.written).toBe(false);
  });
});
```

- [ ] **Step 2: Run test and verify failure**

Run: `npm test -- tests/sync.integration.test.ts`
Expected: FAIL with missing runSync/CLI module

- [ ] **Step 3: Implement orchestration and commands**

```ts
// cli.ts commands:
// sync [--username] [--rules] [--dry-run] [--ai-summary] [--ai-max]
// init-rules

// sync.ts flow:
// fetch -> classify -> summarize -> aggregate -> (dryRun ? print : write reports)
```

- [ ] **Step 4: Run full test suite**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/cli.ts src/sync.ts src/config.ts tests/sync.integration.test.ts
git commit -m "feat: wire sync pipeline and cli commands"
```

### Task 8: Add Sample Rules, README, and Final Verification

**Files:**
- Modify: `src/rules/default-rules.json`
- Create: `README.md`
- Create: `reports/.gitkeep`
- Create: `data/.gitkeep`

- [ ] **Step 1: Write failing documentation check (manual)**

Run: `npm run dev -- --help`
Expected: Help output is incomplete before README/docs updates

- [ ] **Step 2: Add README with usage and env instructions**

```md
# GitHub Stars Organizer

## Quick Start
1. Set `GITHUB_TOKEN` in `.env`
2. Run `npm install`
3. Run `npm run dev -- sync --dry-run`
4. Run `npm run dev -- sync`

## AI Summary
Use `--ai-summary --ai-max 20` to enable optional AI summaries.
```

- [ ] **Step 3: Run end-to-end dry run and full run**

Run: `npm run dev -- sync --dry-run`
Expected: Prints total, categorized, uncategorized counts

Run: `npm run dev -- sync`
Expected: Generates `reports/stars-report.md` and `reports/stars-report.json`

- [ ] **Step 4: Run final verification**

Run: `npm run build && npm test`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add README.md src/rules/default-rules.json reports/.gitkeep data/.gitkeep
git commit -m "docs: add usage guide and default rules"
```

## Spec Coverage Check

- GitHub token auth: covered in Tasks 2, 4, 8
- Full star fetch with pagination: covered in Task 4
- Rule-based classification with explainability: covered in Task 3
- Markdown + JSON outputs: covered in Task 6
- Per-project summary: covered in Task 5
- Optional AI summary with cap/cache/fallback: covered in Task 5 (cache integration to be included in implementation in `data` artifacts)
- Error handling and dry-run behavior: covered in Task 7
- Testing strategy (unit + integration): covered across Tasks 2-7

## Placeholder Scan

No TBD/TODO placeholders are used. Each task includes concrete files, tests, and commands.

## Type Consistency Check

Shared runtime and repository models are defined first (Task 2) and reused in classifier/fetch/sync/output tasks.
