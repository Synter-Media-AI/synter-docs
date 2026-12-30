/**
 * `meta` category — catalog.json tool: create_meta_campaign.
 * One method today; kept in its own namespace so more can be added later
 * without renaming, per SPEC.md's naming table.
 */

import type { Synter } from '../client';
import { buildArgsFromMapping, type ArgMappingEntry } from '../internal/arg-mapping';

const CREATE_META_CAMPAIGN_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'name', flag: '--name', type: 'string', required: true },
  { field: 'objective', flag: '--objective', type: 'string', required: true },
  { field: 'daily_budget', flag: '--daily-budget', type: 'number', required: true },
];

export interface CreateMetaCampaignInput {
  name: string;
  objective: 'CONVERSIONS' | 'TRAFFIC' | 'LEADS' | 'AWARENESS' | 'ENGAGEMENT';
  daily_budget: number;
}

export class MetaResource {
  constructor(private readonly client: Synter) {}

  /** Create a Meta (Facebook/Instagram) advertising campaign. */
  async createCampaign(input: CreateMetaCampaignInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(CREATE_META_CAMPAIGN_ARG_MAPPING, input);
    return this.client.runTool('meta_ads_create_campaign', args, 'meta');
  }
}
