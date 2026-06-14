const normalizeCache = new Map<string, string>();

export function normalize(text: string): string {
  if (normalizeCache.has(text)) {
    return normalizeCache.get(text)!;
  }
  const normalized = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  normalizeCache.set(text, normalized);
  return normalized;
}

export function includesKeyword(text: string, keyword: string): boolean {
  if (!text || !keyword) return false;
  const normalizedText = normalize(text);
  const normalizedKeyword = normalize(keyword);
  if (!normalizedText || !normalizedKeyword) return false;
  return normalizedText.includes(normalizedKeyword);
}
