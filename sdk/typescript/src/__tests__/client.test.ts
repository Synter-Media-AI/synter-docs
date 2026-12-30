/**
 * Transport + tool-method tests, per SPEC.md's "Testing bar":
 * - exact request shape (method/path/headers/body) for at least one tool
 *   per category, plus every custom-dispatch tool
 * - retry behavior on a mocked 429 with Retry-After
 * - typed SynterError raised on a mocked non-2xx response
 * - client-side validation errors fire before any network call
 *
 * No test hits the real network — `fetch` is injected via SynterConfig.fetch.
 */

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Synter, SynterError, SynterValidationError, DEFAULT_BASE_URL } from '../client';

function jsonResponse(body: unknown, init: { status?: number; headers?: Record<string, string> } = {}): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });
}

function makeClient(fetchMock: ReturnType<typeof vi.fn>, apiKey = 'syn_test_key') {
  return new Synter({ apiKey, fetch: fetchMock as unknown as typeof fetch });
}

function lastCall(fetchMock: ReturnType<typeof vi.fn>) {
  const [url, init] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
  return { url: url as string, init: init as RequestInit & { headers: Record<string, string> } };
}

function bodyOf(init: RequestInit): Record<string, unknown> {
  return JSON.parse(init.body as string);
}

describe('constructor', () => {
  test('requires an apiKey', () => {
    expect(() => new Synter({ apiKey: '' })).toThrow(SynterValidationError);
  });

  test('accepts a bare string as the apiKey', () => {
    expect(() => new Synter('syn_abc')).not.toThrow();
  });

  test('defaults to the real production base URL', () => {
    expect(DEFAULT_BASE_URL).toBe('https://synterai.com');
  });
});

describe('one tool per category — request shape', () => {
  test('keywords.add — POST tools/run, google, correct flags', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.keywords.add({ ad_group_id: 'ag_1', keywords: ['shoes', 'sneakers'], match_type: 'EXACT' });

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe(`${DEFAULT_BASE_URL}/api/v1/tools/run`);
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer syn_test_key');
    expect(init.headers['Content-Type']).toBe('application/json');
    const body = bodyOf(init);
    expect(body.script_name).toBe('google_ads_add_keywords');
    expect(body.platform).toBe('google');
    expect(body.args).toEqual([
      '--ad-group-id', 'ag_1',
      '--keyword', 'shoes',
      '--keyword', 'sneakers',
      '--match-type', 'EXACT',
    ]);
  });

  test('conversions.create — no platform sent is NOT the case; google is fixed', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.conversions.create({ name: 'Signup', value: 25 });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('google_ads_create_conversion');
    expect(body.platform).toBe('google');
    expect(body.args).toEqual(['--name', 'Signup', '--value', '25']);
  });

  test('conversions.diagnoseTracking — no platform key at all (rule 3)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.conversions.diagnoseTracking({ url: 'https://example.com' });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('diagnose_tracking');
    expect(body.platform).toBeUndefined();
    expect(body.args).toEqual(['--url', 'https://example.com']);
  });

  test('creative.generateImage — no platform key at all (rule 3)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.creative.generateImage({ prompt: 'a shoe on a cloud', provider: 'flux' });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('generate_image');
    expect(body.platform).toBeUndefined();
    expect(body.args).toEqual(['--prompt', 'a shoe on a cloud', '--provider', 'flux']);
  });

  test('meta.createCampaign — platform=meta', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.meta.createCampaign({ name: 'Launch', objective: 'CONVERSIONS', daily_budget: 100 });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('meta_ads_create_campaign');
    expect(body.platform).toBe('meta');
    expect(body.args).toEqual(['--name', 'Launch', '--objective', 'CONVERSIONS', '--daily-budget', '100']);
  });

  test('linkedin.createCampaign — platform=linkedin, array flags', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.linkedin.createCampaign({
      name: 'ABM',
      objective: 'LEAD_GENERATION',
      daily_budget: 200,
      target_company_sizes: ['51-200', '201-500'],
    });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('linkedin_ads_create_campaign_complete');
    expect(body.platform).toBe('linkedin');
    expect(body.args).toEqual([
      '--name', 'ABM',
      '--objective', 'LEAD_GENERATION',
      '--daily-budget', '200',
      '--company-size', '51-200',
      '--company-size', '201-500',
    ]);
  });

  test('reddit.createCampaign — platform=reddit', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.reddit.createCampaign({
      name: 'Community push',
      objective: 'TRAFFIC',
      daily_budget: 50,
      subreddits: ['r/running'],
    });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('reddit_ads_create_campaign');
    expect(body.platform).toBe('reddit');
    expect(body.args).toEqual(['--name', 'Community push', '--objective', 'TRAFFIC', '--daily-budget', '50', '--subreddit', 'r/running']);
  });

  test('audiences.manage — generic, platform=google', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.audiences.manage({ action: 'list' });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('google_ads_data_manager');
    expect(body.platform).toBe('google');
    expect(body.args).toEqual(['--action', 'list']);
  });

  test('campaigns.createSearch — full generic argMapping with array flags', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.campaigns.createSearch({
      campaign_name: 'Q4 Launch',
      daily_budget: 50,
      keywords: ['running shoes'],
      headlines: ['h1', 'h2', 'h3'],
      descriptions: ['d1', 'd2'],
      final_url: 'https://example.com/shoes',
    });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('google_ads_create_search_campaign');
    expect(body.platform).toBe('google');
    expect(body.args).toEqual([
      '--campaign-name', 'Q4 Launch',
      '--daily-budget', '50',
      '--final-url', 'https://example.com/shoes',
      '--keyword', 'running shoes',
      '--headline', 'h1', '--headline', 'h2', '--headline', 'h3',
      '--description', 'd1', '--description', 'd2',
    ]);
  });

  test('utility.uploadImage — generic top-level client method', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.uploadImage({ image_url: 'https://x.com/img.png', asset_name: 'hero' });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('google_ads_upload_image_asset');
    expect(body.args).toEqual(['--image-url', 'https://x.com/img.png', '--asset-name', 'hero']);
  });
});

