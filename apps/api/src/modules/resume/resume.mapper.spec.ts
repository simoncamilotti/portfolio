import { emptyResumeContent, type ResumeContent } from '@repo/contracts';

import type { Resume } from '../../generated/prisma/client.js';
import { ResumeMapper } from './resume.mapper.js';

const contentWithName = (name: string): ResumeContent => {
  const content = emptyResumeContent();
  return { ...content, identity: { ...content.identity, name, email: 'ada@example.test' } };
};

const resume: Resume = {
  id: 'uuid-1',
  title: 'Mon CV',
  description: null,
  content: contentWithName('Ada'),
  publishedContent: null,
  publishedAt: null,
  revision: 3,
  isPublic: false,
  shareEnabled: false,
  views: 1,
  downloads: 2,
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-01-02'),
};

describe('ResumeMapper', () => {
  const mapper = new ResumeMapper();

  it('gives the draft and its revision', () => {
    expect(mapper.toResumeDetailDto(resume)).toEqual({
      id: 'uuid-1',
      title: 'Mon CV',
      description: undefined,
      content: contentWithName('Ada'),
      revision: 3,
      isPublic: false,
      shareEnabled: false,
      updatedAt: '2026-01-02T00:00:00.000Z',
      publishedAt: undefined,
      hasUnpublishedChanges: false,
      views: 1,
      downloads: 2,
    });
  });

  it('reads a content stored before the structured format', () => {
    expect(mapper.toResumeDetailDto({ ...resume, content: {} }).content).toEqual(
      emptyResumeContent(),
    );
  });

  it('gives visitors the online version, without the e-mail address', () => {
    const publishedAt = new Date('2026-02-01');

    const dto = mapper.toPublicResumeDto({
      ...resume,
      publishedContent: contentWithName('Ada en ligne'),
      publishedAt,
    });

    expect(dto.publishedAt).toBe(publishedAt.toISOString());
    expect(dto.content.identity.name).toBe('Ada en ligne');
    expect(JSON.stringify(dto)).not.toContain('ada@example.test');
  });

  it.each([
    ['nobody sees it', { publishedContent: contentWithName('Autre') }, false],
    ['the draft is online', { isPublic: true, publishedContent: contentWithName('Ada') }, false],
    ['the draft has changed', { isPublic: true, publishedContent: contentWithName('Autre') }, true],
    ['it is shared only', { shareEnabled: true, publishedContent: contentWithName('Autre') }, true],
    ['it was public before the online versions', { isPublic: true }, true],
  ])('tells whether there are unpublished changes when %s', (_case, change, expected) => {
    expect(mapper.toResumeDto({ ...resume, ...change }).hasUnpublishedChanges).toBe(expected);
  });
});
