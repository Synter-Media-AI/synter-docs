import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Synter } from '../client';

describe('endpoint defaults and overrides', () => {
  beforeEach(() => {
    vi.stubEnv('SYNTER_API_URL', '');
    vi.stubEnv('SYNTER_ARTIFACT_API_URL', '');
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  test.each([
    ['https://synterai.com', 'https://api.synterai.com', false],
    ['https://syntermedia.ai', 'https://api.syntermedia.ai', true],
    ['https://custom.example', 'https://artifacts.example', true],
  ])('sends all transport paths to %s and %s', async (api, artifact, override) => {
    if (override) {
      vi.stubEnv('SYNTER_API_URL', api);
      vi.stubEnv('SYNTER_ARTIFACT_API_URL', artifact);
    }
    const fetchMock = vi.fn().mockImplementation(async () => new Response('{}', { status: 200 }));
    const client = new Synter({ apiKey: 'syn_test_key', fetch: fetchMock });
    await client.runTool('list_connected_accounts');
    await client.listLandingPages();
    await client.audiences.stageArtifact({ body: 'hash', i_have_consent: true });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      `${api}/api/v1/tools/run`, `${api}/api/v1/landing-pages`, `${artifact}/artifacts/audience-sync-input`,
    ]);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer syn_test_key');
    expect(fetchMock.mock.calls[2][1].headers['X-Synter-Key']).toBe('syn_test_key');
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBeUndefined();
  });

  test('explicit options take precedence over environment overrides', async () => {
    vi.stubEnv('SYNTER_API_URL', 'https://ignored.example');
    vi.stubEnv('SYNTER_ARTIFACT_API_URL', 'https://ignored-artifacts.example');
    const fetchMock = vi.fn().mockImplementation(async () => new Response('{}', { status: 200 }));
    const client = new Synter({
      apiKey: 'syn_test_key', fetch: fetchMock,
      baseUrl: 'https://syntermedia.ai', artifactBaseUrl: 'https://api.syntermedia.ai',
    });
    await client.runTool('list_connected_accounts');
    await client.audiences.stageArtifact({ body: 'hash', i_have_consent: true });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://syntermedia.ai/api/v1/tools/run', 'https://api.syntermedia.ai/artifacts/audience-sync-input',
    ]);
  });

  test('constructs without a Node.js process global', () => {
    let client: Synter;
    vi.stubGlobal('process', undefined);
    try {
      client = new Synter({ apiKey: 'syn_test_key', fetch: vi.fn() });
    } finally {
      vi.unstubAllGlobals();
    }
    expect(client.getArtifactBaseUrl()).toBe('https://api.synterai.com');
  });
});
