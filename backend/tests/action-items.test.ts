import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { v4 as uuidv4 } from 'uuid';
import app from '../src/index';
import { getDb, closeDb } from '../src/db/db';

// Use in-memory SQLite for tests by pointing to :memory: — we override the module
// by resetting the singleton before each test via closeDb + re-init

let meetingId: string;

beforeEach(() => {
  // Seed a meeting and one action item directly in DB
  const db = getDb();
  meetingId = uuidv4();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO meetings (id, title, date, participants, raw_transcript, extraction_status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'completed', ?, ?)`
  ).run(meetingId, 'Test Meeting', '2024-06-15', '["Alice"]', 'Test transcript', now, now);
});

afterAll(() => {
  closeDb();
});

describe('Action item status updates', () => {
  it('updates status to in-progress', async () => {
    const db = getDb();
    const itemId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO action_items (id, meeting_id, task_description, priority, status, created_at, updated_at)
       VALUES (?, ?, ?, 'medium', 'open', ?, ?)`
    ).run(itemId, meetingId, 'Write unit tests', now, now);

    const res = await request(app)
      .patch(`/api/action-items/${itemId}`)
      .send({ status: 'in-progress' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('in-progress');
    expect(res.body.id).toBe(itemId);
  });

  it('updates status to completed', async () => {
    const db = getDb();
    const itemId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO action_items (id, meeting_id, task_description, priority, status, created_at, updated_at)
       VALUES (?, ?, ?, 'high', 'in-progress', ?, ?)`
    ).run(itemId, meetingId, 'Deploy to staging', now, now);

    const res = await request(app)
      .patch(`/api/action-items/${itemId}`)
      .send({ status: 'completed' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('completed');
  });

  it('rejects invalid status value', async () => {
    const db = getDb();
    const itemId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO action_items (id, meeting_id, task_description, priority, status, created_at, updated_at)
       VALUES (?, ?, ?, 'low', 'open', ?, ?)`
    ).run(itemId, meetingId, 'Some task', now, now);

    const res = await request(app)
      .patch(`/api/action-items/${itemId}`)
      .send({ status: 'done' }); // invalid

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
  });

  it('returns 404 for non-existent action item', async () => {
    const res = await request(app)
      .patch(`/api/action-items/${uuidv4()}`)
      .send({ status: 'completed' });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Action item not found');
  });

  it('rejects PATCH with empty body', async () => {
    const res = await request(app)
      .patch(`/api/action-items/${uuidv4()}`)
      .send({});

    expect(res.status).toBe(400);
  });

  it('updates owner and due_date together', async () => {
    const db = getDb();
    const itemId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO action_items (id, meeting_id, task_description, priority, status, created_at, updated_at)
       VALUES (?, ?, ?, 'medium', 'open', ?, ?)`
    ).run(itemId, meetingId, 'Schedule kickoff', now, now);

    const res = await request(app)
      .patch(`/api/action-items/${itemId}`)
      .send({ owner: 'Charlie', due_date: '2024-07-01' });

    expect(res.status).toBe(200);
    expect(res.body.owner).toBe('Charlie');
    expect(res.body.due_date).toBe('2024-07-01');
  });

  it('can set owner to null', async () => {
    const db = getDb();
    const itemId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO action_items (id, meeting_id, task_description, owner, priority, status, created_at, updated_at)
       VALUES (?, ?, ?, 'Alice', 'low', 'open', ?, ?)`
    ).run(itemId, meetingId, 'Review docs', now, now);

    const res = await request(app)
      .patch(`/api/action-items/${itemId}`)
      .send({ owner: null });

    expect(res.status).toBe(200);
    expect(res.body.owner).toBeNull();
  });
});
