import { Command } from 'commander';
import { initRulesTemplate, runSync } from './sync.js';

const program = new Command();

program.name('stars-organizer').description('Organize GitHub starred repositories').version('0.1.0');

program
  .command('sync')
  .option('--username <name>')
  .option('--rules <path>')
  .option('--dry-run')
  .option('--ai-summary')
  .option('--ai-max <n>')
  .action(async (options) => {
    const token = process.env.GITHUB_TOKEN;
    if (!token) {
      console.error('Missing GITHUB_TOKEN in environment.');
      process.exitCode = 1;
      return;
    }

    const result = await runSync({
      token,
      username: options.username,
      rulesPath: options.rules,
      dryRun: Boolean(options.dryRun),
      aiSummary: Boolean(options.aiSummary),
      aiMax: options.aiMax ? Number(options.aiMax) : undefined
    });

    console.log(`User: ${result.username}`);
    console.log(`Total: ${result.total}`);
    console.log(`Uncategorized: ${result.uncategorized}`);
    if (options.aiSummary) {
      console.log(`AI summaries: ${result.aiGenerated}/${result.aiAttempted}`);
      if (result.aiAttempted > 0 && result.aiGenerated === 0) {
        console.warn('AI summary fallback in effect: generated 0 AI summaries, default summaries were used.');
      }
    }
    if (result.written) {
      console.log(`Markdown: ${result.outputMarkdownPath}`);
      console.log(`JSON: ${result.outputJsonPath}`);
    } else {
      console.log('Dry run complete. No files written.');
    }
  });

program
  .command('init-rules')
  .option('--out <path>')
  .action(async (options) => {
    const out = await initRulesTemplate(options.out);
    console.log(`Rules template created: ${out}`);
  });

await program.parseAsync(process.argv);
