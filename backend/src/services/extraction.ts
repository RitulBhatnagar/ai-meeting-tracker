import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/db';
import { extractFromTranscript } from './llm';

export async function runExtraction(meetingId: string): Promise<void> {
  const db = getDb();

  const meeting = db
    .prepare('SELECT * FROM meetings WHERE id = ?')
    .get(meetingId) as { raw_transcript: string } | undefined;

  if (!meeting) {
    return;
  }

  // Mark as processing
  db.prepare(
    `UPDATE meetings SET extraction_status = 'processing', extraction_error = NULL, updated_at = ? WHERE id = ?`
  ).run(new Date().toISOString(), meetingId);

  try {
    const output = await extractFromTranscript(meeting.raw_transcript);

    const now = new Date().toISOString();

    // Replace existing ai_output + action_items (re-extraction flow)
    const upsertOutput = db.transaction(() => {
      db.prepare('DELETE FROM ai_outputs WHERE meeting_id = ?').run(meetingId);
      db.prepare('DELETE FROM action_items WHERE meeting_id = ?').run(meetingId);

      db.prepare(
        `INSERT INTO ai_outputs (id, meeting_id, summary, key_decisions, open_questions, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        uuidv4(),
        meetingId,
        output.summary,
        JSON.stringify(output.key_decisions),
        JSON.stringify(output.open_questions),
        now
      );

      const insertItem = db.prepare(
        `INSERT INTO action_items (id, meeting_id, task_description, owner, due_date, priority, status, source_quote, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`
      );

      for (const item of output.action_items) {
        insertItem.run(
          uuidv4(),
          meetingId,
          item.task_description,
          item.owner ?? null,
          item.due_date ?? null,
          item.priority,
          item.source_quote ?? null,
          now,
          now
        );
      }

      db.prepare(
        `UPDATE meetings SET extraction_status = 'completed', extraction_error = NULL, updated_at = ? WHERE id = ?`
      ).run(now, meetingId);
    });

    upsertOutput();
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    db.prepare(
      `UPDATE meetings SET extraction_status = 'failed', extraction_error = ?, updated_at = ? WHERE id = ?`
    ).run(errorMsg, new Date().toISOString(), meetingId);
  }
}
