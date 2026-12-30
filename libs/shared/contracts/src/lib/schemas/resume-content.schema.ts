import { z } from 'zod';

/** Languages of a resume: each translated text holds both, French being the reference. */
export const RESUME_LANGUAGES = ['fr', 'en'] as const;
export const resumeLanguageSchema = z.enum(RESUME_LANGUAGES);
export type ResumeLanguage = z.infer<typeof resumeLanguageSchema>;

/**
 * What a publication refuses, given as the message of the validation errors: the studio
 * translates it and points to the field.
 */
export const RESUME_ISSUE_CODES = [
  'required',
  'invalidEmail',
  'invalidUrl',
  'invalidDate',
  'endBeforeStart',
] as const;
export type ResumeIssueCode = (typeof RESUME_ISSUE_CODES)[number];

/** The longest texts accepted, for the API and for the fields of the editor. */
export const RESUME_LIMITS = {
  short: 120,
  medium: 500,
  long: 2000,
  date: 7,
} as const;

const issue = (code: ResumeIssueCode) => ({ error: code });

/** `2020` or `09/2020`: reads the same in both languages. */
const DATE_PATTERN = /^(?:(0[1-9]|1[0-2])\/)?(\d{4})$/;

/** A text that a draft may leave empty and that a publication requires, or not. */
type Text = z.ZodType<string, string>;
interface Rules {
  required: (max: number) => Text;
  optional: (max: number) => Text;
  email: Text;
  url: Text;
  date: Text;
  optionalDate: Text;
}

const draftText = (max: number) => z.string().max(max);

const draftRules: Rules = {
  required: draftText,
  optional: draftText,
  email: draftText(RESUME_LIMITS.short),
  url: draftText(RESUME_LIMITS.medium),
  date: draftText(RESUME_LIMITS.date),
  optionalDate: draftText(RESUME_LIMITS.date),
};

const requiredText = (max: number) =>
  z
    .string()
    .max(max)
    .refine((value) => value.trim() !== '', issue('required'));

const publishedRules: Rules = {
  required: requiredText,
  optional: draftText,
  email: draftText(RESUME_LIMITS.short).refine(
    (value) => value === '' || z.email().safeParse(value).success,
    issue('invalidEmail'),
  ),
  url: requiredText(RESUME_LIMITS.medium).refine(
    (value) => value.trim() === '' || z.url({ protocol: /^https?$/ }).safeParse(value).success,
    issue('invalidUrl'),
  ),
  date: requiredText(RESUME_LIMITS.date).refine(
    (value) => value.trim() === '' || DATE_PATTERN.test(value),
    issue('invalidDate'),
  ),
  optionalDate: draftText(RESUME_LIMITS.date).refine(
    (value) => value === '' || DATE_PATTERN.test(value),
    issue('invalidDate'),
  ),
};

const localized = (text: Text) => z.object({ fr: text, en: text });

/** One shape for both: the draft and the published content only differ by what they require. */
const createSchemas = (rules: Rules) => {
  const { short, medium, long } = RESUME_LIMITS;
  const identity = z.object({
    name: rules.required(short),
    jobTitle: localized(rules.required(short)),
    location: localized(rules.required(short)),
    bio: localized(rules.required(long)),
    email: rules.email,
    phone: rules.optional(short),
    links: z.array(z.object({ label: rules.required(short), url: rules.url })).max(10),
  });
  const experience = z.object({
    role: localized(rules.required(short)),
    company: rules.required(short),
    location: rules.optional(short),
    start: rules.date,
    /** Empty for a single period (`2020`), ignored while `current`. */
    end: rules.optionalDate,
    current: z.boolean(),
    summary: localized(rules.optional(long)),
    tasks: z.array(localized(rules.required(medium))).max(30),
    stack: z.array(z.string().min(1).max(short)).max(50),
  });
  const sections = {
    experiences: z.array(experience).max(50),
    skills: z
      .array(
        z.object({
          label: localized(rules.required(short)),
          value: localized(rules.required(medium)),
        }),
      )
      .max(50),
    languages: z.array(z.object({ label: localized(rules.required(short)) })).max(20),
    education: z
      .array(
        z.object({
          title: localized(rules.required(short)),
          school: rules.required(short),
          year: rules.date,
        }),
      )
      .max(30),
    interests: z
      .array(
        z.object({
          title: localized(rules.required(short)),
          description: localized(rules.optional(medium)),
        }),
      )
      .max(30),
  };
  return { identity, sections };
};

