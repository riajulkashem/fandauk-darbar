import { z } from 'zod';

/**
 * Booking validation (final plan §5.5). Error values are machine codes
 * ('required' | 'phone' | 'positive') mapped to localized strings by the
 * form component via messages/forms — the schema stays locale-free.
 */
export const bookingSchema = z.object({
  slotId: z.string().optional(),
  name: z.string().min(1, 'required'),
  mobile: z
    .string()
    .min(1, 'required')
    .refine((v) => v.replace(/\D/g, '').length >= 10, 'phone'),
  village: z.string().min(1, 'required'),
  union: z.string().optional(),
  upazila: z.string().optional(),
  district: z.string().min(1, 'required'),
  preferredDate: z.string().min(1, 'required'),
  alternateDate: z.string().optional(),
  eventType: z.string().min(1, 'required'),
  expectedAttendance: z
    .string()
    .refine((v) => v === '' || /^\d+$/.test(v), 'positive')
    .optional(),
  note: z.string().optional(),
});

export type BookingFormValues = z.infer<typeof bookingSchema>;
