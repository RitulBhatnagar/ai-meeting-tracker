import { describe, it, expect } from 'vitest';
import { parseAndValidate } from '../src/services/llm';

const validOutput = {
  summary: 'Team agreed on sprint goals and assigned owners for all tasks.',
  key_decisions: [
    { text: 'Use PostgreSQL for production database', source_quote: 'Alice: We should go with Postgres, it handles our scale' },
    { text: 'Ship auth service by end of month' },
  ],
  open_questions: ['Who will handle the mobile push notifications?'],
  action_items: [
    {
      task_description: 'Set up staging environment',
      owner: 'Bob',
      due_date: '2024-06-20',
      priority: 'high' as const,
      source_quote: "Bob: I'll have staging ready by Thursday",
    },
    {
      task_description: 'Write API documentation',
      owner: null,
      due_date: null,
      priority: 'medium' as const,
      source_quote: null,
    },
  ],
};

describe('parseAndValidate', () => {
  it('parses valid JSON output', () => {
    const result = parseAndValidate(JSON.stringify(validOutput));
    expect(result.summary).toBe(validOutput.summary);
    expect(result.key_decisions).toHaveLength(2);
    expect(result.action_items).toHaveLength(2);
    expect(result.open_questions).toHaveLength(1);
  });

  it('strips markdown code fences before parsing', () => {
    const wrapped = '```json\n' + JSON.stringify(validOutput) + '\n```';
    const result = parseAndValidate(wrapped);
    expect(result.summary).toBe(validOutput.summary);
  });

  it('strips plain code fences before parsing', () => {
    const wrapped = '```\n' + JSON.stringify(validOutput) + '\n```';
    const result = parseAndValidate(wrapped);
    expect(result.summary).toBe(validOutput.summary);
  });

  it('throws on invalid JSON', () => {
    expect(() => parseAndValidate('not json at all')).toThrow(
      'LLM output is not valid JSON'
    );
  });

  it('throws when summary is missing', () => {
    const bad = { ...validOutput, summary: undefined };
    expect(() => parseAndValidate(JSON.stringify(bad))).toThrow(
      'LLM output failed schema validation'
    );
  });

  it('throws when action item priority is invalid enum value', () => {
    const bad = {
      ...validOutput,
      action_items: [
        { ...validOutput.action_items[0], priority: 'urgent' },
      ],
    };
    expect(() => parseAndValidate(JSON.stringify(bad))).toThrow(
      'LLM output failed schema validation'
    );
  });

  it('throws when key_decisions is not an array', () => {
    const bad = { ...validOutput, key_decisions: 'a string' };
    expect(() => parseAndValidate(JSON.stringify(bad))).toThrow(
      'LLM output failed schema validation'
    );
  });

  it('accepts empty arrays for decisions, questions, and action items', () => {
    const minimal = {
      summary: 'Quick sync, no decisions made.',
      key_decisions: [],
      open_questions: [],
      action_items: [],
    };
    const result = parseAndValidate(JSON.stringify(minimal));
    expect(result.key_decisions).toHaveLength(0);
    expect(result.action_items).toHaveLength(0);
  });

  it('accepts action items with null owner and due_date', () => {
    const withNulls = {
      ...validOutput,
      action_items: [
        {
          task_description: 'Follow up with design team',
          owner: null,
          due_date: null,
          priority: 'low',
          source_quote: null,
        },
      ],
    };
    const result = parseAndValidate(JSON.stringify(withNulls));
    expect(result.action_items[0].owner).toBeNull();
    expect(result.action_items[0].due_date).toBeNull();
  });
});
