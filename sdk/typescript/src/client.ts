/**
 * Main Synter SDK client.
 *
 * Transport per SPEC.md: nearly every tool dispatches through
 * `POST /api/v1/tools/run` on `https://synterai.com` with
 * `{ script_name, args, platform? }`, auth via `Authorization: Bearer <key>`.
 * Two tools bypass that dispatcher (`list_landing_pages`, `stage_audience_artifact`)
 * — see `resources/audiences.ts` and `listLandingPages` below.
 */

import { SynterError, SynterValidationError } from './errors';
import { flattenArgsToFlags } from './internal/arg-mapping';
import { CampaignsResource } from './resources/campaigns';
import { AnalyticsResource } from './resources/analytics';
import { KeywordsResource } from './resources/keywords';
import { ConversionsResource } from './resources/conversions';
import { CreativeResource } from './resources/creative';
import { MetaResource } from './resources/meta';
import { LinkedInResource } from './resources/linkedin';
import { RedditResource } from './resources/reddit';
import { AudiencesResource } from './resources/audiences';
import { ShieldResource } from './resources/shield';
import { AngstromResource } from './resources/angstrom';
import { SkillsResource } from './resources/skills';
import { VisibilityResource } from './resources/visibility';
import { AmpToolbox, type AmpToolboxConfig } from './toolbox/amp-tools';

export { SynterError, SynterValidationError } from './errors';

/** Real, production base URL — see SPEC.md's "Transport" section. */
export const DEFAULT_BASE_URL = 'https://synterai.com';
export const DEFAULT_ARTIFACT_BASE_URL = 'https://api.synterai.com';

const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_RETRIES = 3;
const RETRY_BASE_MS = 1_000;
const RETRY_CAP_MS = 10_000;

export interface SynterConfig {
  /** `syn_` + 32 base64url characters, issued at synterai.com/developer. */
  apiKey: string;
  /** Primary API URL. Takes precedence over SYNTER_API_URL in Node.js. */
  baseUrl?: string;
  /** Artifact API URL. Takes precedence over SYNTER_ARTIFACT_API_URL in Node.js. */
  artifactBaseUrl?: string;
  /** Optional workspace ID sent via `X-Synter-Workspace` (falls back to `SYNTER_WORKSPACE_ID`). */
  workspaceId?: string;
  /** Request timeout in ms. Default 30000 (30s), per SPEC.md. */
  timeout?: number;
  /** Max retry attempts for 429s and idempotent network/timeout errors. Default 3, per SPEC.md. */
  maxRetries?: number;
  /** Whether to retry mutating/write tool calls after ambiguous network/timeout errors. Default false (prevents duplicate spend mutations). */
  retryWrites?: boolean;
  /** Inject a custom `fetch` implementation — primarily for testing without a real network. */
  fetch?: typeof fetch;
}

