import { z } from 'zod';
import { USER_ROLES } from '../models/User.js';

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name cannot exceed 80 characters'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Please provide a valid email address')
    .toLowerCase(),
  password: z
    .string({ required_error: 'Password is required' })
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
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Please provide a valid email address')
    .toLowerCase(),
  password: z
    .string({ required_error: 'Password is required' })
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
    errorMap: () => ({ message: 'Role must be ADMIN or ENGINEER' }),
  }),
  team: z.string().trim().min(2).max(60).optional(),
  isActive: z.boolean().optional(),
});
