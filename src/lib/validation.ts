/**
 * Zod Validation Schemas
 * Centralised input validation for all API routes
 */
import { z } from 'zod'

/** Task status enum */
export const TaskStatus = z.enum(['pending', 'in-progress', 'completed'])

/** User registration input */
export const RegisterSchema = z.object({
  email: z
    .string()
    .email('Invalid email address')
    .max(255, 'Email too long')
    .toLowerCase()
    .trim(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
})

/** User login input */
export const LoginSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
})

/** Create task input */
export const CreateTaskSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(255, 'Title too long')
    .trim(),
  description: z.string().max(2000, 'Description too long').trim().default(''),
  status: TaskStatus.optional().default('pending'),
})

/** Update task input (all fields optional) */
export const UpdateTaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title too long').trim().optional(),
  description: z.string().max(2000, 'Description too long').trim().optional(),
  status: TaskStatus.optional(),
})

/** Task listing query params */
export const TaskQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: TaskStatus.optional(),
  search: z.string().max(255).trim().optional(),
})

export type RegisterInput = z.infer<typeof RegisterSchema>
export type LoginInput = z.infer<typeof LoginSchema>
export type CreateTaskInput = z.infer<typeof CreateTaskSchema>
export type UpdateTaskInput = z.infer<typeof UpdateTaskSchema>
export type TaskQueryInput = z.infer<typeof TaskQuerySchema>
