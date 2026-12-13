import { z } from 'zod';

/** Safar-registration validation. Error values are locale-free codes (see mahfil/schema.ts). */
export const safarRegistrationSchema = z.object({
  name: z.string().min(1, 'required'),
  phone: z
    .string()
    .min(1, 'required')
    .refine((v) => v.replace(/\D/g, '').length >= 10, 'phone'),
  trip: z.string().min(1, 'required'),
  partySize: z
    .string()
    .refine((v) => v === '' || /^\d+$/.test(v), 'positive')
    .optional(),
});

export type SafarRegistrationFormValues = z.infer<
  typeof safarRegistrationSchema
>;
