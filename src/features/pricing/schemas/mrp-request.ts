import { z } from 'zod';
import { formatPaise } from '@/features/listings/shared/lib/money';
import { rupees } from './rupees';

/** The new printed MRP, and the photo that shows it. */
export const mrpRequestSchema = (catalogMrp: number) =>
  z.object({
    mrp: rupees('Enter the MRP on the pack, like 255.00').refine((paise) => paise > catalogMrp, {
      message: `Must be more than ${formatPaise(catalogMrp)}. For a lower MRP, call partner support`
    }),
    uploadId: z.string().min(1, 'Add a photo, so we can check the MRP')
  });

export interface MrpProblems {
  mrp?: string;
  uploadId?: string;
}

export function mrpProblems(error: z.ZodError): MrpProblems {
  const problems: MrpProblems = {};
  for (const { path, message } of error.issues) {
    problems[path[0] as keyof MrpProblems] ??= message;
  }
  return problems;
}
