import { z } from 'zod';
import { USER_ROLES } from '../models/User.js';

export const registerSchema = z.object({
  name: z
    .string({ error: (issue) => (issue.input === undefined ? 'Name is required' : undefined) })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name cannot exceed 80 characters'),
  email: z
    .string({ error: (issue) => (issue.input === undefined ? 'Email is required' : undefined) })
    .trim()
    .email('Please provide a valid email address')
    .toLowerCase(),
  password: z
    .string({ error: (issue) => (issue.input === undefined ? 'Password is required' : undefined) })
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password cannot exceed 128 characters'),
  team: z
    .string()
    .trim()
    .min(2, 'Team name must be at least 2 characters')
    .max(60, 'Team name cannot exceed 60 characters')
    .optional(),
});

export const loginSchema = z.object({
  email: z
    .string({ error: (issue) => (issue.input === undefined ? 'Email is required' : undefined) })
    .trim()
    .email('Please provide a valid email address')
    .toLowerCase(),
  password: z
    .string({ error: (issue) => (issue.input === undefined ? 'Password is required' : undefined) })
    .min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name cannot exceed 80 characters')
    .optional(),
  team: z
    .string()
    .trim()
    .min(2, 'Team name must be at least 2 characters')
    .max(60, 'Team name cannot exceed 60 characters')
    .optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(USER_ROLES, {
    error: 'Role must be ADMIN or ENGINEER',
  }),
  team: z.string().trim().min(2).max(60).optional(),
  isActive: z.boolean().optional(),
});
