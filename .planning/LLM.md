# LLM Integration Plan

## Provider

**Primary:** Anthropic Claude API (`claude-sonnet-4-6`)
**Fallback / Mock:** Deterministic mock response (env `LLM_MODE=mock`)

## Prompt Strategy

Use a single system prompt that demands JSON output. No tool use needed — direct structured JSON is cleaner for this scope.

### System Prompt
```
You are a meeting notes assistant. Extract structured data from meeting transcripts.
Return ONLY valid JSON matching this exact schema — no markdown, no explanation:

{
  "summary": "2-4 sentence overview of what was discussed and decided",
  "key_decisions": [
    { "text": "decision made", "source_quote": "exact quote from transcript if available" }
  ],
  "open_questions": ["unresolved question or topic"],
  "action_items": [
    {
      "task_description": "clear task description",
      "owner": "person's name or null if unclear",
      "due_date": "YYYY-MM-DD or null if not mentioned",
      "priority": "low|medium|high (infer from urgency/impact)",
      "source_quote": "exact quote from transcript or null"
    }
  ]
}

Rules:
- source_quote must be verbatim text from the transcript when present
- Infer priority: explicit deadlines/blockers = high, normal work = medium, nice-to-have = low
- If no action items exist, return empty array
- If no decisions exist, return empty array
```

### User Message
```
Transcript:
{raw_transcript}
```

## API Call

```typescript
const response = await anthropic.messages.create({
  model: 'claude-sonnet-4-6',
  max_tokens: 2048,
  system: SYSTEM_PROMPT,
  messages: [{ role: 'user', content: `Transcript:\n${transcript}` }],
});
```

## Validation Flow

1. Parse response text as JSON (`JSON.parse`)
2. Validate against `LLMOutputSchema` (Zod)
3. On validation failure: set `extraction_status = 'failed'`, store error
4. On success: upsert `ai_outputs`, insert `action_items`, set `extraction_status = 'completed'`

## Mock Mode

When `LLM_MODE=mock` (or `ANTHROPIC_API_KEY` not set):

```typescript
// services/llm.ts
export async function extractFromTranscript(transcript: string): Promise<LLMOutput> {
  if (process.env.LLM_MODE === 'mock' || !process.env.ANTHROPIC_API_KEY) {
    return getMockResponse(transcript);
  }
  return callAnthropicAPI(transcript);
}

function getMockResponse(transcript: string): LLMOutput {
  // Deterministic mock — extracts basic info from transcript text
  // so it's useful for testing without API costs
  return {
    summary: "Mock summary: This is a placeholder response. Set ANTHROPIC_API_KEY for real extraction.",
    key_decisions: [
      { text: "Use mock mode for testing", source_quote: null }
    ],
    open_questions: ["What would real AI extract from this transcript?"],
    action_items: [
      {
        task_description: "Configure ANTHROPIC_API_KEY for real extraction",
        owner: null,
        due_date: null,
        priority: "medium",
        source_quote: null,
      }
    ],
  };
}
```

## Error Handling

| Scenario | Behavior |
|----------|----------|
| API key missing, mock mode off | Set status=failed, error="No LLM provider configured" |
| API rate limit / network error | Set status=failed, error=message. User can re-trigger. |
| Response not valid JSON | Set status=failed, error="Invalid JSON from LLM" |
| JSON valid but schema mismatch | Set status=failed, error=Zod error message |
| Success | Set status=completed, save outputs |

## Async Execution

Extraction runs async after meeting creation returns. Simple `setImmediate` / `process.nextTick` is enough (no job queue needed at this scope). Frontend polls or re-fetches the meeting to check status.

Polling: frontend polls `GET /api/meetings/:id` every 2 seconds while `extraction_status === 'processing'`.
