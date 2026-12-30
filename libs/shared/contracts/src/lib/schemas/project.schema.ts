import { z } from 'zod';

const baseProjectSchema = z.object({
  title: z.string().min(3).max(50),
  description: z.string().optional(),
  tags: z.array(z.string()),
  url: z.url().optional(),
  repoUrl: z.url().optional(),
  imageUrl: z.url().optional(),
});

export const projectDtoSchema = baseProjectSchema.extend({ id: z.uuid() }).meta({ id: 'Project' });

export const createProjectRequestDtoSchema = baseProjectSchema.meta({ id: 'ProjectCreate' });

/** A missing field stays as it is; `null` clears an optional one. */
export const updateProjectRequestDtoSchema = baseProjectSchema
  .partial()
  .extend({
    description: baseProjectSchema.shape.description.nullable(),
    url: baseProjectSchema.shape.url.nullable(),
    repoUrl: baseProjectSchema.shape.repoUrl.nullable(),
    imageUrl: baseProjectSchema.shape.imageUrl.nullable(),
  })
  .meta({ id: 'ProjectUpdate' });

export type ProjectDto = z.infer<typeof projectDtoSchema>;
export type CreateProjectRequestDto = z.infer<typeof createProjectRequestDtoSchema>;
export type UpdateProjectRequestDto = z.infer<typeof updateProjectRequestDtoSchema>;
