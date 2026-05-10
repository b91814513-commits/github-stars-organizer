export interface Repo {
  name: string;
  fullName: string;
  url: string;
  description: string;
  topics: string[];
  language: string | null;
  stars: number;
}

export interface SubcategoryRule {
  name: string;
  topicKeywords: string[];
  descKeywords: string[];
  priority?: number;
}

export interface Rule {
  name: string;
  topicKeywords: string[];
  descKeywords: string[];
  topicWeight: number;
  descWeight: number;
  excludeKeywords: string[];
  priority?: number;
  subcategories?: SubcategoryRule[];
}

export interface ClassificationResult {
  finalCategory: string;
  finalSubcategory: string | null;
  scoreBreakdown: Record<string, number>;
  subScoreBreakdown: Record<string, number>;
  matchedTopics: string[];
  matchedDescKeywords: string[];
}

export interface RepoWithClassification extends Repo, ClassificationResult {
  summary: string;
  summarySource: 'default' | 'ai';
}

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
