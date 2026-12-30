/**
 * `campaigns` category — catalog.json tools: list_campaigns,
 * create_search_campaign, create_display_campaign, create_pmax_campaign,
 * pause_campaign, update_campaign_budget.
 */

import type { Synter } from '../client';
import { buildArgsFromMapping, resolvePlatformScriptName, type ArgMappingEntry } from '../internal/arg-mapping';
import { SynterValidationError } from '../errors';
import type { AdPlatform } from './shared-types';

const LIST_CAMPAIGNS_SCRIPT_BY_PLATFORM: Record<string, string> = {
  google: 'google_ads_get_campaigns',
  meta: 'meta_ads_list_campaigns',
  linkedin: 'linkedin_ads_list_campaigns',
  microsoft: 'microsoft_ads_list_campaigns',
  reddit: 'reddit_ads_list_campaigns',
  tiktok: 'tiktok_ads_list_campaigns',
  x: 'x_ads_list_campaigns',
};

const LIST_CAMPAIGNS_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'status', flag: '--status', type: 'string' },
  { field: 'limit', flag: '--limit', type: 'number' },
];

export interface ListCampaignsInput {
  /**
   * Filter by platform (optional - lists all if not specified).
   *
   * NOTE (preserved per SPEC.md/catalog.json dispatch note): an omitted
   * platform only queries Google, not all connected platforms, despite
   * the tool's description — this mirrors confirmed production behavior.
   */
  platform?: AdPlatform;
  /** Filter by campaign status. */
  status?: 'ENABLED' | 'PAUSED' | 'REMOVED';
  /** Maximum number of campaigns to return (default: 50). */
  limit?: number;
}

const CREATE_SEARCH_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'campaign_name', flag: '--campaign-name', type: 'string', required: true },
  { field: 'daily_budget', flag: '--daily-budget', type: 'number', required: true },
  { field: 'final_url', flag: '--final-url', type: 'string', required: true },
  { field: 'keywords', flag: '--keyword', type: 'array', required: true },
  { field: 'headlines', flag: '--headline', type: 'array', required: true },
  { field: 'descriptions', flag: '--description', type: 'array', required: true },
  { field: 'geo_targets', flag: '--geo-targets', type: 'array' },
];

export interface CreateSearchCampaignInput {
  /** Name for the campaign. */
  campaign_name: string;
  /** Daily budget in USD. */
  daily_budget: number;
  /** Keywords to target (phrase match). Minimum 1. */
  keywords: string[];
  /** Headlines, 3-15, max 30 chars each. */
  headlines: string[];
  /** Descriptions, 2-4, max 90 chars each. */
  descriptions: string[];
  /** Landing page URL. */
  final_url: string;
  /** Geo target codes (e.g. '2840' for US). */
  geo_targets?: string[];
}

const CREATE_DISPLAY_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'campaign_name', flag: '--campaign-name', type: 'string', required: true },
  { field: 'daily_budget', flag: '--daily-budget', type: 'number', required: true },
  { field: 'business_name', flag: '--business-name', type: 'string', required: true },
  { field: 'final_url', flag: '--final-url', type: 'string', required: true },
  { field: 'landscape_image_url', flag: '--landscape-image', type: 'string' },
  { field: 'square_image_url', flag: '--square-image', type: 'string' },
  { field: 'headlines', flag: '--headline', type: 'array', required: true },
  { field: 'descriptions', flag: '--description', type: 'array', required: true },
  { field: 'geo_targets', flag: '--geo-targets', type: 'array' },
];

export interface CreateDisplayCampaignInput {
  campaign_name: string;
  /** Daily budget in USD. */
  daily_budget: number;
  /** Headlines (1-5, max 30 chars each). */
  headlines: string[];
  /** Descriptions (1-5, max 90 chars each). */
  descriptions: string[];
  /** Business name (max 25 chars). */
  business_name: string;
  /** Landing page URL. */
  final_url: string;
  /**
   * URL to 1200x628 landscape image.
   *
   * KNOWN ISSUE (SPEC.md "Known issues" #3): Display and PMax use
   * inconsistent flag names for the same concept — this sends
   * `--landscape-image`, while `create_pmax_campaign` sends
   * `--landscape-image-url` for the equivalent field. Preserved verbatim
   * so calls actually work against the real backend scripts.
   */
  landscape_image_url?: string;
  /** URL to 1200x1200 square image. See known-issue note above (`--square-image`, not `-url`). */
  square_image_url?: string;
  geo_targets?: string[];
}

