import { describe, expect, it } from 'vitest';
import { resolveRuntimeConfig } from '../src/config.js';
import { mapGithubRepo } from '../src/github.js';
import { renderMarkdownReport } from '../src/output/markdown.js';
import { buildJsonReport } from '../src/output/json.js';

describe('config', () => {
  it('uses defaults', () => {
    const result = resolveRuntimeConfig({ token: 'x', aiSummary: false });
    expect(result.outputMarkdownPath).toContain('reports');
    expect(result.aiMax).toBe(0);
  });
});

describe('mapGithubRepo', () => {
  it('maps payload', () => {
    const result = mapGithubRepo({
      name: 'repo',
      full_name: 'u/repo',
      html_url: 'https://github.com/u/repo',
      description: 'desc',
      stargazers_count: 10,
      language: 'TypeScript',
      topics: ['cli']
    });
    expect(result.fullName).toBe('u/repo');
  });
});

describe('report output', () => {
  it('renders markdown sections', () => {
    const md = renderMarkdownReport({ username: 'u', repos: [] });
    expect(md).toContain('## Overview');
    expect(md).toContain('## Categories');
  });

  it('builds json payload', () => {
    const payload = buildJsonReport({ username: 'u', repos: [] });
    expect(payload.generatedAt).toBeTruthy();
  });
});
