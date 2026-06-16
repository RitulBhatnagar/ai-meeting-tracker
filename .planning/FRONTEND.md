# Frontend Plan

## Routing (React Router v6)

```
/                     → MeetingListPage
/meetings/new         → CreateMeetingPage
/meetings/:id         → MeetingDetailPage
/dashboard            → ActionDashboardPage (Bonus B)
```

## Pages

### MeetingListPage (`/`)
- Header with "New Meeting" button
- Table/card list: title, date, participants count, extraction status badge, action item count
- Status badges: pending=gray, processing=yellow (spinner), completed=green, failed=red
- Click row → navigate to detail
- Empty state: "No meetings yet. Create your first one."

### CreateMeetingPage (`/meetings/new`)
- Form fields: Title, Date, Participants (comma-separated input → string array), Transcript (textarea, large)
- Client-side validation via controlled form
- On submit: POST /api/meetings → redirect to detail page (extraction shows as processing)
- Error state for API failures

### MeetingDetailPage (`/meetings/:id`)
Layout:
```
[Back to meetings]         [Regenerate AI] [Delete Meeting]

Meeting Title
Date | Participants

[Status: processing... / completed / failed]

── Summary ──────────────────────────────────
{summary text}

── Key Decisions ────────────────────────────
• Decision text               "source quote"
• ...

── Open Questions ───────────────────────────
• Question 1
• ...

── Action Items ─────────────────────────────
[Filter: All / Open / In-Progress / Completed]  [Filter: All / High / Medium / Low]

┌──────────────────────────────────────────────────────────────┐
│ Task description       │ Owner  │ Due Date │ Priority │ Status │
├──────────────────────────────────────────────────────────────┤
│ [editable inline]      │ [edit] │ [edit]   │ [edit]   │ [edit] │
└──────────────────────────────────────────────────────────────┘
```

- While extraction_status = 'processing': show spinner, poll every 2s
- If failed: show error + "Regenerate" button
- Action items: inline editable (click field → input/select appears → blur saves)
- PATCH on blur, optimistic update

### ActionDashboardPage (`/dashboard`) — Bonus B
- "All Action Items" header
- Filter bar: Owner (text), Status (select), Priority (select), Overdue only (checkbox)
- Table: Task | Meeting | Owner | Due Date | Priority | Status
- Overdue rows: highlighted red/orange background
- Sort by due date by default

## Components

```
components/
├── Layout.tsx              # Nav + main wrapper
├── StatusBadge.tsx         # ExtractionStatus colored badge
├── ActionItemRow.tsx       # Inline-editable table row
├── ActionItemFilters.tsx   # Filter dropdowns/inputs
├── LoadingSpinner.tsx
├── ErrorMessage.tsx
├── ConfirmDialog.tsx       # For delete confirmation
└── MeetingCard.tsx         # Card for meeting list
```

## API Layer

```typescript
// api/client.ts — typed fetch wrappers

export const api = {
  meetings: {
    list: (): Promise<MeetingListItem[]> => ...,
    get: (id: string): Promise<MeetingDetail> => ...,
    create: (data: CreateMeetingInput): Promise<Meeting> => ...,
    delete: (id: string): Promise<void> => ...,
    reExtract: (id: string): Promise<void> => ...,
  },
  actionItems: {
    update: (id: string, data: UpdateActionItemInput): Promise<ActionItem> => ...,
    delete: (id: string): Promise<void> => ...,
    listAll: (filters?: ActionItemFilters): Promise<DashboardActionItem[]> => ...,
  },
};
```

## State Management

No Redux/Zustand — React Query (TanStack Query) for server state:
- Handles caching, refetch, polling (for extraction status)
- Use `refetchInterval` on meeting detail while status = 'processing'
- Mutations with optimistic updates for action item edits

## UI Polish

- Tailwind CSS for all styling
- Loading states: skeleton loaders on list, spinner on detail
- Error boundaries per page
- Toast notifications for save success/failure (simple inline, no library needed)
