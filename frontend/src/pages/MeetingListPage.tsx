import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import type { MeetingListItem } from '../types';

export function MeetingListPage() {
  const qc = useQueryClient();
  const { data: meetings, isLoading, error } = useQuery({
    queryKey: ['meetings'],
    queryFn: api.meetings.list,
  });

  const deleteMutation = useMutation({
    mutationFn: api.meetings.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meetings'] }),
  });

  function handleDelete(id: string, title: string) {
    if (!window.confirm(`Delete "${title}" and all its data?`)) return;
    deleteMutation.mutate(id);
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        Failed to load meetings: {(error as Error).message}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Meetings</h1>
        <Link
          to="/meetings/new"
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          + New Meeting
        </Link>
      </div>

      {meetings && meetings.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-lg font-medium text-gray-500">No meetings yet</p>
          <p className="text-sm mt-1">Paste a transcript to get started.</p>
          <Link
            to="/meetings/new"
            className="mt-4 inline-block bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            Create First Meeting
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Title</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Participants</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {meetings?.map((m: MeetingListItem) => (
                <tr key={m.id} className="border-b hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <Link to={`/meetings/${m.id}`} className="font-medium text-indigo-600 hover:text-indigo-800">
                      {m.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{m.date}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {m.participants.slice(0, 3).join(', ')}
                    {m.participants.length > 3 && ` +${m.participants.length - 3}`}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={m.extraction_status} />
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {m.action_item_count > 0 ? (
                      <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full text-xs font-medium">
                        {m.action_item_count} items
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(m.id, m.title)}
                      className="text-gray-400 hover:text-red-500 text-sm transition-colors"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
