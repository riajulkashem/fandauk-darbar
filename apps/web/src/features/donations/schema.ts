import { z } from 'zod';

/**
 * Donation validation. Error values are locale-free codes
 * ('required' | 'phone' | 'email' | 'amount') mapped to localized
 * strings by the form component via messages/forms.
 */
export const donationSchema = z.object({
  purpose: z.string().min(1, 'required'),
  amount: z
    .string()
    .min(1, 'required')
    .refine((v) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 10;
    }, 'amount'),
  anonymous: z.boolean(),
  method: z.string().optional(),
  name: z.string().min(1, 'required'),
  mobile: z
    .string()
    .min(1, 'required')
    .refine((v) => v.replace(/\D/g, '').length >= 10, 'phone'),
  email: z
    .string()
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'email')
    .optional(),
});

export type DonationFormValues = z.infer<typeof donationSchema>;