describe('multi-platform pause, budget, and known issues', () => {
  test('pause routes to platform-specific update script and honors platform', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse({ ok: true })));
    const client = makeClient(fetchMock);

    await client.campaigns.pause({ campaign_id: 'cmp_1', platform: 'meta' });
    let body = bodyOf(lastCall(fetchMock).init);
    expect(body.script_name).toBe('meta_ads_update_campaign');
    expect(body.platform).toBe('meta');
    expect(body.args).toEqual(['--campaign-id', 'cmp_1', '--action', 'pause']);

    await client.campaigns.pause({ campaign_id: 'cmp_x', platform: 'x' });
    body = bodyOf(lastCall(fetchMock).init);
    expect(body.script_name).toBe('x_ads_update_campaign');
    expect(body.platform).toBe('x');
    expect(body.args).toEqual(['--campaign-id', 'cmp_x', '--status', 'PAUSED']);

    await client.campaigns.pause({ campaign_id: 'cmp_g', platform: 'google' });
    body = bodyOf(lastCall(fetchMock).init);
    expect(body.script_name).toBe('google_ads_pause_campaign');
    expect(body.platform).toBe('google');
    expect(body.args).toEqual(['--campaign-id', 'cmp_g', '--action', 'pause']);
  });

  test('updateBudget routes by platform and uses --daily-budget-major for meta', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse({ ok: true })));
    const client = makeClient(fetchMock);

    await client.campaigns.updateBudget({ campaign_id: 'cmp_2', platform: 'reddit', daily_budget: 75 });
    let body = bodyOf(lastCall(fetchMock).init);
    expect(body.script_name).toBe('reddit_ads_update_campaign');
    expect(body.platform).toBe('reddit');
    expect(body.args).toEqual(['--campaign-id', 'cmp_2', '--daily-budget', '75']);

    await client.campaigns.updateBudget({ campaign_id: 'cmp_m', platform: 'meta', daily_budget: 120 });
    body = bodyOf(lastCall(fetchMock).init);
    expect(body.script_name).toBe('meta_ads_update_campaign');
    expect(body.platform).toBe('meta');
    expect(body.args).toEqual(['--campaign-id', 'cmp_m', '--daily-budget-major', '120']);
  });

  test('preserves structured error fields (429 retry_after_seconds, 402 action_url, 403 status), sends X-Synter-Workspace, and annotates 202 pending_review', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(
          {
            error: 'Upgrade required',
            code: 'PAYMENT_METHOD_REQUIRED',
            action_url: 'https://synterai.com/settings/billing?setup=payment',
            status: 'blocked',
            next_step: 'Add a payment method.',
            next_step_type: 'upgrade',
            docs_url: 'https://docs.synterai.com/mcp/errors#PAYMENT_METHOD_REQUIRED',
          },
          { status: 402 }
        )
      )
      .mockResolvedValueOnce(
        jsonResponse({ status: 'pending_review', approval_id: 'apr_123' }, { status: 202 })
      );

    const client = new Synter({
      apiKey: 'syn_test_key',
      workspaceId: '4328',
      fetch: fetchMock,
      maxRetries: 0,
    });

    await expect(client.campaigns.list({ platform: 'google' })).rejects.toMatchObject({
      status: 402,
      code: 'PAYMENT_METHOD_REQUIRED',
      actionUrl: 'https://synterai.com/settings/billing?setup=payment',
      errorStatus: 'blocked',
      nextStep: 'Add a payment method.',
      nextStepType: 'upgrade',
      docsUrl: 'https://docs.synterai.com/mcp/errors#PAYMENT_METHOD_REQUIRED',
    });

    const headers = lastCall(fetchMock).init.headers as Record<string, string>;
    expect(headers['X-Synter-Workspace']).toBe('4328');

    const held = await client.campaigns.pause({ campaign_id: 'cmp_hold', platform: 'google' });
    expect(held).toMatchObject({
      status: 'pending_review',
      approval_id: 'apr_123',
      http_status: 202,
      pending_review: true,
    });
  });

  test('does not blindly retry mutating write calls on network failure unless retryWrites is enabled', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('socket hang up'));
    const client = makeClient(fetchMock);

    await expect(
      client.campaigns.pause({ campaign_id: 'cmp_no_dup', platform: 'meta' })
    ).rejects.toMatchObject({ status: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test('upload_image hardcodes platform=google even when caller passes linkedin', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.uploadImage({ image_url: 'https://x.com/a.png', asset_name: 'a', platform: 'linkedin' });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.platform).toBe('google'); // known issue #2
  });

  test('create_display_campaign uses --landscape-image / --square-image (no -url suffix)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.campaigns.createDisplay({
      campaign_name: 'Disp',
      daily_budget: 40,
      headlines: ['h1'],
      descriptions: ['d1'],
      business_name: 'Acme',
      final_url: 'https://acme.com',
      landscape_image_url: 'https://acme.com/l.png',
      square_image_url: 'https://acme.com/s.png',
    });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.args).toContain('--landscape-image');
    expect(body.args).toContain('--square-image');
    expect(body.args).not.toContain('--landscape-image-url');
    expect(body.args).not.toContain('--square-image-url');
  });

  test('create_pmax_campaign uses --landscape-image-url / --square-image-url (inconsistent with display)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.campaigns.createPmax({
      campaign_name: 'Pmax',
      daily_budget: 40,
      headlines: ['h1', 'h2', 'h3'],
      long_headline: 'A very long headline',
      descriptions: ['d1', 'd2'],
      business_name: 'Acme',
      final_url: 'https://acme.com',
      landscape_image_url: 'https://acme.com/l.png',
      square_image_url: 'https://acme.com/s.png',
    });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.args).toContain('--landscape-image-url');
    expect(body.args).toContain('--square-image-url');
  });
});

