import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

interface FormState {
  title: string;
  date: string;
  participants: string;
  raw_transcript: string;
}

interface FieldErrors {
  title?: string;
  date?: string;
  participants?: string;
  raw_transcript?: string;
}

export function CreateMeetingPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>({
    title: '',
    date: new Date().toISOString().slice(0, 10),
    participants: '',
    raw_transcript: '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});

  const mutation = useMutation({
    mutationFn: api.meetings.create,
    onSuccess: (meeting) => {
      qc.invalidateQueries({ queryKey: ['meetings'] });
      navigate(`/meetings/${meeting.id}`);
    },
  });

  function validate(): boolean {
    const e: FieldErrors = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.date) e.date = 'Date is required';
    const parts = form.participants
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) e.participants = 'At least one participant required';
    if (form.raw_transcript.trim().length < 10)
      e.raw_transcript = 'Transcript is too short (min 10 characters)';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    const participants = form.participants
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    mutation.mutate({
      title: form.title.trim(),
      date: form.date,
      participants,
      raw_transcript: form.raw_transcript.trim(),
    });
  }

  function field(label: string, error?: string, children?: React.ReactNode) {
    return (
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        {children}
        {error && <p className="text-red-600 text-xs mt-1">{error}</p>}
      </div>
    );
  }

  const inputClass = (err?: string) =>
    `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
      err ? 'border-red-400' : 'border-gray-300'
    }`;

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-2 mb-6">
        <Link to="/" className="text-gray-500 hover:text-gray-700 text-sm">
          ← Back to meetings
        </Link>
      </div>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">New Meeting</h1>

      {mutation.error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm mb-4">
          {(mutation.error as Error).message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border p-6 space-y-5">
        {field(
          'Title',
          errors.title,
          <input
            className={inputClass(errors.title)}
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="e.g. Sprint Planning Q3"
          />
        )}

        {field(
          'Date',
          errors.date,
          <input
            type="date"
            className={inputClass(errors.date)}
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
        )}

        {field(
          'Participants (comma-separated)',
          errors.participants,
          <input
            className={inputClass(errors.participants)}
            value={form.participants}
            onChange={(e) => setForm((f) => ({ ...f, participants: e.target.value }))}
            placeholder="Alice, Bob, Charlie"
          />
        )}

        {field(
          'Meeting Transcript',
          errors.raw_transcript,
          <textarea
            className={`${inputClass(errors.raw_transcript)} min-h-64 font-mono text-xs`}
            value={form.raw_transcript}
            onChange={(e) => setForm((f) => ({ ...f, raw_transcript: e.target.value }))}
            placeholder="Paste your meeting transcript here..."
          />
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {mutation.isPending ? 'Creating...' : 'Create & Extract'}
          </button>
          <Link
            to="/"
            className="px-5 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
