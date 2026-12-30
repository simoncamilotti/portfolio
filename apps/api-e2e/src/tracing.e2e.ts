import {
  E2E_AUDIENCE,
  issuerFromEnv,
  readE2eEnv,
  type RunningApi,
  signAccessToken,
  startApi,
  uniqueUser,
} from '@repo/e2e-support';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, inject, it, vi } from 'vitest';

interface Span {
  name: string;
  traceId: string;
}

interface OtlpTraces {
  resourceSpans: { scopeSpans: { spans: Span[] }[] }[];
}

/** Listens on a free port and returns it. */
async function listen(server: Server): Promise<number> {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  return (server.address() as AddressInfo).port;
}

async function findFreePort(): Promise<number> {
  const server = createServer();
  const port = await listen(server);
  await new Promise((resolve) => server.close(resolve));
  return port;
}

// An incompatible OpenTelemetry version silences an instrumentation without any error: only the
// exported spans tell.
describe('tracing', () => {
  const spans: Span[] = [];
  const collector = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk: Buffer) => (body += chunk.toString()));
    request.on('end', () => {
      if (request.url === '/v1/traces') {
        for (const { scopeSpans } of (JSON.parse(body) as OtlpTraces).resourceSpans) {
          spans.push(...scopeSpans.flatMap((scope) => scope.spans));
        }
      }
      response.setHeader('Content-Type', 'application/json');
      response.end('{}');
    });
  });
  const issuer = issuerFromEnv({
    E2E_OIDC_ISSUER_URL: inject('issuerUrl'),
    E2E_OIDC_PRIVATE_JWK: inject('issuerPrivateJwk'),
  });
  let api: RunningApi;

  beforeAll(async () => {
    const env = readE2eEnv();
    api = await startApi({
      workspaceRoot: fileURLToPath(new URL('../../..', import.meta.url)),
      port: await findFreePort(),
      databaseUrl: env.E2E_DATABASE_URL ?? '',
      issuerUrl: issuer.url,
      audience: E2E_AUDIENCE,
      smtpUrl: env.E2E_SMTP_URL,
      webUrls: [],
      recaptchaVerifyUrl: issuer.url,
      timeoutMs: env.E2E_API_TIMEOUT_MS,
      env: {
        OTEL_EXPORTER_OTLP_ENDPOINT: `http://localhost:${await listen(collector)}`,
        OTEL_BSP_SCHEDULE_DELAY: '100',
      },
    });
  });

  afterAll(async () => {
    await api?.stop();
    collector.closeAllConnections();
    await new Promise((resolve) => collector.close(resolve));
  });

  it('exports the spans of Prisma and of PostgreSQL in the trace of the request', async () => {
    const token = await signAccessToken(issuer, uniqueUser());
    const response = await fetch(`${api.url}/api/resumes`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status).toBe(200);

    await vi.waitFor(
      () => {
        const traceId = spans.find(({ name }) => name.startsWith('GET'))?.traceId;
        const names = spans.filter((span) => span.traceId === traceId).map(({ name }) => name);
        expect(names).toContainEqual(expect.stringMatching(/^prisma:client:operation/));
        expect(names).toContainEqual(expect.stringMatching(/^pg/));
      },
      { timeout: 10_000, interval: 200 },
    );
  });
});
