import { z } from 'zod';
import { BACKEND_ROLES } from '@/types/roles';

export const BackendRoleSchema = z.enum(BACKEND_ROLES);

export const ErrorResponseSchema = z
  .object({
    Success: z.boolean().optional(),
    success: z.boolean().optional(),
    message: z.string().optional(),
  })
  .passthrough();

export const LoginRequestSchema = z.object({
  username: z.string().trim().min(1, 'Admission ID or mobile number is required'),
  password: z.string().min(1, 'Password is required'),
  role: BackendRoleSchema.optional(),
});

export const LoginSuccessResponseSchema = z
  .object({
    success: z.boolean(),
    token: z.string().optional(),
    role: BackendRoleSchema.optional(),
    user: z.record(z.string(), z.unknown()).optional(),
    schools: z.array(z.record(z.string(), z.unknown())).optional(),
    choose_role: z.boolean().optional(),
    message: z.string().optional(),
  })
  .passthrough();

export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type LoginSuccessResponse = z.infer<typeof LoginSuccessResponseSchema>;
export type ApiErrorResponse = z.infer<typeof ErrorResponseSchema>;
export type UndocumentedResponse = unknown;
