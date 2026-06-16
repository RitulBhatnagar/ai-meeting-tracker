import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { ActionItemRow } from '../components/ActionItemRow';
import type { ActionItem, ActionItemStatus, Priority } from '../types';

export function MeetingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<ActionItemStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');

  const { data: meeting, isLoading, error } = useQuery({
    queryKey: ['meeting', id],
    queryFn: () => api.meetings.get(id!),
    refetchInterval: (query) => {
      const status = query.state.data?.extraction_status;
      return status === 'processing' || status === 'pending' ? 2000 : false;
    },
  });

  const deleteMeetingMutation = useMutation({
    mutationFn: () => api.meetings.delete(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['meetings'] });
      navigate('/');
    },
  });

  const reExtractMutation = useMutation({
    mutationFn: () => api.meetings.reExtract(id!),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meeting', id] }),
  });

  const updateItemMutation = useMutation({
    mutationFn: ({ itemId, patch }: { itemId: string; patch: Partial<ActionItem> }) =>
      api.actionItems.update(itemId, patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meeting', id] }),
  });

  const deleteItemMutation = useMutation({
    mutationFn: (itemId: string) => api.actionItems.delete(itemId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meeting', id] }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error || !meeting) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        {error ? (error as Error).message : 'Meeting not found'}
      </div>
    );
  }

  const filteredItems = (meeting.action_items ?? []).filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
    return true;
  });

  const isExtracting = meeting.extraction_status === 'processing' || meeting.extraction_status === 'pending';

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <Link to="/" className="text-gray-500 hover:text-gray-700 text-sm">
            ← Back to meetings
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-2">{meeting.title}</h1>
          <p className="text-gray-500 text-sm mt-1">
            {meeting.date} · {meeting.participants.join(', ')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={meeting.extraction_status} />
          <button
            onClick={() => reExtractMutation.mutate()}
            disabled={reExtractMutation.isPending || isExtracting}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            {reExtractMutation.isPending ? 'Starting...' : 'Re-extract'}
          </button>
          <button
            onClick={() => {
              if (window.confirm(`Delete "${meeting.title}" and all its data?`))
                deleteMeetingMutation.mutate();
            }}
            className="px-3 py-1.5 text-sm border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Extraction error */}
      {meeting.extraction_status === 'failed' && meeting.extraction_error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm mb-4">
          Extraction failed: {meeting.extraction_error}
        </div>
      )}

      {/* Extracting state */}
      {isExtracting && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-800 text-sm mb-4 flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          AI is analyzing the transcript... this usually takes 5-15 seconds.
        </div>
      )}

      {/* AI Output */}
      {meeting.ai_output && (
        <div className="space-y-4 mb-6">
          {/* Summary */}
          <div className="bg-white rounded-xl shadow-sm border p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">Summary</h2>
            <p className="text-gray-800 leading-relaxed">{meeting.ai_output.summary}</p>
          </div>

          {/* Decisions */}
          {meeting.ai_output.key_decisions.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border p-5">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Key Decisions</h2>
              <ul className="space-y-2">
                {meeting.ai_output.key_decisions.map((d, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-indigo-500 mt-0.5">•</span>
                    <div>
                      <p className="text-gray-800 text-sm">{d.text}</p>
                      {d.source_quote && (
                        <p className="text-xs text-gray-400 italic mt-0.5">"{d.source_quote}"</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Open Questions */}
          {meeting.ai_output.open_questions.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border p-5">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Open Questions</h2>
              <ul className="space-y-1">
                {meeting.ai_output.open_questions.map((q, i) => (
                  <li key={i} className="text-sm text-gray-700 flex gap-2">
                    <span className="text-amber-500 mt-0.5">?</span>
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Action Items */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Action Items
            {meeting.action_items.length > 0 && (
              <span className="ml-2 text-indigo-600">{meeting.action_items.length}</span>
            )}
          </h2>
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ActionItemStatus | 'all')}
              className="text-xs border rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as Priority | 'all')}
              className="text-xs border rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <option value="all">All Priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        {meeting.action_items.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-sm">
            {isExtracting ? 'Waiting for extraction...' : 'No action items extracted yet.'}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-sm">No items match current filters.</div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Task</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Owner</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Due Date</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Priority</th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => (
                <ActionItemRow
                  key={item.id}
                  item={item}
                  onUpdate={(itemId, patch) => updateItemMutation.mutate({ itemId, patch })}
                  onDelete={(itemId) => deleteItemMutation.mutate(itemId)}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Raw Transcript (collapsible) */}
      <details className="mt-4">
        <summary className="cursor-pointer text-sm text-gray-500 hover:text-gray-700">
          View raw transcript
        </summary>
        <pre className="mt-2 bg-gray-50 border rounded-lg p-4 text-xs text-gray-600 whitespace-pre-wrap font-mono overflow-auto max-h-96">
          {meeting.raw_transcript}
        </pre>
      </details>
    </div>
  );
}
