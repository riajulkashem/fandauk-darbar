import { z } from 'zod';

/** Safar-registration validation. Error values are locale-free codes . */
export const safarRegistrationSchema = z.object({
  name: z.string().min(1, 'required'),
  phone: z
    .string()
    .min(1, 'required')
    .refine((v) => v.replace(/\D/g, '').length >= 10, 'phone'),
  email: z.string().email('email').optional().or(z.literal('')),
  trip: z.string().min(1, 'required'),
  partySize: z
    .string()
    .refine((v) => v === '' || /^\d+$/.test(v), 'positive')
    .optional(),
});

export type SafarRegistrationFormValues = z.infer<
  typeof safarRegistrationSchema
>;
