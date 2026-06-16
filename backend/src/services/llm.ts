import { LLMOutput, LLMOutputSchema } from '../schemas';

// ─────────────────────────────────────────────────────────────────
// This is the single integration point for the LLM provider.
// To swap providers: replace callAnthropicAPI() below.
// To run without an API key: set LLM_MODE=mock in .env
// ─────────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are a meeting notes assistant. Extract structured data from meeting transcripts.
Return ONLY valid JSON matching this exact schema — no markdown, no code fences, no explanation:

{
  "summary": "2-4 sentence overview of what was discussed and decided",
  "key_decisions": [
    { "text": "decision made", "source_quote": "exact verbatim quote from transcript or null" }
  ],
  "open_questions": ["unresolved question or topic left open"],
  "action_items": [
    {
      "task_description": "clear task description",
      "owner": "person's name or null if unclear",
      "due_date": "YYYY-MM-DD or null if not mentioned",
      "priority": "low|medium|high",
      "source_quote": "exact verbatim quote from transcript or null"
    }
  ]
}

Rules:
- source_quote must be verbatim text copied from the transcript, or null
- Infer priority: explicit deadlines/blockers/critical = high, normal work = medium, nice-to-have = low
- If no action items exist return empty array
- If no decisions exist return empty array
- If no open questions exist return empty array`;

export async function extractFromTranscript(transcript: string): Promise<LLMOutput> {
  const useMock = process.env.LLM_MODE === 'mock';

  if (useMock) {
    return getMockResponse();
  }

  if (process.env.OPENAI_API_KEY) {
    return callOpenAIAPI(transcript);
  }

  if (process.env.ANTHROPIC_API_KEY) {
    return callAnthropicAPI(transcript);
  }

  // No provider configured — fall back to mock
  return getMockResponse();
}

// ─── OpenAI call ─────────────────────────────────────────────────

async function callOpenAIAPI(transcript: string): Promise<LLMOutput> {
  const OpenAI = (await import('openai')).default;
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    max_tokens: 2048,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Transcript:\n${transcript}` },
    ],
    response_format: { type: 'json_object' },
  });

  const text = response.choices[0]?.message?.content;
  if (!text) throw new Error('OpenAI returned no content');

  return parseAndValidate(text);
}

// ─── Anthropic call ───────────────────────────────────────────────

async function callAnthropicAPI(transcript: string): Promise<LLMOutput> {
  const Anthropic = (await import('@anthropic-ai/sdk')).default;
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2048,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Transcript:\n${transcript}`,
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('LLM returned no text content');
  }

  return parseAndValidate(textBlock.text);
}

// ─── Mock mode ───────────────────────────────────────────────────
// Returns a deterministic placeholder response.
// Code structure mirrors callAnthropicAPI so a reviewer can see
// exactly where the real provider call would go.

function getMockResponse(): LLMOutput {
  return {
    summary:
      'Mock extraction: This is a placeholder response generated because LLM_MODE=mock or no ANTHROPIC_API_KEY is set. Set ANTHROPIC_API_KEY and LLM_MODE=real in backend/.env to enable real AI extraction.',
    key_decisions: [
      {
        text: 'Use mock mode for development and testing without API costs',
        source_quote: null,
      },
    ],
    open_questions: [
      'What would the real AI extract from this specific transcript?',
    ],
    action_items: [
      {
        task_description:
          'Configure ANTHROPIC_API_KEY in backend/.env to enable real AI extraction',
        owner: null,
        due_date: null,
        priority: 'medium',
        source_quote: null,
      },
    ],
  };
}

// ─── Output validation ───────────────────────────────────────────

export function parseAndValidate(rawText: string): LLMOutput {
  let parsed: unknown;
  try {
    // Strip markdown code fences if the model wraps output despite instructions
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/, '')
      .trim();
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(`LLM output is not valid JSON: ${rawText.slice(0, 200)}`);
  }

  const result = LLMOutputSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `LLM output failed schema validation: ${result.error.message}`
    );
  }

  return result.data;
}
