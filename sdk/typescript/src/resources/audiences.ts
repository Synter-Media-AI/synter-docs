/**
 * `audiences` category — catalog.json tools: stage_audience_artifact
 * (custom handler, special endpoint), sync_audience (custom handler,
 * argBuildingRules), manage_audience (generic argMapping).
 */

import type { Synter } from '../client';
import { buildArgsFromMapping, type ArgMappingEntry } from '../internal/arg-mapping';
import { SynterValidationError } from '../errors';
import type { AdPlatform } from './shared-types';

const CONSENT_WARNING =
  '[@synterai/sdk-js] i_have_consent was not provided. Confirm lawful basis under GDPR/CCPA ' +
  "and the destination platform's terms for every identifier before staging or syncing PII, " +
  'then pass `i_have_consent: true`. (Soft-launch notice — mirrors the backend\'s own behavior; this call is not blocked.)';

// ---------------------------------------------------------------------
// stage_audience_artifact — bypasses the primary dispatcher entirely.
// Special endpoint per SPEC.md/catalog.json `transport.special`.
// ---------------------------------------------------------------------

export interface StageAudienceArtifactInput {
  /** Newline-delimited identifiers. SHA-256 hex for emails/phones; raw uppercase UUIDs for MAIDs. */
  body: string;
  /** Which script will consume this artifact. Default 'meta_ads_create_audience'. */
  script_name?: string;
  /** Default 3600 (1 hour). */
  ttl_seconds?: number;
  /** Confirm lawful basis under GDPR/CCPA + platform terms for every identifier. Omitting logs a warning (soft-launch). */
  i_have_consent?: boolean;
}

export interface StageAudienceArtifactResult {
  artifact_id: string;
  [key: string]: unknown;
}

// ---------------------------------------------------------------------
// sync_audience — custom handler per catalog.json's `argBuildingRules`.
// ---------------------------------------------------------------------

const SYNC_AUDIENCE_SCRIPT_BY_PLATFORM: Record<string, string> = {
  google: 'google_ads_create_customer_match',
  meta: 'meta_ads_create_audience',
  linkedin: 'linkedin_ads_create_matched_audience',
  microsoft: 'microsoft_ads_create_audience',
  reddit: 'reddit_ads_create_audience',
  tiktok: 'tiktok_ads_create_audience',
  x: 'x_ads_create_audience',
};

export interface SyncAudienceInput {
  platform: AdPlatform;
  audience_name?: string;
  /** Optional — defaults to the user's primary account on that platform. */
  account_id?: string;
  /** Comma-separated SHA-256 hashed emails, lowercase hex. */
  hashed_emails?: string;
  hashed_emails_artifact_id?: string;
  /** Comma-separated SHA-256 hashed phones (E.164 pre-hash). */
  hashed_phones?: string;
  /** Meta + most platforms; not supported by Google's customer match script today. */
  hashed_phones_artifact_id?: string;
  /** Comma-separated raw IDFA/GAID, uppercase UUID. Meta and TikTok only. NOT hashed. */
  mobile_ids?: string;
  /** Meta only. */
  mobile_ids_artifact_id?: string;
  /** B2B account targeting (Google + LinkedIn). */
  company_domains?: string;
  csv_url?: string;
  /** Meta only: USER_PROVIDED_ONLY (default), PARTNER_PROVIDED_ONLY, or BOTH_USER_AND_PARTNER_PROVIDED. */
  customer_file_source?: 'USER_PROVIDED_ONLY' | 'PARTNER_PROVIDED_ONLY' | 'BOTH_USER_AND_PARTNER_PROVIDED';
  i_have_consent?: boolean;
}

// ---------------------------------------------------------------------
// manage_audience — plain generic tool.
// ---------------------------------------------------------------------

const MANAGE_AUDIENCE_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'action', flag: '--action', type: 'string', required: true },
  { field: 'name', flag: '--name', type: 'string' },
  { field: 'emails', flag: '--emails', type: 'string' },
  { field: 'phones', flag: '--phones', type: 'string' },
  { field: 'company_domains', flag: '--company-domains', type: 'string' },
  { field: 'audience_id', flag: '--audience-id', type: 'string' },
  { field: 'membership_lifespan', flag: '--membership-lifespan', type: 'number' },
  { field: 'job_resource_name', flag: '--job-resource-name', type: 'string' },
];

export interface ManageAudienceInput {
  action: 'create' | 'upload' | 'list' | 'status' | 'list-sources';
  /** Required for action=create. Required for action=upload unless audience_id is provided. */
  name?: string;
  /** Comma-separated, hashed client-side before upload. */
  emails?: string;
  /** Comma-separated, E.164 format. */
  phones?: string;
  company_domains?: string;
  /** Alternative to name for action=upload. */
  audience_id?: string;
  /** Days to keep members; default 540, max 540. */
  membership_lifespan?: number;
  /** Required for action=status. */
  job_resource_name?: string;
}

export class AudiencesResource {
  constructor(private readonly client: Synter) {}

