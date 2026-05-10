# GitHub Stars Organizer

A TypeScript CLI for organizing GitHub starred repositories with:
- Rule-based primary classification
- Secondary (subcategory) classification
- Explainable scoring
- Markdown + JSON reports
- Optional AI summary fallback flow

## Features

- Fetch all starred repositories for a GitHub user
- Classify repos by `topics + description`
- Support Chinese and English keywords
- Resolve score conflicts with category priority
- Support secondary categories (e.g. `frontend/react`)
- Export human-readable Markdown report
- Export machine-readable JSON report
- Optional AI summaries for short/empty descriptions with safe fallback

## Project Structure

```text
src/
  cli.ts                # CLI entry
  sync.ts               # fetch -> classify -> summarize -> output
  github.ts             # GitHub API fetch + username resolve
  classifier.ts         # primary + secondary classification
  summary.ts            # default summary + optional AI path
  ai.ts                 # AI adapter placeholder
  output/
    markdown.ts         # Markdown report builder
    json.ts             # JSON report builder
  rules/
    default-rules.json  # default rule set
tests/
  *.test.ts             # unit/integration behavior tests
```

## Requirements

- Node.js 20+
- npm
- GitHub Personal Access Token (classic token is fine)

## Installation

```bash
npm install
```

## Configuration

Set environment variable:

```bash
# PowerShell
$env:GITHUB_TOKEN="<your_token>"
```

Or use `.env` tooling in your own workflow.

## Usage

### 1) Dry run (no files written)

```bash
npm run dev -- sync --dry-run
```

### 2) Generate reports

```bash
npm run dev -- sync
```

### 3) Specify target user

```bash
npm run dev -- sync --username <github_username>
```

### 4) Use custom rules

```bash
npm run dev -- sync --rules ./rules.custom.json
```

### 5) Create custom rule template

```bash
npm run dev -- init-rules --out ./rules.custom.json
```

### 6) Enable optional AI summary path

```bash
npm run dev -- sync --ai-summary --ai-max 20
```

## Commands

- `sync`
- `sync --username <name>`
- `sync --rules <path>`
- `sync --dry-run`
- `sync --ai-summary --ai-max <N>`
- `init-rules --out <path>`

## Output

Default output files:

- `reports/stars-report.md`
- `reports/stars-report.json`

Markdown report includes:
- Overview (total/categorized/uncategorized/coverage)
- Category table
- Repository list by category
- Category path (`primary/secondary` when present)
- Rule improvement hints

JSON report includes:
- `generatedAt`, `username`, `totalStarred`
- `categories`, `uncategorized`
- `summary` coverage stats
- Per-repo explainability fields:
  - `finalCategory`
  - `finalSubcategory`
  - `scoreBreakdown`
  - `subScoreBreakdown`
  - `matchedTopics`
  - `matchedDescKeywords`

## Rule Model

Each primary category rule supports:

- `name`
- `topicKeywords`
- `descKeywords`
- `topicWeight`
- `descWeight`
- `excludeKeywords`
- `priority`
- `subcategories` (optional)

Each subcategory supports:

- `name`
- `topicKeywords`
- `descKeywords`
- `priority`

Conflict resolution:
1. Highest primary score wins
2. Ties: higher primary `priority` wins
3. Remaining ties: global category order fallback
4. Secondary category is scored only within the selected primary category

## AI Summary Notes

- `--ai-summary` enables AI summary flow for short/empty descriptions
- `--ai-max` limits AI attempts per run
- On AI errors, the tool falls back to deterministic default summaries
- CLI shows `AI summaries: generated/attempted` for observability

Current status:
- `src/ai.ts` is a placeholder adapter and does not call a real provider yet
- Fallback behavior is active and safe by default

## Development

Build:

```bash
npm run build
```

Test:

```bash
npm test
```

## Troubleshooting

### `Missing GITHUB_TOKEN in environment`
Set `GITHUB_TOKEN` before running `sync`.

### GitHub API rate limit or auth issues
- Verify token validity and scopes
- Retry after rate limit window if needed

### AI summary returns 0 generated
Expected when AI adapter is not configured; default summaries are still produced.

## License

MIT (add/adjust as needed)