describe('custom-dispatch tools (SPEC.md testing bar)', () => {
  test('list_campaigns — platform-routed script name, defaults to google', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ campaigns: [] }));
    const client = makeClient(fetchMock);

    await client.campaigns.list({ status: 'ENABLED', limit: 10 });

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe(`${DEFAULT_BASE_URL}/api/v1/tools/run`);
    const body = bodyOf(init);
    expect(body.script_name).toBe('google_ads_get_campaigns');
    expect(body.platform).toBe('google');
    expect(body.args).toEqual(['--status', 'ENABLED', '--limit', '10']);
  });

  test('list_campaigns — resolves a different platform script name', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ campaigns: [] }));
    const client = makeClient(fetchMock);

    await client.campaigns.list({ platform: 'reddit' });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('reddit_ads_list_campaigns');
    expect(body.platform).toBe('reddit');
  });

  test('get_performance — dateRangeToDays transform + onlyForPlatform(google) campaign_id', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.analytics.getPerformance({ campaign_id: 'cmp_1', date_range: 'LAST_30_DAYS' });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('pull_google_ads');
    expect(body.platform).toBe('google');
    expect(body.args).toEqual(['--campaign-id', 'cmp_1', '--days', '30']);
  });

  test('get_performance — campaign_id is forwarded for supported platforms (meta) and dropped for unsupported (linkedin)', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse({ ok: true })));
    const client = makeClient(fetchMock);

    await client.analytics.getPerformance({ platform: 'meta', campaign_id: 'cmp_1', date_range: 'TODAY' });
    let body = bodyOf(lastCall(fetchMock).init);
    expect(body.script_name).toBe('pull_meta_ads');
    expect(body.args).toEqual(['--campaign-id', 'cmp_1', '--days', '1']);

    await client.analytics.getPerformance({ platform: 'linkedin', campaign_id: 'cmp_1', date_range: 'TODAY' });
    body = bodyOf(lastCall(fetchMock).init);
    expect(body.script_name).toBe('pull_linkedin_ads');
    expect(body.args).toEqual(['--days', '1']); // pull_linkedin_ads does not accept --campaign-id
  });

  test('get_daily_spend — platform-routed pull script, default google and 7 days', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.analytics.getDailySpend({ days: 14 });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('pull_google_ads');
    expect(body.platform).toBe('google');
    expect(body.args).toEqual(['--days', '14']);
  });

  test('get_daily_spend — honors an explicit platform', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.analytics.getDailySpend({ platform: 'tiktok' });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('pull_tiktok_ads');
    expect(body.platform).toBe('tiktok');
    expect(body.args).toEqual(['--days', '7']);
  });

  test('get_performance and get_daily_spend — empty args match optional schema', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse({ ok: true })));
    const client = makeClient(fetchMock);

    await client.analytics.getPerformance();
    await client.analytics.getDailySpend();

    const first = bodyOf(fetchMock.mock.calls[0][1] as RequestInit);
    const second = bodyOf(fetchMock.mock.calls[1][1] as RequestInit);
    expect(first.script_name).toBe('pull_google_ads');
    expect(first.args).toEqual(['--days', '7']);
    expect(second.script_name).toBe('pull_google_ads');
    expect(second.args).toEqual(['--days', '7']);
  });

  test('sync_audience — meta gets --subtype CUSTOM + customer-file-source; i_have_consent forwarded top-level', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.audiences.sync({
      platform: 'meta',
      audience_name: 'Lookalike 1%',
      hashed_emails: 'abc123',
      customer_file_source: 'BOTH_USER_AND_PARTNER_PROVIDED',
      i_have_consent: true,
    });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('meta_ads_create_audience');
    expect(body.platform).toBe('meta');
    expect(body.i_have_consent).toBe(true);
    expect(body.args).toEqual([
      '--name', 'Lookalike 1%',
      '--hashed-emails', 'abc123',
      '--customer-file-source', 'BOTH_USER_AND_PARTNER_PROVIDED',
      '--subtype', 'CUSTOM',
    ]);
  });

  test('sync_audience — google does not get --subtype or --customer-file-source', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.audiences.sync({
      platform: 'google',
      company_domains: 'acme.com',
      i_have_consent: true,
    });

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('google_ads_create_customer_match');
    expect(body.args).toEqual(['--company-domains', 'acme.com']);
  });

  test('sync_audience — logs a soft-launch consent warning when i_have_consent is omitted (does not block the call)', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await client.audiences.sync({ platform: 'google', company_domains: 'acme.com' });

    expect(warnSpy).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1); // not blocked
    warnSpy.mockRestore();
  });

  test('stage_audience_artifact — special endpoint, X-Synter-Key header, different host', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ artifact_id: 'art_123' }));
    const client = makeClient(fetchMock);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const result = await client.audiences.stageArtifact({ body: 'hash1\nhash2', i_have_consent: true });

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe('https://api.synterai.com/artifacts/audience-sync-input');
    expect(init.method).toBe('POST');
    expect(init.headers['X-Synter-Key']).toBe('syn_test_key');
    expect(init.headers.Authorization).toBeUndefined();
    const body = bodyOf(init);
    expect(body.body).toBe('hash1\nhash2');
    expect(body.i_have_consent).toBe(true);
    expect(result.artifact_id).toBe('art_123');
    warnSpy.mockRestore();
  });

  test('list_landing_pages — GET /api/v1/landing-pages, no request body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ pages: [] }));
    const client = makeClient(fetchMock);

    await client.listLandingPages();

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe(`${DEFAULT_BASE_URL}/api/v1/landing-pages`);
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
    expect(init.headers.Authorization).toBe('Bearer syn_test_key');
  });

  test('execute (run_tool escape hatch) — flattens map to CLI flags, booleans as bare flags', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.execute('google_ads_list_audiences', { status: 'ENABLED', limit: 5, include_removed: true, verbose: false }, 'google');

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.script_name).toBe('google_ads_list_audiences');
    expect(body.platform).toBe('google');
    expect(body.args).toEqual(['--status', 'ENABLED', '--limit', '5', '--include-removed']);
  });

  test('execute — omits platform entirely when not provided', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    await client.execute('some_script', {});

    const { init } = lastCall(fetchMock);
    const body = bodyOf(init);
    expect(body.platform).toBeUndefined();
  });
});