const CREATE_PMAX_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'campaign_name', flag: '--campaign-name', type: 'string', required: true },
  { field: 'daily_budget', flag: '--daily-budget', type: 'number', required: true },
  { field: 'business_name', flag: '--business-name', type: 'string', required: true },
  { field: 'final_url', flag: '--final-url', type: 'string', required: true },
  { field: 'long_headline', flag: '--long-headline', type: 'string', required: true },
  { field: 'landscape_image_url', flag: '--landscape-image-url', type: 'string' },
  { field: 'square_image_url', flag: '--square-image-url', type: 'string' },
  { field: 'logo_url', flag: '--logo-url', type: 'string' },
  { field: 'target_cpa', flag: '--target-cpa', type: 'number' },
  { field: 'headlines', flag: '--headline', type: 'array', required: true },
  { field: 'descriptions', flag: '--description', type: 'array', required: true },
  { field: 'geo_targets', flag: '--geo-targets', type: 'array' },
];

export interface CreatePmaxCampaignInput {
  campaign_name: string;
  daily_budget: number;
  /** Headlines (3-15, max 30 chars each). */
  headlines: string[];
  /** Long headline (max 90 chars). */
  long_headline: string;
  /** Descriptions (2-5, max 90 chars each). */
  descriptions: string[];
  /** Business name (max 25 chars). */
  business_name: string;
  final_url: string;
  /** See known-issue note on {@link CreateDisplayCampaignInput.landscape_image_url} — this uses `--landscape-image-url`. */
  landscape_image_url?: string;
  square_image_url?: string;
  /** URL to square logo (min 128x128). */
  logo_url?: string;
  geo_targets?: string[];
  /** Target CPA in USD (optional). */
  target_cpa?: number;
}

const PAUSE_CAMPAIGN_SCRIPT_BY_PLATFORM: Record<string, string> = {
  google: 'google_ads_pause_campaign',
  meta: 'meta_ads_update_campaign',
  linkedin: 'linkedin_ads_update_campaign',
  microsoft: 'microsoft_ads_update_campaign',
  reddit: 'reddit_ads_update_campaign',
  tiktok: 'tiktok_ads_update_campaign',
  x: 'x_ads_update_campaign',
};

const UPDATE_BUDGET_SCRIPT_BY_PLATFORM: Record<string, string> = {
  google: 'update_campaign_budget',
  meta: 'meta_ads_update_campaign',
  linkedin: 'linkedin_ads_update_campaign',
  microsoft: 'microsoft_ads_update_campaign',
  reddit: 'reddit_ads_update_campaign',
  tiktok: 'tiktok_ads_update_campaign',
  x: 'x_ads_update_campaign',
};

export interface PauseCampaignInput {
  /** Campaign ID (platform-specific format). */
  campaign_id: string;
  /** Target advertising platform (`google`, `meta`, `linkedin`, `microsoft`, `reddit`, `tiktok`, `x`). */
  platform: AdPlatform;
}

export interface UpdateCampaignBudgetInput {
  campaign_id: string;
  /** Target advertising platform (`google`, `meta`, `linkedin`, `microsoft`, `reddit`, `tiktok`, `x`). */
  platform: AdPlatform;
  /** New daily budget in major currency units (e.g. USD dollars; scaled automatically for Meta via `--daily-budget-major`). */
  daily_budget: number;
}

export class CampaignsResource {
  constructor(private readonly client: Synter) {}

  /**
   * List all campaigns across connected ad platforms. Returns campaign
   * name, status, budget, and performance metrics.
   *
   * Custom-dispatch tool (platform-routed script name) — see SPEC.md's
   * "Platform resolution" rule 2 and the note on {@link ListCampaignsInput.platform}.
   */
  async list(input: ListCampaignsInput = {}): Promise<Record<string, unknown>> {
    const { platform, scriptName } = resolvePlatformScriptName(
      LIST_CAMPAIGNS_SCRIPT_BY_PLATFORM,
      'google',
      input.platform
    );
    const args = buildArgsFromMapping(LIST_CAMPAIGNS_ARG_MAPPING, input);
    return this.client.runTool(scriptName, args, platform);
  }

  /**
   * Create a Google Ads Search campaign with an ad group, responsive
   * search ad, and keywords — all in one atomic request. Requires at
   * least 3 headlines (max 30 chars) and 2 descriptions (max 90 chars).
   */
  async createSearch(input: CreateSearchCampaignInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(CREATE_SEARCH_ARG_MAPPING, input);
    return this.client.runTool('google_ads_create_search_campaign', args, 'google');
  }

  /**
   * Create a Google Ads Display campaign with responsive display ads.
   * Supports image uploads from URLs.
   */
  async createDisplay(input: CreateDisplayCampaignInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(CREATE_DISPLAY_ARG_MAPPING, input);
    return this.client.runTool('google_ads_create_display_campaign', args, 'google');
  }

  /**
   * Create a Google Ads Performance Max campaign. Requires images,
   * headlines, descriptions, and a business name.
   */
  async createPmax(input: CreatePmaxCampaignInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(CREATE_PMAX_ARG_MAPPING, input);
    return this.client.runTool('google_ads_create_pmax_campaign', args, 'google');
  }

