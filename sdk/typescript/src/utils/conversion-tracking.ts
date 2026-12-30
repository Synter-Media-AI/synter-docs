/**
 * Conversion tracking utilities
 * 
 * Handles click ID detection and conversion event normalization
 */

import type { Platform } from '../types';

/**
 * Click ID parameter names by platform
 */
const CLICK_ID_PARAMS: Record<Platform, string[]> = {
  google: ['gclid', 'wbraid', 'gbraid'],
  reddit: ['rdt_cid'],
  x: ['twclid'],
};

/**
 * Detect platform and click ID from URL parameters
 */
export function detectClickId(urlOrParams: string | Record<string, string>): {
  platform: Platform | null;
  clickId: string | null;
  paramName: string | null;
} {
  let params: Record<string, string>;
  
  if (typeof urlOrParams === 'string') {
    // Parse URL
    try {
      const url = new URL(urlOrParams);
      params = Object.fromEntries(url.searchParams.entries());
    } catch {
      // Invalid URL, return null
      return { platform: null, clickId: null, paramName: null };
    }
  } else {
    params = urlOrParams;
  }
  
  // Check each platform's click ID parameters
  for (const [platform, paramNames] of Object.entries(CLICK_ID_PARAMS)) {
    for (const paramName of paramNames) {
      const clickId = params[paramName];
      if (clickId) {
        return {
          platform: platform as Platform,
          clickId,
          paramName,
        };
      }
    }
  }
  
  return { platform: null, clickId: null, paramName: null };
}

/**
 * Extract all tracking parameters from URL
 */
export interface TrackingParams {
  clickIds: Partial<Record<Platform, string>>;
  utm: {
    source?: string;
    medium?: string;
    campaign?: string;
    content?: string;
    term?: string;
  };
  referrer?: string;
}

export function extractTrackingParams(
  url: string,
  referrer?: string
): TrackingParams {
  const urlObj = new URL(url);
  const params = Object.fromEntries(urlObj.searchParams.entries());
  
  const clickIds: Partial<Record<Platform, string>> = {};
  
  // Extract all click IDs
  for (const [platform, paramNames] of Object.entries(CLICK_ID_PARAMS)) {
    for (const paramName of paramNames) {
      if (params[paramName]) {
        clickIds[platform as Platform] = params[paramName];
        break;
      }
    }
  }
  
  return {
    clickIds,
    utm: {
      source: params.utm_source,
      medium: params.utm_medium,
      campaign: params.utm_campaign,
      content: params.utm_content,
      term: params.utm_term,
    },
    referrer,
  };
}

/**
 * Validate click ID format by platform
 */
export function validateClickId(platform: Platform, clickId: string): boolean {
  switch (platform) {
    case 'google':
      // Google click IDs are typically alphanumeric
      return /^[a-zA-Z0-9\-_]+$/.test(clickId);
    case 'reddit':
      // Reddit click IDs format: t3_postid
      return /^t3_[a-z0-9]+$/i.test(clickId) || /^[a-zA-Z0-9\-_]+$/.test(clickId);
    case 'x':
      // X/Twitter click IDs
      return /^[a-zA-Z0-9\-_]+$/.test(clickId);
    default:
      return false;
  }
}

/**
 * Build conversion payload for platform-specific APIs
 */
export interface ConversionPayload {
  platform: Platform;
  clickId: string;
  conversionName: string;
  conversionTime: string; // ISO timestamp
  value?: number;
  currency?: string;
  orderId?: string;
}

export function buildConversionPayload(params: {
  platform: Platform;
  clickId: string;
  event: string;
  value?: number;
  currency?: string;
  timestamp?: string;
  orderId?: string;
}): ConversionPayload {
  return {
    platform: params.platform,
    clickId: params.clickId,
    conversionName: params.event,
    conversionTime: params.timestamp || new Date().toISOString(),
    value: params.value,
    currency: params.currency || 'USD',
    orderId: params.orderId,
  };
}

/**
 * Normalize event names across platforms
 */
const EVENT_NAME_MAP: Record<string, Record<Platform, string>> = {
  purchase: {
    google: 'purchase',
    reddit: 'Purchase',
    x: 'tw-purchase',
  },
  signup: {
    google: 'sign_up',
    reddit: 'SignUp',
    x: 'tw-signup',
  },
  'add-to-cart': {
    google: 'add_to_cart',
    reddit: 'AddToCart',
    x: 'tw-add-to-cart',
  },
  'page-view': {
    google: 'page_view',
    reddit: 'PageVisit',
    x: 'tw-page-view',
  },
};

export function normalizeEventName(
  eventName: string,
  platform: Platform
): string {
  const normalized = EVENT_NAME_MAP[eventName.toLowerCase()];
  return normalized?.[platform] || eventName;
}
