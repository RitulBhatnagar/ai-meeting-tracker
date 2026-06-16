import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { PriorityBadge } from '../components/PriorityBadge';
import type { ActionItemStatus, Priority, DashboardFilters } from '../types';

export function ActionDashboardPage() {
  const qc = useQueryClient();
  const [filters, setFilters] = useState<DashboardFilters>({});
  const [ownerInput, setOwnerInput] = useState('');

  const { data: items, isLoading, error } = useQuery({
    queryKey: ['action-items-all', filters],
    queryFn: () => api.actionItems.listAll(filters),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ActionItemStatus }) =>
      api.actionItems.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['action-items-all'] }),
  });

  function applyOwnerFilter() {
    setFilters((f) => ({ ...f, owner: ownerInput.trim() || undefined }));
  }

  const totalCount = items?.length ?? 0;
  const overdueCount = items?.filter((i) => i.is_overdue).length ?? 0;

  const statusColor: Record<ActionItemStatus, string> = {
    open: 'bg-gray-100 text-gray-600',
    'in-progress': 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Action Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">All action items across all meetings</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-gray-900">{totalCount}</p>
          <p className="text-sm text-gray-500">Total items</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-red-600">{overdueCount}</p>
          <p className="text-sm text-gray-500">Overdue</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-2xl font-bold text-green-600">
            {items?.filter((i) => i.status === 'completed').length ?? 0}
          </p>
          <p className="text-sm text-gray-500">Completed</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border p-4 mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Status</label>
          <select
            value={filters.status ?? ''}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                status: (e.target.value as ActionItemStatus) || undefined,
              }))
            }
            className="border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            <option value="">All Status</option>
            <option value="open">Open</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1">Priority</label>
          <select
            value={filters.priority ?? ''}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                priority: (e.target.value as Priority) || undefined,
              }))
            }
            className="border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          >
            <option value="">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-500 mb-1">Owner</label>
          <div className="flex gap-1">
            <input
              className="border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 w-32"
              placeholder="Search owner"
              value={ownerInput}
              onChange={(e) => setOwnerInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyOwnerFilter()}
            />
            <button
              onClick={applyOwnerFilter}
              className="border rounded px-2 py-1.5 text-sm hover:bg-gray-50"
            >
              Go
            </button>
            {filters.owner && (
              <button
                onClick={() => { setOwnerInput(''); setFilters((f) => ({ ...f, owner: undefined })); }}
                className="text-gray-400 hover:text-gray-600 text-sm px-1"
              >
                ×
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 pb-0.5">
          <input
            type="checkbox"
            id="overdue"
            checked={filters.overdue ?? false}
            onChange={(e) => setFilters((f) => ({ ...f, overdue: e.target.checked || undefined }))}
            className="rounded"
          />
          <label htmlFor="overdue" className="text-sm text-gray-700 cursor-pointer">
            Overdue only
          </label>
        </div>

        <button
          onClick={() => { setFilters({}); setOwnerInput(''); }}
          className="text-sm text-gray-500 hover:text-gray-700 pb-0.5"
        >
          Clear filters
        </button>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          {(error as Error).message}
        </div>
      ) : items?.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg">No action items match the current filters.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Task</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Meeting</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Owner</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Due Date</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Priority</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
              </tr>
            </thead>
            <tbody>
              {items?.map((item) => (
                <tr
                  key={item.id}
                  className={`border-b transition-colors ${
                    item.is_overdue
                      ? 'bg-red-50 hover:bg-red-100'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <td className="px-4 py-3 text-sm max-w-xs">
                    <p className={item.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-800'}>
                      {item.task_description}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <Link
                      to={`/meetings/${item.meeting_id}`}
                      className="text-indigo-600 hover:text-indigo-800 hover:underline"
                    >
                      {item.meeting_title}
                    </Link>
                    <p className="text-xs text-gray-400">{item.meeting_date}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {item.owner ?? <span className="text-gray-400 italic">Unassigned</span>}
                  </td>
                  <td className={`px-4 py-3 text-sm ${item.is_overdue ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                    {item.due_date ? (
                      <>
                        {item.due_date}
                        {item.is_overdue && <span className="ml-1 text-xs">⚠ Overdue</span>}
                      </>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={item.priority} />
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={item.status}
                      className={`text-xs rounded-full px-2 py-0.5 border-0 font-medium focus:outline-none ${statusColor[item.status]}`}
                      onChange={(e) =>
                        updateMutation.mutate({ id: item.id, status: e.target.value as ActionItemStatus })
                      }
                    >
                      <option value="open">Open</option>
                      <option value="in-progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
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
