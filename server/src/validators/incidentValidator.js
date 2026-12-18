import { z } from 'zod';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
} from '../models/Incident.js';

export const createIncidentSchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(150, 'Title cannot exceed 150 characters'),
  description: z
    .string({ required_error: 'Description is required' })
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description cannot exceed 5000 characters'),
  severity: z.enum(INCIDENT_SEVERITIES).default('MEDIUM'),
  category: z.enum(INCIDENT_CATEGORIES).default('APPLICATION'),
  team: z.string().trim().min(2).max(60).optional(),
  assignedTo: z.string().trim().nullable().optional(),
});

export const updateIncidentSchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    category: z.enum(INCIDENT_CATEGORIES).optional(),
    team: z.string().trim().min(2).max(60).optional(),
    assignedTo: z.string().trim().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const assignIncidentSchema = z.object({
  assignedTo: z.string().trim().nullable(),
});

export const createCommentSchema = z.object({
  content: z
    .string({ required_error: 'Comment cannot be empty' })
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(2000, 'Comment cannot exceed 2000 characters'),
});
