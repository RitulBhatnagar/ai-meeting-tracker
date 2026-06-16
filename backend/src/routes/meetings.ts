import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/db';
import { runExtraction } from '../services/extraction';
import { validate } from '../middleware/validate';
import { CreateMeetingSchema } from '../schemas';

const router = Router();

// POST /api/meetings
router.post('/', validate(CreateMeetingSchema), async (req: Request, res: Response): Promise<void> => {
  const db = getDb();
  const { title, date, participants, raw_transcript } = req.body;
  const id = uuidv4();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO meetings (id, title, date, participants, raw_transcript, extraction_status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`
  ).run(id, title, date, JSON.stringify(participants), raw_transcript, now, now);

  const meeting = db.prepare('SELECT * FROM meetings WHERE id = ?').get(id) as Record<string, unknown>;
  const response = formatMeeting(meeting);

  res.status(201).json(response);

  // Trigger extraction async — does not block the response
  setImmediate(() => {
    runExtraction(id).catch((err) => {
      console.error(`Extraction failed for meeting ${id}:`, err);
    });
  });
});

// GET /api/meetings
router.get('/', (_req: Request, res: Response): void => {
  const db = getDb();

  const rows = db.prepare(`
    SELECT
      m.id, m.title, m.date, m.participants, m.extraction_status, m.created_at,
      COUNT(ai.id) as action_item_count
    FROM meetings m
    LEFT JOIN action_items ai ON ai.meeting_id = m.id
    GROUP BY m.id
    ORDER BY m.date DESC, m.created_at DESC
  `).all() as Record<string, unknown>[];

  res.json(
    rows.map((row) => ({
      id: row.id,
      title: row.title,
      date: row.date,
      participants: JSON.parse(row.participants as string),
      extraction_status: row.extraction_status,
      action_item_count: Number(row.action_item_count),
      created_at: row.created_at,
    }))
  );
});

// GET /api/meetings/:id
router.get('/:id', (req: Request, res: Response): void => {
  const db = getDb();
  const { id } = req.params;

  const meeting = db.prepare('SELECT * FROM meetings WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!meeting) {
    res.status(404).json({ error: 'Meeting not found' });
    return;
  }

  const aiOutput = db
    .prepare('SELECT * FROM ai_outputs WHERE meeting_id = ?')
    .get(id) as Record<string, unknown> | undefined;

  const actionItems = db
    .prepare('SELECT * FROM action_items WHERE meeting_id = ? ORDER BY created_at ASC')
    .all(id) as Record<string, unknown>[];

  res.json({
    ...formatMeeting(meeting),
    ai_output: aiOutput
      ? {
          id: aiOutput.id,
          meeting_id: aiOutput.meeting_id,
          summary: aiOutput.summary,
          key_decisions: JSON.parse(aiOutput.key_decisions as string),
          open_questions: JSON.parse(aiOutput.open_questions as string),
          created_at: aiOutput.created_at,
        }
      : null,
    action_items: actionItems.map(formatActionItem),
  });
});

// DELETE /api/meetings/:id
router.delete('/:id', (req: Request, res: Response): void => {
  const db = getDb();
  const { id } = req.params;

  const existing = db.prepare('SELECT id FROM meetings WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ error: 'Meeting not found' });
    return;
  }

  db.prepare('DELETE FROM meetings WHERE id = ?').run(id);
  res.status(204).send();
});

// POST /api/meetings/:id/extract
router.post('/:id/extract', async (req: Request, res: Response): Promise<void> => {
  const db = getDb();
  const { id } = req.params;

  const meeting = db.prepare('SELECT id, extraction_status FROM meetings WHERE id = ?').get(id) as
    | { id: string; extraction_status: string }
    | undefined;

  if (!meeting) {
    res.status(404).json({ error: 'Meeting not found' });
    return;
  }

  if (meeting.extraction_status === 'processing') {
    res.status(409).json({ error: 'Extraction already in progress' });
    return;
  }

  res.json({ extraction_status: 'processing' });

  setImmediate(() => {
    runExtraction(id).catch((err) => {
      console.error(`Re-extraction failed for meeting ${id}:`, err);
    });
  });
});

function formatMeeting(row: Record<string, unknown>) {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    participants: JSON.parse(row.participants as string),
    raw_transcript: row.raw_transcript,
    extraction_status: row.extraction_status,
    extraction_error: row.extraction_error ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function formatActionItem(row: Record<string, unknown>) {
  return {
    id: row.id,
    meeting_id: row.meeting_id,
    task_description: row.task_description,
    owner: row.owner ?? null,
    due_date: row.due_date ?? null,
    priority: row.priority,
    status: row.status,
    source_quote: row.source_quote ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export default router;
