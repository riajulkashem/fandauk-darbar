import { z } from 'zod';

/**
 * Membership-application validation (final plan §5.11). Error values are
 * locale-free codes mapped by the form component via messages/forms.
 * Complex membership requires at least one selected project.
 */
export const membershipSchema = z
  .object({
    type: z.string().min(1, 'required'),
    projects: z.array(z.string()).optional(),
    name: z.string().min(1, 'required'),
    mobile: z
      .string()
      .min(1, 'required')
      .refine((v) => v.replace(/\D/g, '').length >= 10, 'phone'),
    village: z.string().optional(),
    note: z.string().optional(),
    consent: z.boolean().refine((v) => v === true, 'consent'),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'complex' && (data.projects?.length ?? 0) === 0) {
      ctx.addIssue({
        code: 'custom',
        message: 'projects',
        path: ['projects'],
      });
    }
  });

export type MembershipFormValues = z.infer<typeof membershipSchema>;
