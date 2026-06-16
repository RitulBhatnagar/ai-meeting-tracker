export type ExtractionStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type Priority = 'low' | 'medium' | 'high';
export type ActionItemStatus = 'open' | 'in-progress' | 'completed';

export interface Meeting {
  id: string;
  title: string;
  date: string;
  participants: string[];
  raw_transcript: string;
  extraction_status: ExtractionStatus;
  extraction_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface Decision {
  text: string;
  source_quote?: string | null;
}

export interface AIOutput {
  id: string;
  meeting_id: string;
  summary: string;
  key_decisions: Decision[];
  open_questions: string[];
  created_at: string;
}

export interface ActionItem {
  id: string;
  meeting_id: string;
  task_description: string;
  owner: string | null;
  due_date: string | null;
  priority: Priority;
  status: ActionItemStatus;
  source_quote: string | null;
  created_at: string;
  updated_at: string;
}

export interface MeetingListItem {
  id: string;
  title: string;
  date: string;
  participants: string[];
  extraction_status: ExtractionStatus;
  action_item_count: number;
  created_at: string;
}

export interface MeetingDetail extends Meeting {
  ai_output: AIOutput | null;
  action_items: ActionItem[];
}

export interface DashboardActionItem extends ActionItem {
  meeting_title: string;
  meeting_date: string;
  is_overdue: boolean;
}

export interface CreateMeetingInput {
  title: string;
  date: string;
  participants: string[];
  raw_transcript: string;
}

export interface UpdateActionItemInput {
  task_description?: string;
  owner?: string | null;
  due_date?: string | null;
  priority?: Priority;
  status?: ActionItemStatus;
}

export interface DashboardFilters {
  status?: ActionItemStatus;
  priority?: Priority;
  owner?: string;
  overdue?: boolean;
}
