/**
 * `keywords` category — catalog.json tools: add_keywords, add_negative_keywords.
 * Both fixed to `platform: "google"` (no cross-platform keyword scripts exist yet).
 */

import type { Synter } from '../client';
import { buildArgsFromMapping, type ArgMappingEntry } from '../internal/arg-mapping';

const ADD_KEYWORDS_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'ad_group_id', flag: '--ad-group-id', type: 'string', required: true },
  { field: 'keywords', flag: '--keyword', type: 'array', required: true },
  { field: 'match_type', flag: '--match-type', type: 'string' },
];

export interface AddKeywordsInput {
  ad_group_id: string;
  keywords: string[];
  /** default: PHRASE */
  match_type?: 'EXACT' | 'PHRASE' | 'BROAD';
}

const ADD_NEGATIVE_KEYWORDS_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'campaign_id', flag: '--campaign-id', type: 'string', required: true },
  { field: 'keywords', flag: '--keyword', type: 'array', required: true },
  { field: 'level', flag: '--level', type: 'string' },
];

export interface AddNegativeKeywordsInput {
  campaign_id: string;
  keywords: string[];
  /** default: CAMPAIGN */
  level?: 'CAMPAIGN' | 'AD_GROUP';
}

export class KeywordsResource {
  constructor(private readonly client: Synter) {}

  /** Add keywords to a Google Ads campaign or ad group. */
  async add(input: AddKeywordsInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(ADD_KEYWORDS_ARG_MAPPING, input);
    return this.client.runTool('google_ads_add_keywords', args, 'google');
  }

  /** Add negative keywords to block unwanted search terms. */
  async addNegative(input: AddNegativeKeywordsInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(ADD_NEGATIVE_KEYWORDS_ARG_MAPPING, input);
    return this.client.runTool('google_ads_add_negative_keywords', args, 'google');
  }
}
