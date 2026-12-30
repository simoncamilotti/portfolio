import {
  emptyResumeContent,
  findResumeContentIssues,
  formatResumePeriod,
  parseResumeContent,
  publicResumeContentSchema,
  type ResumeContent,
  resumeContentSchema,
} from './resume-content.schema.js';

const text = (value: string) => ({ fr: `${value} fr`, en: `${value} en` });

const completeContent = (): ResumeContent => ({
  version: 1,
  identity: {
    name: 'Ada Lovelace',
    jobTitle: text('job'),
    location: text('city'),
    bio: text('bio'),
    email: 'ada@example.test',
    phone: '01 02 03 04 05',
    links: [{ label: 'GitHub', url: 'https://github.com/example' }],
  },
  experiences: [
    {
      role: text('role'),
      company: 'Analytical Engines',
      location: 'London',
      start: '2016',
      end: '09/2018',
      current: false,
      summary: { fr: '', en: '' },
      tasks: [text('task')],
      stack: ['TypeScript'],
    },
  ],
  skills: [{ label: text('label'), value: text('value') }],
  languages: [{ label: text('language') }],
  education: [{ title: text('title'), school: 'London', year: '2014' }],
  interests: [{ title: text('title'), description: { fr: '', en: '' } }],
});

const first = <T>([item]: T[]): T => {
  if (item === undefined) {
    throw new Error('The list is empty.');
  }
  return item;
};

const issuesOf = (change: (content: ResumeContent) => void) => {
  const content = completeContent();
  change(content);
  return findResumeContentIssues(content).map(({ path, code }) => `${path.join('.')}: ${code}`);
};

describe('resume content', () => {
  it('accepts an empty draft', () => {
    expect(resumeContentSchema.safeParse(emptyResumeContent()).success).toBe(true);
  });

  it('refuses a malformed draft', () => {
    expect(
      resumeContentSchema.safeParse({ ...completeContent(), identity: undefined }).success,
    ).toBe(false);
    expect(resumeContentSchema.safeParse({ ...completeContent(), version: 2 }).success).toBe(false);
  });

  it('leaves the e-mail address and the phone number out of the public content', () => {
    const { identity } = publicResumeContentSchema.parse(completeContent());

    expect(identity).toMatchObject({ name: 'Ada Lovelace' });
    expect(identity).not.toHaveProperty('email');
    expect(identity).not.toHaveProperty('phone');
  });

  describe('publication', () => {
    it('accepts a complete content', () => {
      expect(findResumeContentIssues(completeContent())).toEqual([]);
    });

    it('accepts a content without contact details nor optional sections', () => {
      expect(
        issuesOf((content) => {
          Object.assign(content.identity, { email: '', phone: '', links: [] });
          Object.assign(content, { skills: [], languages: [], education: [], interests: [] });
        }),
      ).toEqual([]);
    });

    it('points to each missing field and to its language', () => {
      expect(
        issuesOf((content) => {
          content.identity.jobTitle.en = ' ';
          first(content.experiences).tasks.push({ fr: 'Tâche', en: '' });
          first(content.skills).value.fr = '';
        }),
      ).toEqual([
        'identity.jobTitle.en: required',
        'experiences.0.tasks.1.en: required',
        'skills.0.value.fr: required',
      ]);
    });

    it('requires an experience', () => {
      expect(issuesOf((content) => (content.experiences = []))).toEqual(['experiences: required']);
    });

    it('requires both languages of an optional text, or none', () => {
      expect(
        issuesOf((content) => {
          first(content.experiences).summary.fr = 'Résumé';
          first(content.interests).description.en = 'Description';
        }),
      ).toEqual(['experiences.0.summary.en: required', 'interests.0.description.fr: required']);
    });

    it('checks the addresses and the dates', () => {
      expect(
        issuesOf((content) => {
          content.identity.email = 'ada';
          content.identity.links = [{ label: 'Site', url: 'javascript:alert(1)' }];
          first(content.experiences).start = '13/2016';
        }),
      ).toEqual([
        'identity.email: invalidEmail',
        'identity.links.0.url: invalidUrl',
        'experiences.0.start: invalidDate',
      ]);
    });

    it('refuses a period that ends before it starts, unless it is the current one', () => {
      const backwards = (current: boolean) =>
        issuesOf((content) =>
          Object.assign(first(content.experiences), { start: '2020', end: '12/2019', current }),
        );

      expect(backwards(false)).toEqual(['experiences.0.end: endBeforeStart']);
      expect(backwards(true)).toEqual([]);
    });
  });

  describe('stored content', () => {
    it('reads a structured content as it is', () => {
      expect(parseResumeContent(completeContent())).toEqual(completeContent());
    });

    it.each([[{}], [null], [[]], [{ version: 99 }]])('reads %j as an empty content', (stored) => {
      expect(parseResumeContent(stored)).toEqual(emptyResumeContent());
    });

    it('keeps a free text in the biography', () => {
      expect(parseResumeContent('Ancien texte').identity.bio).toEqual({
        fr: 'Ancien texte',
        en: '',
      });
    });
  });

  it.each([
    [{ start: '2020', end: '', current: false }, '2020'],
    [{ start: '2020', end: '2020', current: false }, '2020'],
    [{ start: '2016', end: '2018', current: false }, '2016 - 2018'],
    [{ start: '09/2024', end: '2025', current: true }, "09/2024 - aujourd'hui"],
  ])('formats the period %j', (period, expected) => {
    expect(formatResumePeriod(period, "aujourd'hui")).toBe(expected);
  });
});
