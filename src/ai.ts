export async function summarizeWithAI(input: {
  name: string;
  description: string;
  topics: string[];
  language: string | null;
}): Promise<string> {
  void input;
  throw new Error('AI provider not configured in v0.1. Use default summary or add provider integration.');
}
