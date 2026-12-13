import { z } from 'zod';

/** Contact-form validation. Error values are locale-free codes (see mahfil/schema.ts). */
export const contactSchema = z.object({
  name: z.string().min(1, 'required'),
  phone: z
    .string()
    .min(1, 'required')
    .refine((v) => v.replace(/\D/g, '').length >= 10, 'phone'),
  message: z.string().min(1, 'required'),
});

export type ContactFormValues = z.infer<typeof contactSchema>;
