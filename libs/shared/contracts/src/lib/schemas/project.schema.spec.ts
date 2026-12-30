import { createProjectRequestDtoSchema, updateProjectRequestDtoSchema } from './project.schema.js';

describe('ProjectSchema', () => {
  it('keeps the missing fields out of an update', () => {
    expect(updateProjectRequestDtoSchema.parse({ title: 'Portfolio' })).toEqual({
      title: 'Portfolio',
    });
  });

  it.each(['description', 'url', 'repoUrl', 'imageUrl'])(
    'accepts null for %s in an update',
    (field) => {
      expect(updateProjectRequestDtoSchema.parse({ [field]: null })).toEqual({ [field]: null });
    },
  );

  it.each(['title', 'tags'])('refuses null for %s in an update', (field) => {
    expect(updateProjectRequestDtoSchema.safeParse({ [field]: null }).success).toBe(false);
  });

  it('refuses an invalid url', () => {
    expect(updateProjectRequestDtoSchema.safeParse({ url: 'not-a-url' }).success).toBe(false);
  });

  it('refuses null when creating a project', () => {
    const project = { title: 'Portfolio', tags: [], url: null };

    expect(createProjectRequestDtoSchema.safeParse(project).success).toBe(false);
  });
});
