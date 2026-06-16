import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import meetingsRouter from './routes/meetings';
import actionItemsRouter from './routes/action-items';
import { getDb } from './db/db';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Routes
app.use('/api/meetings', meetingsRouter);
app.use('/api/action-items', actionItemsRouter);

// Meeting-scoped action items list
app.get('/api/meetings/:id/action-items', (req: Request, res: Response): void => {
  const db = getDb();
  const { id } = req.params;
  const { status, priority } = req.query;

  const meeting = db.prepare('SELECT id FROM meetings WHERE id = ?').get(id);
  if (!meeting) {
    res.status(404).json({ error: 'Meeting not found' });
    return;
  }

  let query = 'SELECT * FROM action_items WHERE meeting_id = ?';
  const params: unknown[] = [id];

  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }
  if (priority) {
    query += ' AND priority = ?';
    params.push(priority);
  }
  query += ' ORDER BY created_at ASC';

  const items = db.prepare(query).all(...params) as Record<string, unknown>[];
  res.json(
    items.map((row) => ({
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
    }))
  );
});

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', llm_mode: process.env.LLM_MODE ?? 'mock' });
});

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

// Init DB on startup
getDb();

app.listen(PORT, () => {
  const mode = process.env.LLM_MODE ?? 'mock';
  console.log(`Backend running on http://localhost:${PORT}`);
  console.log(`LLM mode: ${mode}${mode === 'mock' ? ' (set LLM_MODE=real + ANTHROPIC_API_KEY for real extraction)' : ''}`);
});

export default app;
