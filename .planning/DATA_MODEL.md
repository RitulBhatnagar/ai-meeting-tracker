# Data Models

## SQLite Tables

### meetings
```sql
CREATE TABLE meetings (
  id TEXT PRIMARY KEY,                  -- UUID v4
  title TEXT NOT NULL,
  date TEXT NOT NULL,                   -- ISO date string
  participants TEXT NOT NULL,           -- JSON array: ["Alice", "Bob"]
  raw_transcript TEXT NOT NULL,
  extraction_status TEXT NOT NULL DEFAULT 'pending',  -- pending | processing | completed | failed
  extraction_error TEXT,               -- error message if failed
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

### ai_outputs
One row per meeting (regeneration replaces the row).
```sql
CREATE TABLE ai_outputs (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL UNIQUE,
  summary TEXT NOT NULL,
  key_decisions TEXT NOT NULL,          -- JSON: [{text, source_quote?}]
  open_questions TEXT NOT NULL,         -- JSON: string[]
  created_at TEXT NOT NULL,
  FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
);
```

### action_items
```sql
CREATE TABLE action_items (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL,
  task_description TEXT NOT NULL,
  owner TEXT,
  due_date TEXT,                        -- ISO date or null
  priority TEXT NOT NULL DEFAULT 'medium',  -- low | medium | high
  status TEXT NOT NULL DEFAULT 'open',  -- open | in-progress | completed
  source_quote TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
);
```

## TypeScript Types

```typescript
// Shared between frontend and backend (copy to both or use shared types dir)

export type ExtractionStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type Priority = 'low' | 'medium' | 'high';
export type ActionItemStatus = 'open' | 'in-progress' | 'completed';

export interface Meeting {
  id: string;
  title: string;
  date: string;
  participants: string[];
  raw_transcript: string;
  extraction_status: ExtractionStatus;
  extraction_error?: string;
  created_at: string;
  updated_at: string;
}

export interface Decision {
  text: string;
  source_quote?: string;
}

export interface AIOutput {
  id: string;
  meeting_id: string;
  summary: string;
  key_decisions: Decision[];
  open_questions: string[];
  created_at: string;
}

export interface ActionItem {
  id: string;
  meeting_id: string;
  task_description: string;
  owner: string | null;
  due_date: string | null;
  priority: Priority;
  status: ActionItemStatus;
  source_quote: string | null;
  created_at: string;
  updated_at: string;
}

// API response shapes
export interface MeetingListItem {
  id: string;
  title: string;
  date: string;
  participants: string[];
  extraction_status: ExtractionStatus;
  action_item_count: number;
  created_at: string;
}

export interface MeetingDetail extends Meeting {
  ai_output?: AIOutput;
  action_items: ActionItem[];
}
```

## Zod Schemas (backend)

```typescript
// Create meeting input
const CreateMeetingSchema = z.object({
  title: z.string().min(1).max(200),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  participants: z.array(z.string().min(1)).min(1),
  raw_transcript: z.string().min(10),
});

// Update action item input
const UpdateActionItemSchema = z.object({
  owner: z.string().nullable().optional(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  status: z.enum(['open', 'in-progress', 'completed']).optional(),
  task_description: z.string().min(1).optional(),
}).refine(obj => Object.keys(obj).length > 0, 'At least one field required');

// LLM output validation schema
const LLMOutputSchema = z.object({
  summary: z.string().min(1),
  key_decisions: z.array(z.object({
    text: z.string().min(1),
    source_quote: z.string().optional(),
  })),
  open_questions: z.array(z.string().min(1)),
  action_items: z.array(z.object({
    task_description: z.string().min(1),
    owner: z.string().nullable(),
    due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    priority: z.enum(['low', 'medium', 'high']),
    source_quote: z.string().nullable(),
  })),
});
```
