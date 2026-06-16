# AI Meeting Notes and Action Tracker

Full-stack app that converts meeting transcripts into structured summaries, decisions, open questions, and trackable action items.

## Architecture

```
┌─────────────────────┐       ┌──────────────────────────┐
│  React Frontend      │──────▶│  Express REST API         │
│  (Vite + TypeScript) │ fetch │  (Node.js + TypeScript)  │
│  Port 5173           │       │  Port 3001               │
└─────────────────────┘       └────────────┬─────────────┘
                                           │
                              ┌────────────▼─────────────┐
                              │  SQLite (better-sqlite3)  │
                              │  meetings.db              │
                              └────────────┬─────────────┘
                                           │
                              ┌────────────▼─────────────┐
                              │  LLM Service              │
                              │  Anthropic Claude API     │
                              │  (or mock mode)           │
                              └──────────────────────────┘
```

**Backend:** Express.js + TypeScript, Zod validation, UUID primary keys, SQLite via `better-sqlite3` (synchronous, zero-config).

**Frontend:** React + TypeScript, Vite, Tailwind CSS, React Router v6, TanStack Query for server state + polling.

**LLM:** Anthropic Claude (`claude-sonnet-4-6`) via structured JSON prompting. Zod validates all LLM output before saving. Mock mode available with no API key required.

## Setup

### Prerequisites

- Node.js 18+
- npm 9+

### One-Command Setup

```bash
# Clone and install both workspaces
npm run setup

# Start both backend and frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### Manual Setup

```bash
# Backend
cd backend
cp .env.example .env
# Edit .env — add ANTHROPIC_API_KEY or leave as mock mode
npm install
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

### Environment Variables

```bash
# backend/.env
PORT=3001
LLM_MODE=mock          # Set to "real" to use Anthropic API
ANTHROPIC_API_KEY=     # Required when LLM_MODE=real
```

LLM mock mode is the default — the app is fully functional without an API key. Mock responses include placeholder data explaining where real extraction would occur.

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/meetings` | Create meeting + trigger AI extraction |
| GET | `/api/meetings` | List all meetings |
| GET | `/api/meetings/:id` | Meeting detail (with AI output + action items) |
| DELETE | `/api/meetings/:id` | Delete meeting and all related data |
| POST | `/api/meetings/:id/extract` | Re-trigger AI extraction |
| GET | `/api/meetings/:id/action-items` | Action items for a meeting (filterable) |
| PATCH | `/api/action-items/:id` | Update action item (owner/due date/priority/status) |
| DELETE | `/api/action-items/:id` | Delete action item |
| GET | `/api/action-items` | All action items across meetings (dashboard, filterable) |

### Error Responses

All errors return `{ "error": "message", "details": [...] }` with appropriate HTTP status codes (400 for validation, 404 for not found, 500 for server errors).

## Sample Transcripts

Two sample transcripts are included in `sample-transcripts/`:

- `sprint-planning.txt` — Engineering sprint planning with multiple action items and decisions
- `product-review.txt` — Product review meeting with open questions and cross-team dependencies

Paste either into the Create Meeting form to see the extraction pipeline in action.

## Running Tests

```bash
cd backend
npm test
```

Tests cover:
- LLM output parsing and Zod validation (valid, missing fields, wrong types, extra fields)
- Action item CRUD (status updates, invalid transitions, non-existent IDs)

## Bonus Extension: Cross-Meeting Action Dashboard

Navigate to `/dashboard` to see all action items across all meetings in one view.

- Filter by owner, status, priority
- Checkbox to show only overdue items (past due date, not completed)
- Overdue items highlighted in red
- Click any row to navigate to the source meeting

## Assumptions

1. **No auth** — all data is accessible to all users. Documented as out-of-scope.
2. **Participants** — entered as free-text comma-separated names. No user accounts to link against.
3. **Date format** — all dates stored as `YYYY-MM-DD` strings. Timezone = local browser/server time.
4. **Extraction is async** — meeting creation returns immediately with `extraction_status: processing`. Frontend polls every 2 seconds until complete or failed.
5. **One AI output per meeting** — re-extraction replaces existing output and action items entirely (rather than versioning).
6. **Source quotes** — extracted verbatim from transcript when the model identifies them. If the model doesn't find a clear quote, `source_quote` is null. Users can see these as context but the field is not editable (it's a reference to the original text).
7. **Priority inference** — LLM infers priority from urgency language and deadlines. Users can override any priority in the UI.
8. **No file upload** — transcripts are pasted text only, as specified.

## Trade-offs

| Decision | What I chose | Alternative | Why |
|----------|-------------|-------------|-----|
| DB | SQLite | PostgreSQL | Zero-config, perfect for single-instance app and reviewer setup |
| State | TanStack Query | Redux / Zustand | Server state only, no complex client state to manage |
| Styling | Tailwind | CSS modules / styled-components | Fastest to iterate; functional over visual polish per spec |
| LLM output | Single JSON prompt | Tool use / function calling | Simpler, fewer tokens, easier to mock |
| Extraction async | `setImmediate` | Bull/BullMQ job queue | No Redis dependency, sufficient for this scale |
| Action item source quotes | Read-only | Editable | Source quotes are evidence from transcript, not user data |

## What I'd Improve with More Time

1. **Extraction accuracy** — few-shot examples in the system prompt (2-3 exemplar transcripts) significantly improve action item detection. Also: ask the model to return a confidence score per item.
2. **Streaming extraction** — stream the LLM response and update the UI incrementally instead of polling.
3. **Action item versioning** — track edit history so users can see what the AI originally extracted vs. what was changed.
4. **Search** — full-text search across transcripts and summaries using SQLite FTS5. Currently `LIKE` queries would work for basic keyword search.
5. **Export** — markdown export endpoint is a natural next extension (Extension A). Data is already structured.
6. **Real-time updates** — WebSocket or SSE instead of polling for extraction status.
7. **Participant autocomplete** — once meetings accumulate, suggest known participants from past meetings.
8. **Duplicate detection** — warn if a nearly identical transcript is submitted twice.

## Project Structure

```
pitchsense_assignment/
├── backend/
│   ├── src/
│   │   ├── db/
│   │   │   ├── schema.sql
│   │   │   └── db.ts
│   │   ├── routes/
│   │   │   ├── meetings.ts
│   │   │   └── action-items.ts
│   │   ├── services/
│   │   │   ├── llm.ts          # LLM call + mock mode
│   │   │   └── extraction.ts   # Orchestrates DB + LLM
│   │   ├── schemas/
│   │   │   └── index.ts        # Zod schemas
│   │   └── index.ts            # Express app + server
│   ├── tests/
│   │   ├── llm-parser.test.ts
│   │   └── action-items.test.ts
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.ts       # Typed fetch wrappers
│   │   ├── components/
│   │   │   ├── Layout.tsx
│   │   │   ├── StatusBadge.tsx
│   │   │   ├── ActionItemRow.tsx
│   │   │   └── ...
│   │   ├── pages/
│   │   │   ├── MeetingListPage.tsx
│   │   │   ├── CreateMeetingPage.tsx
│   │   │   ├── MeetingDetailPage.tsx
│   │   │   └── ActionDashboardPage.tsx
│   │   ├── types/
│   │   │   └── index.ts        # Shared TypeScript types
│   │   └── main.tsx
│   ├── package.json
│   └── tsconfig.json
├── sample-transcripts/
│   ├── sprint-planning.txt
│   └── product-review.txt
├── README.md
└── package.json                # Root: setup + dev scripts
```
