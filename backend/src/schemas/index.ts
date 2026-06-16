import { z } from 'zod';

export const CreateMeetingSchema = z.object({
  title: z.string().min(1, 'Title required').max(200),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  participants: z
    .array(z.string().min(1))
    .min(1, 'At least one participant required'),
  raw_transcript: z.string().min(10, 'Transcript too short (min 10 chars)'),
});

export const UpdateActionItemSchema = z
  .object({
    task_description: z.string().min(1).optional(),
    owner: z.string().nullable().optional(),
    due_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    status: z.enum(['open', 'in-progress', 'completed']).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field required',
  });

export const ActionItemFiltersSchema = z.object({
  status: z.enum(['open', 'in-progress', 'completed']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  owner: z.string().optional(),
  overdue: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  meeting_id: z.string().uuid().optional(),
});

// Zod schema for validating raw LLM JSON output before saving
export const LLMOutputSchema = z.object({
  summary: z.string().min(1, 'Summary cannot be empty'),
  key_decisions: z.array(
    z.object({
      text: z.string().min(1),
      source_quote: z.string().optional().nullable(),
    })
  ),
  open_questions: z.array(z.string().min(1)),
  action_items: z.array(
    z.object({
      task_description: z.string().min(1),
      owner: z.string().nullable(),
      due_date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .nullable()
        .optional(),
      priority: z.enum(['low', 'medium', 'high']),
      source_quote: z.string().nullable().optional(),
    })
  ),
});

export type CreateMeetingInput = z.infer<typeof CreateMeetingSchema>;
export type UpdateActionItemInput = z.infer<typeof UpdateActionItemSchema>;
export type ActionItemFilters = z.infer<typeof ActionItemFiltersSchema>;
export type LLMOutput = z.infer<typeof LLMOutputSchema>;
