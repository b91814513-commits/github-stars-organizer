import path from 'node:path';
import { RuntimeConfig, RuntimeInput } from './types.js';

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
