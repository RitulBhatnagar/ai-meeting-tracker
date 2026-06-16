import { useState } from 'react';
import type { ActionItem, Priority, ActionItemStatus } from '../types';

interface Props {
  item: ActionItem;
  onUpdate: (id: string, patch: Partial<ActionItem>) => void;
  onDelete: (id: string) => void;
}

export function ActionItemRow({ item, onUpdate, onDelete }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  function startEdit(field: string, value: string) {
    setEditing(field);
    setDraft(value ?? '');
  }

  function commitEdit(field: string) {
    if (editing !== field) return;
    setEditing(null);
    const trimmed = draft.trim();

    if (field === 'task_description' && !trimmed) return;

    const value: string | null = trimmed === '' ? null : trimmed;
    onUpdate(item.id, { [field]: value } as Partial<ActionItem>);
  }

  const rowBg = item.status === 'completed' ? 'bg-gray-50 opacity-70' : 'bg-white';

  return (
    <tr className={`border-b ${rowBg} hover:bg-indigo-50 transition-colors`}>
      {/* Task */}
      <td className="px-3 py-2 text-sm max-w-xs">
        {editing === 'task_description' ? (
          <input
            autoFocus
            className="w-full border rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => commitEdit('task_description')}
            onKeyDown={(e) => { if (e.key === 'Enter') commitEdit('task_description'); }}
          />
        ) : (
          <span
            className="cursor-pointer hover:underline decoration-dotted"
            title="Click to edit"
            onClick={() => startEdit('task_description', item.task_description)}
          >
            {item.status === 'completed'
              ? <s className="text-gray-400">{item.task_description}</s>
              : item.task_description}
          </span>
        )}
        {item.source_quote && (
          <p className="text-xs text-gray-400 mt-0.5 italic truncate" title={item.source_quote}>
            "{item.source_quote}"
          </p>
        )}
      </td>

      {/* Owner */}
      <td className="px-3 py-2 text-sm">
        {editing === 'owner' ? (
          <input
            autoFocus
            className="w-28 border rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            value={draft}
            placeholder="Unassigned"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => commitEdit('owner')}
            onKeyDown={(e) => { if (e.key === 'Enter') commitEdit('owner'); }}
          />
        ) : (
          <span
            className="cursor-pointer hover:underline decoration-dotted text-gray-700"
            onClick={() => startEdit('owner', item.owner ?? '')}
          >
            {item.owner ?? <span className="text-gray-400 italic">Unassigned</span>}
          </span>
        )}
      </td>

      {/* Due Date */}
      <td className="px-3 py-2 text-sm">
        {editing === 'due_date' ? (
          <input
            autoFocus
            type="date"
            className="border rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => commitEdit('due_date')}
          />
        ) : (
          <span
            className="cursor-pointer hover:underline decoration-dotted text-gray-700"
            onClick={() => startEdit('due_date', item.due_date ?? '')}
          >
            {item.due_date ?? <span className="text-gray-400 italic">No date</span>}
          </span>
        )}
      </td>

      {/* Priority */}
      <td className="px-3 py-2 text-sm">
        <select
          value={item.priority}
          className="border rounded px-1 py-0.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400"
          onChange={(e) => onUpdate(item.id, { priority: e.target.value as Priority })}
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </td>

      {/* Status */}
      <td className="px-3 py-2 text-sm">
        <select
          value={item.status}
          className="border rounded px-1 py-0.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400"
          onChange={(e) => onUpdate(item.id, { status: e.target.value as ActionItemStatus })}
        >
          <option value="open">Open</option>
          <option value="in-progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </td>

      {/* Delete */}
      <td className="px-3 py-2 text-sm">
        <button
          onClick={() => {
            if (window.confirm('Delete this action item?')) onDelete(item.id);
          }}
          className="text-gray-400 hover:text-red-500 transition-colors"
          title="Delete"
        >
          ×
        </button>
      </td>
    </tr>
  );
}
