import { uniqueUser } from '@repo/e2e-support';
import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { request } from './context.js';

const user = uniqueUser();

describe('feature flags', () => {
  it('requires a token to write', async () => {
    const response = await request('POST', '/api/feature-flags', {
      body: { key: `e2e-${randomUUID()}`, enabled: true },
    });

    expect(response.status).toBe(401);
  });

  it('answers 409 when the key is taken', async () => {
    const body = { key: `e2e-${randomUUID()}`, enabled: true };
    await request('POST', '/api/feature-flags', { user, body });

    const response = await request('POST', '/api/feature-flags', { user, body });

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ title: 'Conflict', status: 409 });
  });

  it('lists the flags by key', async () => {
    const suffix = randomUUID();
    for (const key of [`e2e-b-${suffix}`, `e2e-a-${suffix}`]) {
      await request('POST', '/api/feature-flags', { user, body: { key, enabled: false } });
    }

    const flags = (await (await request('GET', '/api/feature-flags')).json()) as { key: string }[];

    expect(flags.map(({ key }) => key).filter((key) => key.endsWith(suffix))).toEqual([
      `e2e-a-${suffix}`,
      `e2e-b-${suffix}`,
    ]);
  });

  it('creates and toggles a flag, listed publicly', async () => {
    const key = `e2e-${randomUUID()}`;

    const created = await request('POST', '/api/feature-flags', {
      user,
      body: { key, enabled: true },
    });
    const toggled = await request('PATCH', `/api/feature-flags/${key}`, {
      user,
      body: { enabled: false },
    });
    const list = await request('GET', '/api/feature-flags');

    expect(created.status).toBe(201);
    expect(toggled.status).toBe(200);
    expect(await list.json()).toContainEqual({ key, enabled: false });
  });
});
