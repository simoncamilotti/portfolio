import type { ResumeContent } from '@repo/contracts';

/** A content that can be put online: `marker` makes its texts unique, in both languages. */
export function completeResumeContent(marker: string): ResumeContent {
  return {
    version: 1,
    identity: {
      name: 'Ada Lovelace',
      jobTitle: { fr: `Développeuse ${marker}`, en: `Developer ${marker}` },
      location: { fr: 'Londres', en: 'London' },
      bio: { fr: `Biographie ${marker}`, en: `Biography ${marker}` },
      email: 'ada@example.test',
      phone: '01 02 03 04 05',
      links: [{ label: 'github.com/example', url: 'https://github.com/example' }],
    },
    experiences: [
      {
        role: { fr: `Poste ${marker}`, en: `Position ${marker}` },
        company: 'Analytical Engines',
        location: 'Londres',
        start: '2016',
        end: '2018',
        current: false,
        summary: { fr: '', en: '' },
        tasks: [{ fr: 'Écriture du programme', en: 'Wrote the program' }],
        stack: ['TypeScript', 'NestJS'],
      },
    ],
    skills: [
      { label: { fr: 'Données', en: 'Data' }, value: { fr: 'PostgreSQL', en: 'PostgreSQL' } },
    ],
    languages: [{ label: { fr: 'Anglais : natif', en: 'English: native' } }],
    education: [
      { title: { fr: 'Mathématiques', en: 'Mathematics' }, school: 'Londres', year: '1835' },
    ],
    interests: [
      { title: { fr: 'Machines', en: 'Engines' }, description: { fr: 'Calcul', en: 'Computing' } },
    ],
  };
}
