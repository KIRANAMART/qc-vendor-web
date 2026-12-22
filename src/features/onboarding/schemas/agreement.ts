import { z } from 'zod';

const ticked = z.boolean().refine((v) => v, 'Tick this to submit');

/** The two ticks above "Submit application". */
export const agreementSchema = z.object({ details_confirmed: ticked, terms_accepted: ticked });