/** Version of the format, stored with the content: a later one converts the older ones. */
const version = z.literal(1);

const draft = createSchemas(draftRules);
const published = createSchemas(publishedRules);

/** Content of a draft: its shape is checked, its texts may be missing. */
export const resumeContentSchema = z
  .object({ version, identity: draft.identity, ...draft.sections })
  .meta({ id: 'ResumeContent' });

/** What visitors receive: the e-mail address and the phone number are only in the PDF. */
export const publicResumeContentSchema = z
  .object({
    version,
    identity: draft.identity.omit({ email: true, phone: true }),
    ...draft.sections,
  })
  .meta({ id: 'PublicResumeContent' });

export type ResumeContent = z.infer<typeof resumeContentSchema>;
export type PublicResumeContent = z.infer<typeof publicResumeContentSchema>;
export type LocalizedText = Record<ResumeLanguage, string>;
export type ResumeExperience = ResumeContent['experiences'][number];

const hasText = (text: LocalizedText, language: ResumeLanguage) => text[language].trim() !== '';

/** An optional text is either translated or absent: never in one language only. */
const translated =
  (field: string) =>
  (context: z.core.ParsePayload<Record<string, unknown>>): void => {
    const text = context.value[field] as LocalizedText;
    for (const [language, other] of [
      ['fr', 'en'],
      ['en', 'fr'],
    ] as const) {
      if (!hasText(text, language) && hasText(text, other)) {
        context.issues.push({
          code: 'custom',
          message: 'required' satisfies ResumeIssueCode,
          path: [field, language],
          input: text[language],
        });
      }
    }
  };

const monthOf = (date: string, whenMissing: number): number | undefined => {
  const match = DATE_PATTERN.exec(date);
  return match ? Number(match[2]) * 12 + Number(match[1] ?? whenMissing) : undefined;
};

/** Content ready to be put online: complete in both languages. */
export const publishableResumeContentSchema = z.object({
  version,
  identity: published.identity,
  ...published.sections,
  experiences: z
    .array(
      published.sections.experiences.element.check(translated('summary')).check((context) => {
        const { start, end, current } = context.value;
        const startMonth = monthOf(start, 1);
        const endMonth = monthOf(end, 12);
        if (!current && startMonth && endMonth && endMonth < startMonth) {
          context.issues.push({
            code: 'custom',
            message: 'endBeforeStart' satisfies ResumeIssueCode,
            path: ['end'],
            input: end,
          });
        }
      }),
    )
    .min(1, issue('required')),
  interests: z.array(published.sections.interests.element.check(translated('description'))),
});

export interface ResumeContentIssue {
  path: (string | number)[];
  code: ResumeIssueCode;
}

/** What is missing or wrong before the content can be put online. */
export function findResumeContentIssues(content: ResumeContent): ResumeContentIssue[] {
  const result = publishableResumeContentSchema.safeParse(content);
  return (result.error?.issues ?? []).map(({ path, message }) => ({
    path: path as (string | number)[],
    code: (RESUME_ISSUE_CODES as readonly string[]).includes(message)
      ? (message as ResumeIssueCode)
      : 'required',
  }));
}

export function emptyResumeContent(): ResumeContent {
  return {
    version: 1,
    identity: {
      name: '',
      jobTitle: { fr: '', en: '' },
      location: { fr: '', en: '' },
      bio: { fr: '', en: '' },
      email: '',
      phone: '',
      links: [],
    },
    experiences: [],
    skills: [],
    languages: [],
    education: [],
    interests: [],
  };
}

/**
 * Reads a stored content, whatever its age. Before the structured format it was an empty object
 * or a free text, which is kept in the biography.
 */
export function parseResumeContent(stored: unknown): ResumeContent {
  const result = resumeContentSchema.safeParse(stored);
  if (result.success) {
    return result.data;
  }
  const content = emptyResumeContent();
  if (typeof stored === 'string') {
    content.identity.bio.fr = stored.slice(0, RESUME_LIMITS.long);
  }
  return content;
}

/** `2020`, `2016 - 2018` or `2024 - <present>`. */
export function formatResumePeriod(
  { start, end, current }: Pick<ResumeExperience, 'start' | 'end' | 'current'>,
  present: string,
): string {
  const last = current ? present : end;
  return last && last !== start ? `${start} - ${last}` : start;
}
