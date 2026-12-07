import { describe, expect, it } from 'vitest';
import { feedbackSchema } from './schema';

describe('feedback schema', () => {
  it('requires a real message', () => {
    expect(feedbackSchema.safeParse({ category: 'bug', message: '    a   ' }).success).toBe(false);
    expect(feedbackSchema.safeParse({ category: 'bug', message: 'It broke' }).success).toBe(true);
    expect(feedbackSchema.safeParse({ category: 'spam', message: 'It broke' }).success).toBe(false);
  });
});