function backoffMs(attempt: number): number {
  return Math.min(RETRY_BASE_MS * 2 ** attempt, RETRY_CAP_MS);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface UploadImageInput {
  /** Source image URL. */
  image_url: string;
  /** Asset name for organization. */
  asset_name: string;
  /**
   * Optional platform hint (google/meta/linkedin).
   *
   * KNOWN ISSUE (see SPEC.md "Known issues" #2, catalog.json `knownIssues`):
   * live dispatch hardcodes `platform=google` unconditionally regardless of
   * this value. Preserved verbatim — not silently "fixed" here.
   */
  platform?: 'google' | 'meta' | 'linkedin';
}

export class Synter {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly artifactBaseUrl: string;
  private readonly workspaceId?: string;
  private readonly timeout: number;
  private readonly maxRetries: number;
  private readonly retryWrites: boolean;
  private readonly fetchImpl: typeof fetch;

  public readonly campaigns: CampaignsResource;
  public readonly analytics: AnalyticsResource;
  public readonly keywords: KeywordsResource;
  public readonly conversions: ConversionsResource;
  public readonly creative: CreativeResource;
  public readonly meta: MetaResource;
  public readonly linkedin: LinkedInResource;
  public readonly reddit: RedditResource;
  public readonly audiences: AudiencesResource;
  public readonly shield: ShieldResource;
  public readonly angstrom: AngstromResource;
  public readonly skills: SkillsResource;
  public readonly visibility: VisibilityResource;
  /** AI-powered advertising toolbox for Amp integration — unchanged, out of scope for the transport rewrite. */
  public readonly amp: AmpToolbox;

  constructor(config: SynterConfig | string, ampConfig?: AmpToolboxConfig) {
    const fullConfig = typeof config === 'string' ? { apiKey: config } : config;

    if (!fullConfig?.apiKey) {
      throw new SynterValidationError('`apiKey` is required to construct a Synter client.', 'apiKey');
    }

    this.apiKey = fullConfig.apiKey;
    const env = typeof process !== 'undefined' ? process.env : undefined;
    this.baseUrl = fullConfig.baseUrl ?? (env?.SYNTER_API_URL || DEFAULT_BASE_URL);
    this.artifactBaseUrl = fullConfig.artifactBaseUrl ?? (env?.SYNTER_ARTIFACT_API_URL || DEFAULT_ARTIFACT_BASE_URL);
    this.workspaceId = fullConfig.workspaceId ?? (env?.SYNTER_WORKSPACE_ID || undefined);
    this.timeout = fullConfig.timeout ?? DEFAULT_TIMEOUT_MS;
    this.maxRetries = fullConfig.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.retryWrites = fullConfig.retryWrites ?? false;
    this.fetchImpl = fullConfig.fetch ?? globalThis.fetch.bind(globalThis);

    this.campaigns = new CampaignsResource(this);
    this.analytics = new AnalyticsResource(this);
    this.keywords = new KeywordsResource(this);
    this.conversions = new ConversionsResource(this);
    this.creative = new CreativeResource(this);
    this.meta = new MetaResource(this);
    this.linkedin = new LinkedInResource(this);
    this.reddit = new RedditResource(this);
    this.audiences = new AudiencesResource(this);
    this.shield = new ShieldResource(this);
    this.angstrom = new AngstromResource(this);
    this.skills = new SkillsResource(this);
    this.visibility = new VisibilityResource(this);
    this.amp = new AmpToolbox(this, ampConfig);
  }

  // ---------------------------------------------------------------------
  // Primary dispatcher: POST /api/v1/tools/run
  // ---------------------------------------------------------------------

  /**
   * Low-level dispatcher used by every typed resource method. Not usually
   * called directly by SDK consumers — use `execute()` for the public
   * escape hatch, or a typed resource method for everything else.
   */
  async runTool(
    scriptName: string,
    args: string[] = [],
    platform?: string,
    options: { isWrite?: boolean } = {}
  ): Promise<Record<string, unknown>> {
    const body: Record<string, unknown> = { script_name: scriptName, args };
    if (platform !== undefined) {
      body.platform = platform;
    }

    return this.sendWithRetry<Record<string, unknown>>(
      `${this.baseUrl}/api/v1/tools/run`,
      {
        method: 'POST',
        headers: this.authHeaders(),
        body: JSON.stringify(body),
      },
      { retryNetwork: !options.isWrite || this.retryWrites }
    );
  }

  /**
   * Universal escape hatch mirroring the `run_tool` catalog tool: run any
   * of the 140+ backend scripts by name. `args` is an idiomatic flag-name
   * map (not a raw CLI string array) — converted internally the same way
   * every other typed method builds its wire args.
   */
  async execute(
    scriptName: string,
    args: Record<string, string | number | boolean> = {},
    platform?: string
  ): Promise<Record<string, unknown>> {
    if (!scriptName) {
      throw new SynterValidationError('`scriptName` is required.', 'script_name');
    }
    return this.runTool(scriptName, flattenArgsToFlags(args), platform);
  }

  // ---------------------------------------------------------------------
  // `utility` category — per SPEC.md's naming table these live at the
  // top level of the client, not under a nested namespace.
  // ---------------------------------------------------------------------

  /** List all connected ad accounts across platforms. */
  async listAdAccounts(): Promise<Record<string, unknown>> {
    return this.runTool('google_ads_get_customers', [], 'google');
  }

  /**
   * Upload an image as an asset for use in ads.
   *
   * KNOWN ISSUE (SPEC.md "Known issues" #2): live dispatch hardcodes
   * `platform=google` regardless of `input.platform`. Preserved verbatim.
   */
  async uploadImage(input: UploadImageInput): Promise<Record<string, unknown>> {
    if (!input?.image_url) {
      throw new SynterValidationError('`image_url` is required.', 'image_url');
    }
    if (!input?.asset_name) {
      throw new SynterValidationError('`asset_name` is required.', 'asset_name');
    }
    const args = ['--image-url', input.image_url, '--asset-name', input.asset_name];
    return this.runTool('google_ads_upload_image_asset', args, 'google');
  }

  /**
   * List all landing pages for the authenticated workspace.
   *
   * Bypasses the primary `tools/run` dispatcher — special endpoint per
   * SPEC.md/catalog.json `transport.special`: `GET /api/v1/landing-pages`.
   */
  async listLandingPages(): Promise<Record<string, unknown>> {
    return this.sendWithRetry<Record<string, unknown>>(`${this.baseUrl}/api/v1/landing-pages`, {
      method: 'GET',
      headers: this.authHeaders(),
    });
  }

  // ---------------------------------------------------------------------
  // Internals used by resource classes and AmpToolbox
  // ---------------------------------------------------------------------

  private authHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
    };
    if (this.workspaceId) {
      headers['X-Synter-Workspace'] = this.workspaceId;
    }
    return headers;
  }

  /** Artifact host used by audience staging. */
  getArtifactBaseUrl(): string {
    return this.artifactBaseUrl;
  }

  /** The raw API key, for tools that need a non-Bearer header. */
  getApiKey(): string {
    return this.apiKey;
  }

  /**
   * Low-level generic HTTP helper retained for `AmpToolbox` and any other
   * advanced/internal callers that need to hit an arbitrary path relative
   * to the configured base URL, with the same retry/timeout/error
   * semantics as the primary dispatcher.
   */
  async request<T = unknown>(
    method: string,
    path: string,
    options: { body?: unknown; query?: Record<string, unknown>; headers?: Record<string, string> } = {}
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}${path}`);
    if (options.query) {
      for (const [key, value] of Object.entries(options.query)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return this.sendWithRetry<T>(url.toString(), {
      method,
      headers: { ...this.authHeaders(), ...options.headers },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  }

  /**
   * Sends a request to an arbitrary absolute URL with arbitrary headers —
   * used by the two special-endpoint tools (`list_landing_pages` uses
   * `request`/`runTool` against the default base URL; `stage_audience_artifact`
   * needs a different host and a different auth header entirely).
   */
  async sendAbsolute<T = unknown>(
    url: string,
    init: { method: string; headers: Record<string, string>; body?: string }
  ): Promise<T> {
    return this.sendWithRetry<T>(url, init);
  }

  /**
   * Core transport: timeout + retry policy from SPEC.md — up to 3 retries,
   * exponential backoff (1s base, 10s cap), retrying only 429 (honoring
   * `Retry-After`) and network/timeout errors. Never retries other 4xx
   * (or 5xx — not listed in SPEC.md's `retryOn`).
   */
  private async sendWithRetry<T>(
    url: string,
    init: { method: string; headers: Record<string, string>; body?: string },
    policy: { retryNetwork?: boolean } = {}
  ): Promise<T> {
    const allowNetworkRetry = policy.retryNetwork ?? true;
    let attempt = 0;

    for (;;) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeout);
      let response: Response;

      try {
        response = await this.fetchImpl(url, { ...init, signal: controller.signal });
      } catch (err) {
        clearTimeout(timer);
        if (!allowNetworkRetry || attempt >= this.maxRetries) {
          const message = err instanceof Error ? err.message : 'Network request failed.';
          throw new SynterError(message, 0, null, null);
        }
        await sleep(backoffMs(attempt));
        attempt += 1;
        continue;
      }
      clearTimeout(timer);

      if (response.status === 429) {
        let rateLimitBody: Record<string, unknown> | null = null;
        try {
          const parsed = await response.clone().json();
          if (parsed && typeof parsed === 'object') {
            rateLimitBody = parsed as Record<string, unknown>;
          }
        } catch {
          // Non-JSON 429 body
        }
        const retryAfterHeader = response.headers.get('Retry-After');
        const headerSeconds = retryAfterHeader !== null ? Number(retryAfterHeader) : NaN;
        const bodySeconds =
          rateLimitBody && typeof rateLimitBody.retry_after_seconds === 'number'
            ? rateLimitBody.retry_after_seconds
            : NaN;
        const resolvedRetryAfter = Number.isFinite(headerSeconds)
          ? headerSeconds
          : Number.isFinite(bodySeconds)
            ? bodySeconds
            : null;

        if (attempt >= this.maxRetries) {
          throw await this.toSynterError(response, resolvedRetryAfter);
        }
        const delayMs =
          resolvedRetryAfter !== null
            ? Math.max(0, resolvedRetryAfter) * 1000
            : backoffMs(attempt);
        await sleep(delayMs);
        attempt += 1;
        continue;
      }

      if (!response.ok) {
        throw await this.toSynterError(response);
      }

      if (response.status === 204) {
        return undefined as T;
      }

      const payload = (await response.json()) as T;
      if (
        response.status === 202 &&
        payload &&
        typeof payload === 'object' &&
        !Array.isArray(payload)
      ) {
        const record = payload as Record<string, unknown>;
        return {
          ...record,
          http_status: 202,
          pending_review: record.status === 'pending_review' || Boolean(record.pending_review),
        } as T;
      }
      return payload;
    }
  }

  private async toSynterError(
    response: Response,
    parsedRetryAfterSeconds?: number | null
  ): Promise<SynterError> {
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      // Non-JSON error body — fall through to statusText.
    }
    const record =
      body && typeof body === 'object' && !Array.isArray(body)
        ? (body as Record<string, unknown>)
        : {};
    const message =
      (typeof record.error === 'string' && record.error) ||
      (typeof record.message === 'string' && record.message) ||
      response.statusText ||
      'Request failed.';
    const code = typeof record.code === 'string' ? record.code : null;
    const details =
      record.details && typeof record.details === 'object' && !Array.isArray(record.details)
        ? (record.details as Record<string, unknown>)
        : null;
    const headerRetryAfter = response.headers.get('Retry-After');
    const headerNum = headerRetryAfter !== null ? Number(headerRetryAfter) : NaN;
    const retryAfterSeconds =
      parsedRetryAfterSeconds ??
      (typeof record.retry_after_seconds === 'number'
        ? record.retry_after_seconds
        : Number.isFinite(headerNum)
          ? headerNum
          : null);
    const actionUrl = typeof record.action_url === 'string' ? record.action_url : null;
    const errorStatus = typeof record.status === 'string' ? record.status : null;
    const nextStep = typeof record.next_step === 'string' ? record.next_step : null;
    const nextStepType = typeof record.next_step_type === 'string' ? record.next_step_type : null;
    const docsUrl = typeof record.docs_url === 'string' ? record.docs_url : null;

    return new SynterError(message, response.status, code, details, {
      retryAfterSeconds,
      actionUrl,
      errorStatus,
      nextStep,
      nextStepType,
      docsUrl,
      body: Object.keys(record).length > 0 ? record : null,
    });
  }
}

export default Synter;
