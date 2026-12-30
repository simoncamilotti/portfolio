import { emptyResumeContent } from './resume-content.schema.js';
import { createResumeRequestDtoSchema, updateResumeRequestDtoSchema } from './resume.schema.js';

describe('ResumeSchema', () => {
  const validInput = {
    title: 'Mon CV',
    description: 'Une description',
    content: emptyResumeContent(),
  };

  describe.each([
    ['create', createResumeRequestDtoSchema],
    ['update', updateResumeRequestDtoSchema],
  ])('%s', (_name, schema) => {
    it('accepts a complete input', () => {
      expect(schema.parse(validInput)).toEqual(validInput);
    });

    it('accepts a title alone', () => {
      expect(schema.parse({ title: 'Mon CV' })).toEqual({ title: 'Mon CV' });
    });

    it.each(['AB', 'A'.repeat(51), 123])('refuses the title %j', (title) => {
      expect(schema.safeParse({ ...validInput, title }).success).toBe(false);
    });

    it('refuses a content that is not structured', () => {
      expect(schema.safeParse({ ...validInput, content: 'Texte' }).success).toBe(false);
    });

    it('does not let a resume be published on the way', () => {
      expect(schema.parse({ title: 'Mon CV', isPublic: true })).not.toHaveProperty('isPublic');
    });
  });

  it('requires a title to create', () => {
    expect(createResumeRequestDtoSchema.safeParse({}).success).toBe(false);
  });

  it('keeps the missing fields out of an update, and clears the description with null', () => {
    expect(updateResumeRequestDtoSchema.parse({})).toEqual({});
    expect(updateResumeRequestDtoSchema.parse({ description: null })).toEqual({
      description: null,
    });
  });
});
