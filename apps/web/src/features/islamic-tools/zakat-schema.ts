import { z } from 'zod';

/**
 * Zakat input validation (numeric text fields; empty means 0).
 * Error values are locale-free codes mapped via messages/forms.
 */
const amountField = z
  .string()
  .refine((v) => v === '' || /^\d+(\.\d+)?$/.test(v.trim()), 'positive')
  .optional();

export const zakatSchema = z.object({
  cash: amountField,
  goldGrams: amountField,
  silverGrams: amountField,
  otherAssets: amountField,
  liabilities: amountField,
});

export type ZakatFormValues = z.infer<typeof zakatSchema>;
