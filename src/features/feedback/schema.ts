import { z } from 'zod';

export const feedbackSchema = z.object({
  category: z.enum(['bug', 'suggestion', 'content', 'other']),
  message: z.string().trim().min(5, 'feedback.tooShort').max(2000, 'feedback.tooLong'),
});
export type FeedbackValues = z.infer<typeof feedbackSchema>;
