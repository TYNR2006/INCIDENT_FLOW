import { describe, expect, it } from 'vitest';
import { registerSchema, updateUserRoleSchema } from '../src/validators/authValidator.js';
import {
  createIncidentSchema,
  createCommentSchema,
  updateIncidentSchema,
} from '../src/validators/incidentValidator.js';

describe('request validation', () => {
  it('rejects missing registration fields with useful messages', () => {
    const result = registerSchema.safeParse({});

    expect(result.success).toBe(false);
    expect(result.error.issues.map((issue) => issue.message)).toEqual(
      expect.arrayContaining(['Name is required', 'Email is required', 'Password is required'])
    );
  });

  it('applies incident defaults and rejects an empty update', () => {
    const created = createIncidentSchema.safeParse({
      title: 'API latency',
      description: 'Requests are timing out in the checkout service.',
    });

    expect(created.success).toBe(true);
    expect(created.data.severity).toBe('MEDIUM');
    expect(created.data.category).toBe('APPLICATION');
    expect(updateIncidentSchema.safeParse({}).success).toBe(false);
  });

  it('rejects invalid roles and blank comments', () => {
    expect(updateUserRoleSchema.safeParse({ role: 'OWNER' }).success).toBe(false);
    expect(createCommentSchema.safeParse({ content: '   ' }).success).toBe(false);
  });
});
