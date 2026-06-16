# Assignment: AI Meeting Notes and Action Tracker

## What We're Building

Full-stack app: paste meeting transcript → AI extracts summary, decisions, open questions, action items → user manages those action items.

## Stack Decisions

| Layer | Choice | Reason |
|-------|--------|--------|
| Backend runtime | Node.js + TypeScript | Required |
| Backend framework | Express.js | Minimal overhead, well-known |
| Database | SQLite via `better-sqlite3` | One-file, zero config, synchronous API |
| Validation | Zod | Required preference, works for both API input and LLM output |
| Frontend framework | React + TypeScript | Required preference |
| Frontend build | Vite | Fast dev, minimal config |
| Frontend styling | Tailwind CSS | Fast UI, no CSS files to manage |
| LLM | Anthropic Claude API | Real structured JSON output; mock mode via env var |
| Testing | Vitest | Works for both backend and frontend, fast |
| HTTP client (frontend) | fetch (native) | No extra dependency |

## Bonus Extension Chosen

**Extension B: Cross-Meeting Action Dashboard**

- Dashboard of all action items across all meetings
- Filter by owner, due date, status, priority
- Highlight overdue items
- Fits well with existing data model (no new tables needed)
- Tests frontend state management and data aggregation

## Monorepo Structure

```
pitchsense_assignment/
├── backend/
│   ├── src/
│   │   ├── db/           # SQLite setup, schema, migrations
│   │   ├── routes/       # Express route handlers
│   │   ├── services/     # Business logic (LLM, meetings, action items)
│   │   ├── schemas/      # Zod schemas for validation
│   │   └── index.ts      # App entrypoint
│   ├── tests/
│   │   ├── llm-parser.test.ts
│   │   └── action-items.test.ts
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/          # Typed fetch wrappers
│   │   ├── components/   # Reusable UI components
│   │   ├── pages/        # Route-level components
│   │   ├── types/        # Shared TypeScript types
│   │   └── main.tsx
│   ├── package.json
│   └── tsconfig.json
├── sample-transcripts/
│   ├── sprint-planning.txt
│   └── product-review.txt
├── README.md
└── .planning/
```

## Key Constraints Noted

- No auth required
- Mock LLM mode must be documented and clearly coded
- Editable AI outputs (not treat LLM as gospel)
- Source quotes for action items where possible
- One-command setup preferred
