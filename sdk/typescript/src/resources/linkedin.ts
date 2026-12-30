/**
 * `linkedin` category — catalog.json tool: create_linkedin_campaign.
 * One method today; kept in its own namespace so more can be added later
 * without renaming, per SPEC.md's naming table.
 */

import type { Synter } from '../client';
import { buildArgsFromMapping, type ArgMappingEntry } from '../internal/arg-mapping';

const CREATE_LINKEDIN_CAMPAIGN_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'name', flag: '--name', type: 'string', required: true },
  { field: 'objective', flag: '--objective', type: 'string', required: true },
  { field: 'daily_budget', flag: '--daily-budget', type: 'number', required: true },
  { field: 'target_company_sizes', flag: '--company-size', type: 'array' },
  { field: 'target_industries', flag: '--industry', type: 'array' },
  { field: 'target_job_functions', flag: '--job-function', type: 'array' },
];

export interface CreateLinkedInCampaignInput {
  name: string;
  objective: 'WEBSITE_VISIT' | 'LEAD_GENERATION' | 'ENGAGEMENT' | 'VIDEO_VIEW' | 'BRAND_AWARENESS';
  daily_budget: number;
  target_company_sizes?: (
    | '1-10'
    | '11-50'
    | '51-200'
    | '201-500'
    | '501-1000'
    | '1001-5000'
    | '5001-10000'
    | '10001+'
  )[];
  target_industries?: string[];
  target_job_functions?: string[];
}

export class LinkedInResource {
  constructor(private readonly client: Synter) {}

  /** Create a LinkedIn Ads campaign for B2B advertising. */
  async createCampaign(input: CreateLinkedInCampaignInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(CREATE_LINKEDIN_CAMPAIGN_ARG_MAPPING, input);
    return this.client.runTool('linkedin_ads_create_campaign_complete', args, 'linkedin');
  }
}
