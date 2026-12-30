/**
 * `conversions` category — catalog.json tools: create_conversion,
 * list_conversions, diagnose_tracking, get_pixel_health,
 * list_event_deliveries, get_click_attribution.
 */

import type { Synter } from '../client';
import { buildArgsFromMapping, type ArgMappingEntry } from '../internal/arg-mapping';

const CREATE_CONVERSION_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'name', flag: '--name', type: 'string', required: true },
  { field: 'value', flag: '--value', type: 'number' },
  { field: 'category', flag: '--category', type: 'string' },
];

export interface CreateConversionInput {
  /** e.g. 'Signup', 'Purchase' */
  name: string;
  /** Default conversion value in USD (optional). */
  value?: number;
  /** default: LEAD */
  category?: 'PURCHASE' | 'SIGNUP' | 'LEAD' | 'PAGE_VIEW' | 'ADD_TO_CART' | 'DOWNLOAD' | 'OTHER';
}

const DIAGNOSE_TRACKING_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'url', flag: '--url', type: 'string', required: true },
];

export interface DiagnoseTrackingInput {
  /** Website URL to check. */
  url: string;
}

const GET_PIXEL_HEALTH_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'site_key', flag: '--site-key', type: 'string' },
];

export interface GetPixelHealthInput {
  site_key?: string;
}

const LIST_EVENT_DELIVERIES_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'site_key', flag: '--site-key', type: 'string' },
  { field: 'status', flag: '--status', type: 'string' },
  { field: 'platform', flag: '--platform', type: 'string' },
  { field: 'limit', flag: '--limit', type: 'number' },
];

export interface ListEventDeliveriesInput {
  site_key?: string;
  status?: 'PENDING' | 'SUCCESS' | 'RETRYING' | 'FAILED';
  platform?: string;
  limit?: number;
}

const GET_CLICK_ATTRIBUTION_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'site_key', flag: '--site-key', type: 'string' },
  { field: 'user_id', flag: '--user-id', type: 'number' },
  { field: 'email', flag: '--email', type: 'string' },
  { field: 'limit', flag: '--limit', type: 'number' },
];

export interface GetClickAttributionInput {
  site_key?: string;
  user_id?: number;
  email?: string;
  limit?: number;
}

export class ConversionsResource {
  constructor(private readonly client: Synter) {}

  /**
   * Create a conversion action in Google Ads. Returns the conversion ID
   * and label for GTM setup.
   */
  async create(input: CreateConversionInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(CREATE_CONVERSION_ARG_MAPPING, input);
    return this.client.runTool('google_ads_create_conversion', args, 'google');
  }

  /** List all conversion actions configured in Google Ads. */
  async list(): Promise<Record<string, unknown>> {
    return this.client.runTool('google_ads_list_conversions', [], 'google');
  }

  /**
   * Check if conversion tracking is properly set up on a website.
   * Verifies gtag.js, GTM, and pixel installation.
   *
   * No platform is sent for this tool — it isn't tied to ad-account
   * credentials (SPEC.md's "Platform resolution" rule 3).
   */
  async diagnoseTracking(input: DiagnoseTrackingInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(DIAGNOSE_TRACKING_ARG_MAPPING, input);
    return this.client.runTool('diagnose_tracking', args);
  }

  async getPixelHealth(input: GetPixelHealthInput = {}): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(GET_PIXEL_HEALTH_ARG_MAPPING, input);
    return this.client.runTool('get_pixel_health', args);
  }

  async listEventDeliveries(input: ListEventDeliveriesInput = {}): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(LIST_EVENT_DELIVERIES_ARG_MAPPING, input);
    return this.client.runTool('list_event_deliveries', args);
  }

  async getClickAttribution(input: GetClickAttributionInput = {}): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(GET_CLICK_ATTRIBUTION_ARG_MAPPING, input);
    return this.client.runTool('get_click_attribution', args);
  }
}
