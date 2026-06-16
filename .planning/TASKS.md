# Task Breakdown

## Phase 1: Backend Foundation (3-4 hrs)

- [ ] Init backend: `npm init`, TypeScript, Express, better-sqlite3, Zod, uuid, cors, dotenv
- [ ] DB setup: schema.sql, db.ts (init + pragma), migrations on startup
- [ ] Zod schemas: CreateMeeting, UpdateActionItem, LLMOutput
- [ ] Meetings router: POST/GET/GET:id/DELETE
- [ ] Action items router: PATCH/:id, DELETE/:id, GET (dashboard)
- [ ] POST /meetings/:id/extract route
- [ ] Error middleware: consistent JSON error responses
- [ ] Input validation middleware (Zod → 400 with details)

## Phase 2: LLM Service (2-3 hrs)

- [ ] `services/llm.ts`: mock mode + real Anthropic call
- [ ] Prompt engineering: system prompt, user message template
- [ ] Zod validation of LLM output
- [ ] `services/extraction.ts`: orchestrates DB updates around LLM call
- [ ] Async extraction trigger after meeting creation
- [ ] Error handling: set failed status, store error message

## Phase 3: Frontend Setup (1 hr)

- [ ] Vite + React + TypeScript scaffold
- [ ] Tailwind CSS setup
- [ ] React Router v6 setup
- [ ] TanStack Query setup
- [ ] API client (`api/client.ts`)
- [ ] Shared types (`types/index.ts`)
- [ ] Layout component with nav

## Phase 4: Frontend Pages (4-5 hrs)

- [ ] MeetingListPage: list, status badges, action item counts, empty state
- [ ] CreateMeetingPage: form, validation, submit, redirect
- [ ] MeetingDetailPage: summary, decisions, open questions
- [ ] Action items table with inline editing
- [ ] Extraction status polling (while processing)
- [ ] Regenerate button
- [ ] Delete meeting with confirm dialog
- [ ] ActionDashboardPage: all items, filters, overdue highlight

## Phase 5: Tests (1-2 hrs)

- [ ] `tests/llm-parser.test.ts`: valid output, missing fields, invalid JSON, extra fields
- [ ] `tests/action-items.test.ts`: status update, invalid status, PATCH non-existent

## Phase 6: Sample Transcripts + Polish (30 min)

- [ ] `sample-transcripts/sprint-planning.txt`
- [ ] `sample-transcripts/product-review.txt`
- [ ] `.env.example`
- [ ] Verify one-command setup works

## Phase 7: README (30 min)

- [ ] Architecture overview
- [ ] Setup instructions (backend + frontend)
- [ ] API overview table
- [ ] LLM mock mode documentation
- [ ] Assumptions and trade-offs
- [ ] What I'd improve with more time

## Key Risks

1. **LLM output parsing** — Zod validation catches bad output but model needs good prompting. Mitigate: test prompt against both sample transcripts in mock + real mode.
2. **Inline editing UX** — blur-to-save can be finnicky. Mitigate: show save indicator, handle focus carefully.
3. **SQLite async** — better-sqlite3 is sync but extraction is async. Keep extraction in setImmediate to avoid blocking request cycle.