  /**
   * Stage a hashed-PII payload (newline-delimited identifiers — SHA-256
   * emails, phones, or raw MAIDs) in Synter's private artifact store and
   * return an opaque `artifact_id`. Pass that id to `sync()` via
   * `*_artifact_id` parameters. FREE. Use instead of pasting hashed
   * identifiers inline when over ~500 entries.
   *
   * Bypasses the primary `tools/run` dispatcher: different host
   * (`https://api.synterai.com`) and a different auth header
   * (`X-Synter-Key`, not `Authorization: Bearer`) — see SPEC.md/catalog.json
   * `transport.special`.
   */
  async stageArtifact(input: StageAudienceArtifactInput): Promise<StageAudienceArtifactResult> {
    if (!input?.body) {
      throw new SynterValidationError('`body` is required.', 'body');
    }
    if (input.i_have_consent === undefined) {
      // eslint-disable-next-line no-console
      console.warn(CONSENT_WARNING);
    }

    const payload: Record<string, unknown> = { body: input.body };
    if (input.script_name !== undefined) payload.script_name = input.script_name;
    if (input.ttl_seconds !== undefined) payload.ttl_seconds = input.ttl_seconds;
    if (input.i_have_consent !== undefined) payload.i_have_consent = input.i_have_consent;

    return this.client.sendAbsolute<StageAudienceArtifactResult>(`${this.client.getArtifactBaseUrl()}/artifacts/audience-sync-input`, {
      method: 'POST',
      headers: {
        'X-Synter-Key': this.client.getApiKey(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  }

  /**
   * Upload an audience to an ad platform. Accepts inline hashed
   * identifiers, raw mobile_ids, company_domains, a public csv_url, or
   * `*_artifact_id` references staged via `stageArtifact()`. Costs 10
   * credits on success.
   *
   * Custom handler per catalog.json's `dispatch.argBuildingRules` — does
   * not go through the generic argMapping path.
   */
  async sync(input: SyncAudienceInput): Promise<Record<string, unknown>> {
    if (!input?.platform) {
      throw new SynterValidationError('`platform` is required.', 'platform');
    }
    const scriptName = SYNC_AUDIENCE_SCRIPT_BY_PLATFORM[input.platform];
    if (!scriptName) {
      throw new SynterValidationError(
        `Unsupported platform \`${input.platform}\`. Expected one of: ${Object.keys(SYNC_AUDIENCE_SCRIPT_BY_PLATFORM).join(', ')}.`,
        'platform'
      );
    }

    const args: string[] = [];
    if (input.audience_name !== undefined) args.push('--name', input.audience_name);
    if (input.account_id !== undefined) args.push('--account-id', input.account_id);
    if (input.hashed_emails !== undefined) args.push('--hashed-emails', input.hashed_emails);
    if (input.hashed_emails_artifact_id !== undefined) {
      args.push('--hashed-emails-artifact-id', input.hashed_emails_artifact_id);
    }
    if (input.hashed_phones !== undefined) args.push('--hashed-phones', input.hashed_phones);
    if (input.hashed_phones_artifact_id !== undefined) {
      args.push('--hashed-phones-artifact-id', input.hashed_phones_artifact_id);
      // catalog.json's argBuildingRules separately lists
      // `--phones-artifact-id <phones_artifact_id> only if platform is google or meta`
      // with no distinct `phones_artifact_id` field in the input schema —
      // treated as an alias flag some of the underlying google/meta scripts
      // expect for the same value (judgment call; see SPEC.md ambiguity notes).
      if (input.platform === 'google' || input.platform === 'meta') {
        args.push('--phones-artifact-id', input.hashed_phones_artifact_id);
      }
    }
    if (input.mobile_ids !== undefined) args.push('--mobile-ids', input.mobile_ids);
    if (input.mobile_ids_artifact_id !== undefined && input.platform === 'meta') {
      args.push('--mobile-ids-artifact-id', input.mobile_ids_artifact_id);
    }
    if (input.company_domains !== undefined) args.push('--company-domains', input.company_domains);
    if (input.csv_url !== undefined) args.push('--csv-url', input.csv_url);
    if (input.customer_file_source !== undefined && input.platform === 'meta') {
      args.push('--customer-file-source', input.customer_file_source);
    }
    if (input.platform === 'meta') {
      args.push('--subtype', 'CUSTOM');
    }

    if (input.i_have_consent === undefined) {
      // eslint-disable-next-line no-console
      console.warn(CONSENT_WARNING);
    }

    // i_have_consent is a top-level request field (alongside script_name/args/platform),
    // not a CLI flag — per catalog.json's argBuildingRules.
    const body: Record<string, unknown> = { script_name: scriptName, args, platform: input.platform };
    if (input.i_have_consent !== undefined) {
      body.i_have_consent = input.i_have_consent;
    }
    return this.client.request<Record<string, unknown>>('POST', '/api/v1/tools/run', { body });
  }

  /**
   * Create, upload to, or list first-party audiences in Google Ads via
   * the Data Manager API. Supports Customer Match lists from emails,
   * phone numbers, and company domains.
   */
  async manage(input: ManageAudienceInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(MANAGE_AUDIENCE_ARG_MAPPING, input);
    return this.client.runTool('google_ads_data_manager', args, 'google');
  }
}
