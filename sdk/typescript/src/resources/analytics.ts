/**
 * `analytics` category — catalog.json tools: get_performance, get_daily_spend.
 *
 * Both are custom-dispatch per SPEC.md's testing bar (not forced through
 * the generic argMapping-only path): get_performance has a platform-scoped
 * `onlyForPlatform` flag and a `dateRangeToDays` transform; get_daily_spend
 * uses the same platform-routed pull scripts with `--days` (default 7).
 */

import type { Synter } from '../client';
import {
  buildArgsFromMapping,
  resolvePlatformScriptName,
  type ArgMappingEntry,
} from '../internal/arg-mapping';
import type { AdPlatform, DateRange } from './shared-types';

const GET_PERFORMANCE_SCRIPT_BY_PLATFORM: Record<string, string> = {
  google: 'pull_google_ads',
  meta: 'pull_meta_ads',
  linkedin: 'pull_linkedin_ads',
  microsoft: 'pull_microsoft_ads',
  reddit: 'pull_reddit_ads',
  tiktok: 'pull_tiktok_ads',
  x: 'pull_x_ads',
};

const CAMPAIGN_ID_FILTER_PLATFORMS = new Set(['google', 'meta', 'microsoft', 'x']);

const GET_PERFORMANCE_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'date_range', flag: '--days', type: 'string', transform: 'dateRangeToDays' },
];

export interface GetPerformanceInput {
  /** Filter by platform (optional). */
  platform?: AdPlatform;
  /** Filter by specific campaign ID (optional). Supported on google, meta, microsoft, and x. */
  campaign_id?: string;
  /** Date range for metrics (default: LAST_7_DAYS). */
  date_range?: DateRange;
}

export interface GetDailySpendInput {
  /** Number of days to look back (default: 7). */
  days?: number;
  platform?: AdPlatform;
}

export class AnalyticsResource {
  constructor(private readonly client: Synter) {}

  /**
   * Get performance metrics (impressions, clicks, spend, conversions,
   * ROAS) for campaigns.
   */
  async getPerformance(input: GetPerformanceInput = {}): Promise<Record<string, unknown>> {
    const { platform, scriptName } = resolvePlatformScriptName(
      GET_PERFORMANCE_SCRIPT_BY_PLATFORM,
      'google',
      input.platform
    );
    const args: string[] = [];
    if (input.campaign_id && CAMPAIGN_ID_FILTER_PLATFORMS.has(platform)) {
      args.push('--campaign-id', String(input.campaign_id));
    }
    args.push(
      ...buildArgsFromMapping(
        GET_PERFORMANCE_ARG_MAPPING,
        { ...input, date_range: input.date_range ?? 'LAST_7_DAYS' },
        platform
      )
    );
    return this.client.runTool(scriptName, args, platform);
  }

  /** Get daily spend breakdown across all connected ad accounts. */
  async getDailySpend(input: GetDailySpendInput = {}): Promise<Record<string, unknown>> {
    const { platform, scriptName } = resolvePlatformScriptName(
      GET_PERFORMANCE_SCRIPT_BY_PLATFORM,
      'google',
      input.platform
    );
    const days = input.days ?? 7;
    return this.client.runTool(scriptName, ['--days', String(days)], platform);
  }
}
