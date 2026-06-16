import { Router, Request, Response } from 'express';
import { getDb } from '../db/db';
import { validate, validateQuery } from '../middleware/validate';
import { UpdateActionItemSchema, ActionItemFiltersSchema } from '../schemas';

const router = Router();

// GET /api/action-items — all action items across meetings (dashboard)
router.get('/', validateQuery(ActionItemFiltersSchema), (req: Request, res: Response): void => {
  const db = getDb();
  const { status, priority, owner, overdue, meeting_id } = req.query as Record<string, string | undefined>;

  let query = `
    SELECT
      ai.id, ai.meeting_id, ai.task_description, ai.owner, ai.due_date,
      ai.priority, ai.status, ai.source_quote, ai.created_at, ai.updated_at,
      m.title as meeting_title, m.date as meeting_date
    FROM action_items ai
    JOIN meetings m ON m.id = ai.meeting_id
    WHERE 1=1
  `;
  const params: unknown[] = [];

  if (status) {
    query += ' AND ai.status = ?';
    params.push(status);
  }
  if (priority) {
    query += ' AND ai.priority = ?';
    params.push(priority);
  }
  if (owner) {
    query += ' AND ai.owner LIKE ?';
    params.push(`%${owner}%`);
  }
  if (meeting_id) {
    query += ' AND ai.meeting_id = ?';
    params.push(meeting_id);
  }
  if (overdue === 'true') {
    const today = new Date().toISOString().slice(0, 10);
    query += ` AND ai.due_date IS NOT NULL AND ai.due_date < ? AND ai.status != 'completed'`;
    params.push(today);
  }

  query += ' ORDER BY ai.due_date ASC NULLS LAST, ai.priority DESC, ai.created_at DESC';

  const rows = db.prepare(query).all(...params) as Record<string, unknown>[];
  const today = new Date().toISOString().slice(0, 10);

  res.json(
    rows.map((row) => ({
      id: row.id,
      meeting_id: row.meeting_id,
      meeting_title: row.meeting_title,
      meeting_date: row.meeting_date,
      task_description: row.task_description,
      owner: row.owner ?? null,
      due_date: row.due_date ?? null,
      priority: row.priority,
      status: row.status,
      source_quote: row.source_quote ?? null,
      is_overdue:
        row.due_date != null &&
        (row.due_date as string) < today &&
        row.status !== 'completed',
      created_at: row.created_at,
      updated_at: row.updated_at,
    }))
  );
});

// PATCH /api/action-items/:id
router.patch('/:id', validate(UpdateActionItemSchema), (req: Request, res: Response): void => {
  const db = getDb();
  const { id } = req.params;

  const existing = db
    .prepare('SELECT * FROM action_items WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Action item not found' });
    return;
  }

  const updates = req.body as Record<string, unknown>;
  const now = new Date().toISOString();

  const setClauses = Object.keys(updates)
    .map((key) => `${key} = ?`)
    .join(', ');
  const values = Object.values(updates);

  db.prepare(`UPDATE action_items SET ${setClauses}, updated_at = ? WHERE id = ?`).run(
    ...values,
    now,
    id
  );

  const updated = db
    .prepare('SELECT * FROM action_items WHERE id = ?')
    .get(id) as Record<string, unknown>;

  res.json(formatActionItem(updated));
});

// DELETE /api/action-items/:id
router.delete('/:id', (req: Request, res: Response): void => {
  const db = getDb();
  const { id } = req.params;

  const existing = db
    .prepare('SELECT id FROM action_items WHERE id = ?')
    .get(id);

  if (!existing) {
    res.status(404).json({ error: 'Action item not found' });
    return;
  }

  db.prepare('DELETE FROM action_items WHERE id = ?').run(id);
  res.status(204).send();
});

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
