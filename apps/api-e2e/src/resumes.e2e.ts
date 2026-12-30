import { completeResumeContent, uniqueUser } from '@repo/e2e-support';
import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { request, uniqueTitle } from './context.js';

interface Resume {
  id: string;
  title: string;
  content: unknown;
  isPublic: boolean;
  hasUnpublishedChanges: boolean;
  revision: number;
}

const user = uniqueUser();

async function createResume(overrides: Record<string, unknown> = {}): Promise<Resume> {
  const response = await request('POST', '/api/resumes', {
    user,
    body: { title: uniqueTitle('CV'), ...overrides },
  });
  expect(response.status).toBe(201);
  return (await response.json()) as Resume;
}

const setPublic = (id: string, isPublic: boolean) =>
  request('PATCH', `/api/resumes/${id}/public`, { user, body: { isPublic } });

const readPublic = async () => {
  const response = await request('GET', '/api/resumes/public');
  return { status: response.status, body: await response.text() };
};

describe('resumes', () => {
  let resume: Resume;

  beforeEach(async () => {
    resume = await createResume();
  });

  it('requires a token on the protected routes', async () => {
    const routes: [string, string][] = [
      ['POST', '/api/resumes'],
      ['GET', '/api/resumes'],
      ['GET', `/api/resumes/${resume.id}`],
      ['PATCH', `/api/resumes/${resume.id}`],
      ['PATCH', `/api/resumes/${resume.id}/public`],
      ['DELETE', `/api/resumes/${resume.id}`],
    ];
    for (const [method, path] of routes) {
      const body = method === 'GET' || method === 'DELETE' ? undefined : {};
      expect((await request(method, path, { body })).status, `${method} ${path}`).toBe(401);
    }
  });

  it('creates a resume', async () => {
    const title = uniqueTitle('CV');

    const response = await request('POST', '/api/resumes', {
      user,
      body: { title, description: 'Description' },
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ title, description: 'Description' });
  });

  it.each([{ title: 'ab' }, { title: 'CV', content: 'Texte' }])(
    'rejects the invalid resume %j',
    async (body) => {
      expect((await request('POST', '/api/resumes', { user, body })).status).toBe(400);
    },
  );

  it('lists the created resume', async () => {
    const response = await request('GET', '/api/resumes', { user });

    expect(response.status).toBe(200);
    expect(await response.json()).toContainEqual(
      expect.objectContaining({ id: resume.id, title: resume.title }),
    );
  });

  it('lists the most recent resume first, even after an update', async () => {
    const newer = await createResume();
    await request('PATCH', `/api/resumes/${resume.id}`, {
      user,
      body: { title: uniqueTitle('CV modifié') },
    });

    const resumes = (await (await request('GET', '/api/resumes', { user })).json()) as Resume[];

    const created = resumes.map(({ id }) => id).filter((id) => [resume.id, newer.id].includes(id));
    expect(created).toEqual([newer.id, resume.id]);
  });

  it('reads a resume, and answers 404 for an unknown one', async () => {
    const found = await request('GET', `/api/resumes/${resume.id}`, { user });
    const missing = await request('GET', `/api/resumes/${randomUUID()}`, { user });

    expect(found.status).toBe(200);
    expect(await found.json()).toMatchObject({ id: resume.id, title: resume.title });
    expect(missing.status).toBe(404);
  });

  it('updates a resume', async () => {
    const title = uniqueTitle('CV modifié');
    const content = completeResumeContent(title);

    const response = await request('PATCH', `/api/resumes/${resume.id}`, {
      user,
      body: { title, content, revision: resume.revision },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      title,
      content,
      revision: resume.revision + 1,
    });
  });

  it('refuses an update based on an old revision', async () => {
    const update = () =>
      request('PATCH', `/api/resumes/${resume.id}`, {
        user,
        body: { title: uniqueTitle('CV'), revision: resume.revision },
      });

    expect((await update()).status).toBe(200);
    expect((await update()).status).toBe(409);
  });

  it('refuses to publish an incomplete resume, naming the fields', async () => {
    const response = await setPublic(resume.id, true);

    expect(response.status).toBe(400);
    expect(((await response.json()) as { errors: unknown[] }).errors).toContainEqual({
      path: 'content.identity.jobTitle.en',
      message: 'required',
    });
  });

  it('serves the online version without a token, not the draft', async () => {
    const online = randomUUID();
    const draft = randomUUID();
    const { id } = await createResume({ content: completeResumeContent(online) });
    expect((await setPublic(id, true)).status).toBe(200);

    const updated = await request('PATCH', `/api/resumes/${id}`, {
      user,
      body: { content: completeResumeContent(draft) },
    });

    expect(await updated.json()).toMatchObject({ isPublic: true, hasUnpublishedChanges: true });
    const before = await readPublic();
    expect(before.status).toBe(200);
    expect(before.body).toContain(`Biographie ${online}`);
    expect(before.body).toContain(`Biography ${online}`);
    expect(before.body).not.toContain(draft);

    const published = await setPublic(id, true);

    expect(await published.json()).toMatchObject({ isPublic: true, hasUnpublishedChanges: false });
    expect((await readPublic()).body).toContain(`Biographie ${draft}`);
  });

  it('keeps the e-mail address and the phone number out of the public response', async () => {
    const content = completeResumeContent(randomUUID());
    const { id } = await createResume({ content });
    await setPublic(id, true);

    const { body } = await readPublic();

    expect(body).toContain(content.identity.name);
    expect(body).not.toContain(content.identity.email);
    expect(body).not.toContain(content.identity.phone);
  });

  it('keeps a single public resume, and none once it is unpublished', async () => {
    const first = await createResume({ content: completeResumeContent('A') });
    const second = await createResume({ content: completeResumeContent('B') });
    await setPublic(first.id, true);
    await setPublic(second.id, true);

    const resumes = (await (await request('GET', '/api/resumes', { user })).json()) as Resume[];
    expect(resumes.filter(({ isPublic }) => isPublic).map(({ id }) => id)).toEqual([second.id]);

    await setPublic(second.id, false);
    expect((await readPublic()).status).toBe(404);
  });

  it('deletes a resume, then answers 404', async () => {
    const deleted = await request('DELETE', `/api/resumes/${resume.id}`, { user });
    const again = await request('DELETE', `/api/resumes/${resume.id}`, { user });

    expect(deleted.status).toBe(204);
    expect(again.status).toBe(404);
  });
});