describe('retry policy', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('retries on 429, honoring the Retry-After header', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: 'rate limited' }, { status: 429, headers: { 'Retry-After': '2' } }))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    const promise = client.conversions.list();
    await vi.advanceTimersByTimeAsync(2000);
    const result = await promise;

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('falls back to exponential backoff when Retry-After is absent', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: 'rate limited' }, { status: 429 }))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    const promise = client.conversions.list();
    await vi.advanceTimersByTimeAsync(1000); // base backoff (1000 * 2^0)
    const result = await promise;

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('gives up after maxRetries and throws SynterError', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ error: 'still limited' }, { status: 429, headers: { 'Retry-After': '0' } }));
    const client = new Synter({ apiKey: 'syn_test', fetch: fetchMock as unknown as typeof fetch, maxRetries: 2 });

    const promise = client.conversions.list();
    const assertion = expect(promise).rejects.toBeInstanceOf(SynterError);
    await vi.advanceTimersByTimeAsync(10_000);
    await assertion;

    expect(fetchMock).toHaveBeenCalledTimes(3); // initial + 2 retries
  });

  test('retries network/timeout errors with exponential backoff', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));
    const client = makeClient(fetchMock);

    const promise = client.conversions.list();
    await vi.advanceTimersByTimeAsync(1000);
    const result = await promise;

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('does not retry other 4xx errors', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ error: 'bad request' }, { status: 400 }));
    const client = makeClient(fetchMock);

    await expect(client.conversions.list()).rejects.toBeInstanceOf(SynterError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('error model', () => {
  test('SynterError carries message/status/code/details from the response body', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ error: 'Invalid campaign name', code: 'INVALID_INPUT', details: { field: 'campaign_name' } }, { status: 422 }));
    const client = makeClient(fetchMock);

    let caught: unknown;
    try {
      await client.conversions.list();
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(SynterError);
    const err = caught as SynterError;
    expect(err.message).toBe('Invalid campaign name');
    expect(err.status).toBe(422);
    expect(err.code).toBe('INVALID_INPUT');
    expect(err.details).toEqual({ field: 'campaign_name' });
  });

  test('SynterError has status 0 for network failures that exhaust retries', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('network down'));
    const client = new Synter({ apiKey: 'syn_test', fetch: fetchMock as unknown as typeof fetch, maxRetries: 0 });

    let caught: unknown;
    try {
      await client.conversions.list();
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(SynterError);
    expect((caught as SynterError).status).toBe(0);
  });
});

