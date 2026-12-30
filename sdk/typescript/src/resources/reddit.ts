/**
 * `reddit` category — catalog.json tool: create_reddit_campaign.
 * One method today; kept in its own namespace so more can be added later
 * without renaming, per SPEC.md's naming table.
 */

import type { Synter } from '../client';
import { buildArgsFromMapping, type ArgMappingEntry } from '../internal/arg-mapping';

const CREATE_REDDIT_CAMPAIGN_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'name', flag: '--name', type: 'string', required: true },
  { field: 'objective', flag: '--objective', type: 'string', required: true },
  { field: 'daily_budget', flag: '--daily-budget', type: 'number', required: true },
  { field: 'subreddits', flag: '--subreddit', type: 'array' },
  { field: 'interests', flag: '--interest', type: 'array' },
];

export interface CreateRedditCampaignInput {
  name: string;
  objective: 'TRAFFIC' | 'CONVERSIONS' | 'VIDEO_VIEWS' | 'APP_INSTALLS' | 'REACH';
  daily_budget: number;
  /** Optional - omit for interest-based targeting. */
  subreddits?: string[];
  interests?: string[];
}

export class RedditResource {
  constructor(private readonly client: Synter) {}

  /** Create a Reddit Ads campaign for community-based advertising. */
  async createCampaign(input: CreateRedditCampaignInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(CREATE_REDDIT_CAMPAIGN_ARG_MAPPING, input);
    return this.client.runTool('reddit_ads_create_campaign', args, 'reddit');
  }
}
