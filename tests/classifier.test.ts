import { describe, expect, it } from 'vitest';
import { classifyRepo } from '../src/classifier.js';

describe('classifyRepo', () => {
  it('prioritizes topic hits over description hits', () => {
    const result = classifyRepo(
      { topics: ['react', 'ui'], description: 'web component library' },
      [
        { name: 'frontend', topicKeywords: ['react'], descKeywords: ['web'], topicWeight: 5, descWeight: 1, excludeKeywords: [] },
        { name: 'backend', topicKeywords: ['api'], descKeywords: ['server'], topicWeight: 5, descWeight: 1, excludeKeywords: [] }
      ],
      { minScore: 2, tieBreakPriority: ['frontend', 'backend'] }
    );
    expect(result.finalCategory).toBe('frontend');
  });

  it('returns matched keywords only for final category', () => {
    const result = classifyRepo(
      { topics: ['react', 'api'], description: 'web api project' },
      [
        { name: 'frontend', topicKeywords: ['react'], descKeywords: ['web'], topicWeight: 5, descWeight: 2, excludeKeywords: [], priority: 20 },
        { name: 'backend', topicKeywords: ['api'], descKeywords: ['api'], topicWeight: 5, descWeight: 2, excludeKeywords: [], priority: 10 }
      ],
      { minScore: 1 }
    );
    expect(result.finalCategory).toBe('frontend');
    expect(result.matchedTopics).toEqual(['react']);
    expect(result.matchedDescKeywords).toEqual(['web']);
  });

  it('sends low-score repos to uncategorized', () => {
    const result = classifyRepo(
      { topics: [], description: 'misc notes' },
      [{ name: 'frontend', topicKeywords: ['react'], descKeywords: ['vite'], topicWeight: 5, descWeight: 1, excludeKeywords: [] }],
      { minScore: 2, tieBreakPriority: ['frontend'] }
    );
    expect(result.finalCategory).toBe('uncategorized');
  });

  it('matches chinese keywords in description', () => {
    const result = classifyRepo(
      { topics: [], description: '这是一个前端组件库，支持设计系统' },
      [
        { name: 'frontend', topicKeywords: ['react'], descKeywords: ['前端', '组件库'], topicWeight: 5, descWeight: 2, excludeKeywords: [] },
        { name: 'backend', topicKeywords: ['api'], descKeywords: ['服务端'], topicWeight: 5, descWeight: 2, excludeKeywords: [] }
      ],
      { minScore: 2 }
    );
    expect(result.finalCategory).toBe('frontend');
  });

  it('does not match unrelated chinese keyword', () => {
    const result = classifyRepo(
      { topics: [], description: '这是一个前端组件库，支持设计系统' },
      [
        { name: 'frontend', topicKeywords: ['react'], descKeywords: ['服务端'], topicWeight: 5, descWeight: 2, excludeKeywords: [] }
      ],
      { minScore: 1 }
    );
    expect(result.finalCategory).toBe('uncategorized');
  });

  it('uses rule priority to break ties before global tie list', () => {
    const result = classifyRepo(
      { topics: ['tooling'], description: '工程化开发工具' },
      [
        { name: 'devtools', topicKeywords: ['tooling'], descKeywords: ['工具'], topicWeight: 5, descWeight: 1, excludeKeywords: [], priority: 20 },
        { name: 'devops', topicKeywords: ['tooling'], descKeywords: ['工具'], topicWeight: 5, descWeight: 1, excludeKeywords: [], priority: 10 }
      ],
      { minScore: 1, tieBreakPriority: ['devops', 'devtools'] }
    );
    expect(result.finalCategory).toBe('devtools');
  });

  it('assigns frontend secondary category react', () => {
    const result = classifyRepo(
      { topics: ['react', 'frontend'], description: 'react component library' },
      [
        {
          name: 'frontend',
          topicKeywords: ['frontend'],
          descKeywords: ['frontend'],
          topicWeight: 5,
          descWeight: 2,
          excludeKeywords: [],
          subcategories: [
            { name: 'react', topicKeywords: ['react'], descKeywords: ['react'], priority: 20 },
            { name: 'vue', topicKeywords: ['vue'], descKeywords: ['vue'], priority: 10 }
          ]
        }
      ],
      { minScore: 1 }
    );
    expect(result.finalCategory).toBe('frontend');
    expect(result.finalSubcategory).toBe('react');
  });
});
