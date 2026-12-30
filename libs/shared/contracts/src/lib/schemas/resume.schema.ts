import { z } from 'zod';

import { publicResumeContentSchema, resumeContentSchema } from './resume-content.schema.js';

const titleSchema = z.string().min(3).max(50);
const descriptionSchema = z.string().max(500);

export const resumeDtoSchema = z
  .object({
    id: z.uuid(),
    title: titleSchema,
    description: z.string().optional(),
    isPublic: z.boolean(),
    shareEnabled: z.boolean(),
    updatedAt: z.string(),
    /** Last time the content was put online. */
    publishedAt: z.string().optional(),
    /** The draft differs from what visitors see. Always false when nobody sees the resume. */
    hasUnpublishedChanges: z.boolean(),
    views: z.number().optional(),
    downloads: z.number().optional(),
  })
  .meta({ id: 'Resume' });

export const resumeDetailDtoSchema = resumeDtoSchema
  .extend({
    content: resumeContentSchema,
    /** Goes up at each change: sent back with an update, it protects the changes made elsewhere. */
    revision: z.number().int(),
  })
  .meta({ id: 'ResumeDetail' });

/** The online version of a resume, as visitors read it. */
export const publicResumeDtoSchema = z
  .object({
    publishedAt: z.string(),
    content: publicResumeContentSchema,
  })
  .meta({ id: 'PublicResume' });

export const createResumeRequestDtoSchema = z
  .object({
    title: titleSchema,
    description: descriptionSchema.optional(),
    content: resumeContentSchema.optional(),
  })
  .meta({ id: 'ResumeCreate' });

/** A missing field stays as it is; `null` clears the description. */
export const updateResumeRequestDtoSchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema.nullable().optional(),
    content: resumeContentSchema.optional(),
    /** Revision the changes are based on: the update is refused if it is no longer the last one. */
    revision: z.number().int().optional(),
  })
  .meta({ id: 'ResumeUpdate' });

export const setPublicResumeRequestDtoSchema = z
  .object({
    isPublic: z.boolean(),
  })
  .meta({ id: 'ResumeSetPublic' });

export type ResumeDto = z.infer<typeof resumeDtoSchema>;
export type ResumeDetailDto = z.infer<typeof resumeDetailDtoSchema>;
export type PublicResumeDto = z.infer<typeof publicResumeDtoSchema>;
export type CreateResumeRequestDto = z.infer<typeof createResumeRequestDtoSchema>;
export type UpdateResumeRequestDto = z.infer<typeof updateResumeRequestDtoSchema>;
export type SetPublicResumeRequestDto = z.infer<typeof setPublicResumeRequestDtoSchema>;
