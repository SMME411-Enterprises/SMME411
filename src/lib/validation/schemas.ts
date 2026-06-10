// src/lib/validation/schemas.ts
import { z } from 'zod';

export class ValidationError extends Error {
  constructor(public errors: z.ZodIssue[]) {
    super('Validation failed');
    this.name = 'ValidationError';
  }
}

export const BusinessSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().regex(/^\+27[0-9]{9}$/),
  email: z.string().email().or(z.literal('')).optional(),
  location: z.string().min(2).max(200),
  businessType: z.enum(['spaza', 'small_business', 'cooperative']),
  registrationNumber: z.string().optional(),
  taxNumber: z.string().optional(),
});

export const OrderSchema = z.object({
  product: z.string().min(1),
  quantity: z.number().int().positive().max(10000),
  unitPrice: z.number().positive(),
  deliveryAddress: z.string().min(5),
});

export const FundingApplicationSchema = z.object({
  amount: z.number().min(1000).max(1000000),
  purpose: z.string().min(10).max(500),
  termMonths: z.number().int().min(1).max(60),
  businessId: z.string().uuid(),
});

export function validateData<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError(result.error.issues);
  }
  return result.data;
}
