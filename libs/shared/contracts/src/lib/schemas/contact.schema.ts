import { z } from 'zod';

export const contactRequestDtoSchema = z
  .object({
    name: z.string().min(1).max(100),
    email: z.email().max(255),
    subject: z.string().min(1).max(200),
    message: z.string().min(10).max(5000),
    captchaToken: z.string().min(1),
  })
  .meta({ id: 'ContactRequest' });

export type ContactRequestDto = z.infer<typeof contactRequestDtoSchema>;