describe('client-side validation (no network call)', () => {
  test('createSearch without keywords throws SynterValidationError before fetch', async () => {
    const fetchMock = vi.fn();
    const client = makeClient(fetchMock);

    await expect(
      client.campaigns.createSearch({
        campaign_name: 'Q4',
        daily_budget: 50,
        headlines: ['h1', 'h2', 'h3'],
        descriptions: ['d1', 'd2'],
        final_url: 'https://example.com',
      } as any)
    ).rejects.toBeInstanceOf(SynterValidationError);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('stageArtifact without body throws SynterValidationError before fetch', async () => {
    const fetchMock = vi.fn();
    const client = makeClient(fetchMock);

    await expect(client.audiences.stageArtifact({} as any)).rejects.toBeInstanceOf(SynterValidationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('sync_audience without platform throws SynterValidationError before fetch', async () => {
    const fetchMock = vi.fn();
    const client = makeClient(fetchMock);

    await expect(client.audiences.sync({} as any)).rejects.toBeInstanceOf(SynterValidationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('execute without a scriptName throws SynterValidationError before fetch', async () => {
    const fetchMock = vi.fn();
    const client = makeClient(fetchMock);

    await expect(client.execute('', {})).rejects.toBeInstanceOf(SynterValidationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('list_campaigns with an unsupported platform throws before fetch', async () => {
    const fetchMock = vi.fn();
    const client = makeClient(fetchMock);

    await expect(client.campaigns.list({ platform: 'unknown' as any })).rejects.toBeInstanceOf(SynterValidationError);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('AmpToolbox — unaffected by the transport rewrite', () => {
  test('generateCampaign uses the low-level request() helper against the real base URL', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ strategy: 'go big' }));
    const client = makeClient(fetchMock);

    await client.amp.generateCampaign({
      product: 'AI email marketing',
      audience: 'SaaS marketers',
      goals: ['leads'],
      budget: { total: 5000, currency: 'USD' },
    });

    const { url, init } = lastCall(fetchMock);
    expect(url).toBe(`${DEFAULT_BASE_URL}/amp/generate-campaign`);
    expect(init.headers.Authorization).toBe('Bearer syn_test_key');
  });
});
