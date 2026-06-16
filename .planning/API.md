# API Endpoints

Base URL: `http://localhost:3001/api`

All responses: `Content-Type: application/json`

Error shape:
```json
{ "error": "Human-readable message", "details": [...] }
```

---

## Meetings

### POST /api/meetings
Create meeting + trigger async AI extraction.

**Body:**
```json
{
  "title": "Sprint Planning Q3",
  "date": "2024-06-15",
  "participants": ["Alice", "Bob", "Charlie"],
  "raw_transcript": "Alice: Let's start with..."
}
```

**Response 201:**
```json
{
  "id": "uuid",
  "title": "Sprint Planning Q3",
  "date": "2024-06-15",
  "participants": ["Alice", "Bob", "Charlie"],
  "raw_transcript": "...",
  "extraction_status": "processing",
  "created_at": "...",
  "updated_at": "..."
}
```

---

### GET /api/meetings
List all meetings (sorted by date desc).

**Response 200:**
```json
[
  {
    "id": "uuid",
    "title": "Sprint Planning Q3",
    "date": "2024-06-15",
    "participants": ["Alice", "Bob"],
    "extraction_status": "completed",
    "action_item_count": 5,
    "created_at": "..."
  }
]
```

---

### GET /api/meetings/:id
Get meeting detail with AI output and action items.

**Response 200:**
```json
{
  "id": "uuid",
  "title": "Sprint Planning Q3",
  "date": "2024-06-15",
  "participants": ["Alice", "Bob"],
  "raw_transcript": "...",
  "extraction_status": "completed",
  "created_at": "...",
  "updated_at": "...",
  "ai_output": {
    "summary": "Team aligned on sprint goals...",
    "key_decisions": [
      { "text": "Use PostgreSQL for production", "source_quote": "Alice: We should go with Postgres" }
    ],
    "open_questions": ["Who owns the auth service migration?"],
    "created_at": "..."
  },
  "action_items": [
    {
      "id": "uuid",
      "task_description": "Set up staging environment",
      "owner": "Bob",
      "due_date": "2024-06-20",
      "priority": "high",
      "status": "open",
      "source_quote": "Bob: I'll have staging ready by Thursday",
      "created_at": "...",
      "updated_at": "..."
    }
  ]
}
```

---

### DELETE /api/meetings/:id
Delete meeting + all related data (cascade).

**Response 204:** (no body)

---

### POST /api/meetings/:id/extract
Re-trigger AI extraction (replaces existing ai_output and action_items).

**Response 200:**
```json
{ "extraction_status": "processing" }
```

---

## Action Items

### GET /api/meetings/:id/action-items
List action items for a specific meeting.

**Query params:** `?status=open&priority=high`

**Response 200:** array of ActionItem

---

### PATCH /api/action-items/:id
Update action item fields.

**Body (any subset):**
```json
{
  "owner": "Charlie",
  "due_date": "2024-06-25",
  "priority": "medium",
  "status": "in-progress",
  "task_description": "Updated description"
}
```

**Response 200:** updated ActionItem

---

### DELETE /api/action-items/:id
Delete a single action item.

**Response 204:** (no body)

---

## Dashboard (Bonus B)

### GET /api/action-items
All action items across all meetings.

**Query params:**
- `status=open|in-progress|completed`
- `priority=low|medium|high`
- `owner=Alice`
- `overdue=true` (due_date < today AND status != completed)
- `meeting_id=uuid`

**Response 200:**
```json
[
  {
    "id": "uuid",
    "meeting_id": "uuid",
    "meeting_title": "Sprint Planning Q3",  // joined
    "meeting_date": "2024-06-15",            // joined
    "task_description": "...",
    "owner": "Alice",
    "due_date": "2024-06-20",
    "priority": "high",
    "status": "open",
    "source_quote": "...",
    "is_overdue": true,
    "created_at": "...",
    "updated_at": "..."
  }
]
```

---

## Error Codes

| Status | When |
|--------|------|
| 400 | Validation failed (Zod errors in details) |
| 404 | Resource not found |
| 409 | Meeting already processing |
| 500 | Unexpected server error |
