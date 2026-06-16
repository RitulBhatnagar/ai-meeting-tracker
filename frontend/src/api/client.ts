import type {
  MeetingListItem,
  MeetingDetail,
  Meeting,
  ActionItem,
  DashboardActionItem,
  CreateMeetingInput,
  UpdateActionItemInput,
  DashboardFilters,
} from '../types';

const BASE = '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  });

  if (res.status === 204) return undefined as T;

  const body = await res.json();

  if (!res.ok) {
    const message = body?.error ?? `HTTP ${res.status}`;
    throw new Error(message);
  }

  return body as T;
}

export const api = {
  meetings: {
    list: () => request<MeetingListItem[]>('/meetings'),

    get: (id: string) => request<MeetingDetail>(`/meetings/${id}`),

    create: (data: CreateMeetingInput) =>
      request<Meeting>('/meetings', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    delete: (id: string) =>
      request<void>(`/meetings/${id}`, { method: 'DELETE' }),

    reExtract: (id: string) =>
      request<{ extraction_status: string }>(`/meetings/${id}/extract`, {
        method: 'POST',
      }),
  },

  actionItems: {
    update: (id: string, data: UpdateActionItemInput) =>
      request<ActionItem>(`/action-items/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),

    delete: (id: string) =>
      request<void>(`/action-items/${id}`, { method: 'DELETE' }),

    listAll: (filters?: DashboardFilters) => {
      const params = new URLSearchParams();
      if (filters?.status) params.set('status', filters.status);
      if (filters?.priority) params.set('priority', filters.priority);
      if (filters?.owner) params.set('owner', filters.owner);
      if (filters?.overdue) params.set('overdue', 'true');
      const qs = params.toString();
      return request<DashboardActionItem[]>(`/action-items${qs ? `?${qs}` : ''}`);
    },
  },
};