  /**
   * Pause a campaign by ID on the requested platform.
   * Routes to each platform's verified backend script and status/action flag.
   */
  async pause(input: PauseCampaignInput): Promise<Record<string, unknown>> {
    if (!input?.campaign_id) {
      throw new SynterValidationError('`campaign_id` is required.', 'campaign_id');
    }
    if (!input?.platform) {
      throw new SynterValidationError('`platform` is required.', 'platform');
    }
    const { platform, scriptName } = resolvePlatformScriptName(
      PAUSE_CAMPAIGN_SCRIPT_BY_PLATFORM,
      'google',
      input.platform
    );
    const args =
      platform === 'x'
        ? ['--campaign-id', String(input.campaign_id), '--status', 'PAUSED']
        : ['--campaign-id', String(input.campaign_id), '--action', 'pause'];
    return this.client.runTool(scriptName, args, platform, { isWrite: true });
  }

  /**
   * Update the daily budget (in major currency units, e.g. USD) for a campaign
   * on the requested platform.
   */
  async updateBudget(input: UpdateCampaignBudgetInput): Promise<Record<string, unknown>> {
    if (!input?.campaign_id) {
      throw new SynterValidationError('`campaign_id` is required.', 'campaign_id');
    }
    if (!input?.platform) {
      throw new SynterValidationError('`platform` is required.', 'platform');
    }
    if (input.daily_budget === undefined || input.daily_budget === null) {
      throw new SynterValidationError('`daily_budget` is required.', 'daily_budget');
    }
    const { platform, scriptName } = resolvePlatformScriptName(
      UPDATE_BUDGET_SCRIPT_BY_PLATFORM,
      'google',
      input.platform
    );
    const budgetFlag = platform === 'meta' ? '--daily-budget-major' : '--daily-budget';
    const args = ['--campaign-id', String(input.campaign_id), budgetFlag, String(input.daily_budget)];
    return this.client.runTool(scriptName, args, platform, { isWrite: true });
  }

  /**
   * Update campaign budget with deterministic readback verification.
   *
   * Executes the budget update, waits for propagation, and reads back
   * campaign status from the platform to verify the update succeeded on the wire.
   */
  async updateBudgetAndVerify(
    input: UpdateCampaignBudgetInput & {
      maxWaitMs?: number;
      pollIntervalMs?: number;
    }
  ): Promise<{
    mutation: Record<string, unknown>;
    verified: boolean;
    readback?: Record<string, unknown>;
  }> {
    const mutation = await this.updateBudget(input);
    const maxWaitMs = input.maxWaitMs ?? 5000;
    const pollIntervalMs = input.pollIntervalMs ?? 1000;
    const startTime = Date.now();

    let lastReadback: Record<string, unknown> | undefined;
    while (Date.now() - startTime <= maxWaitMs) {
      try {
        const readback = await this.list({
          platform: input.platform,
        });
        lastReadback = readback;
        const campaigns = ((readback.campaigns || readback.data || []) as Array<Record<string, unknown>>);
        const match = campaigns.find(
          (c) => String(c.id || c.campaign_id) === String(input.campaign_id)
        );
        if (match) {
          const budget = Number(match.daily_budget_usd || match.daily_budget || match.budget);
          if (Math.abs(budget - input.daily_budget) < 0.01) {
            return { mutation, verified: true, readback: match };
          }
        }
      } catch {
        // Retry readback
      }
      await new Promise((r) => setTimeout(r, pollIntervalMs));
    }

    return { mutation, verified: false, readback: lastReadback };
  }

  /**
   * Pause a campaign with deterministic readback verification.
   *
   * Executes the pause command, waits for propagation, and reads back
   * campaign status from the platform to verify status === 'PAUSED' on the wire.
   */
  async pauseAndVerify(
    input: PauseCampaignInput & {
      maxWaitMs?: number;
      pollIntervalMs?: number;
    }
  ): Promise<{
    mutation: Record<string, unknown>;
    verified: boolean;
    readback?: Record<string, unknown>;
  }> {
    const mutation = await this.pause(input);
    const maxWaitMs = input.maxWaitMs ?? 5000;
    const pollIntervalMs = input.pollIntervalMs ?? 1000;
    const startTime = Date.now();

    let lastReadback: Record<string, unknown> | undefined;
    while (Date.now() - startTime <= maxWaitMs) {
      try {
        const readback = await this.list({
          platform: input.platform,
          status: 'PAUSED',
        });
        lastReadback = readback;
        const campaigns = ((readback.campaigns || readback.data || []) as Array<Record<string, unknown>>);
        const match = campaigns.find(
          (c) => String(c.id || c.campaign_id) === String(input.campaign_id)
        );
        if (match) {
          return { mutation, verified: true, readback: match };
        }
      } catch {
        // Retry readback
      }
      await new Promise((r) => setTimeout(r, pollIntervalMs));
    }

    return { mutation, verified: false, readback: lastReadback };
  }
}
