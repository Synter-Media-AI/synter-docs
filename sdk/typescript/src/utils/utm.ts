/**
 * UTM parameter management utilities
 * 
 * Handles automatic UTM generation with platform-specific macros
 */

import type { Platform, UTMTemplate, UTMParameters } from '../types';

/**
 * Platform-specific macro mappings for dynamic UTM parameters
 */
const PLATFORM_MACROS: Record<Platform, Record<string, string>> = {
  google: {
    '{{campaign_id}}': '{campaignid}',
    '{{adgroup_id}}': '{adgroupid}',
    '{{ad_id}}': '{creative}',
    '{{keyword}}': '{keyword}',
    '{{match_type}}': '{matchtype}',
    '{{network}}': '{network}',
    '{{device}}': '{device}',
    '{{placement}}': '{placement}',
  },
  reddit: {
    '{{campaign_id}}': '{{campaign_id}}',
    '{{adgroup_id}}': '{{adgroup_id}}',
    '{{ad_id}}': '{{ad_id}}',
  },
  x: {
    '{{campaign_id}}': '{campaign_id}',
    '{{line_item_id}}': '{line_item_id}',
    '{{creative_id}}': '{creative_id}',
  },
};

/**
 * Build complete UTM parameters with platform-specific macros
 */
export function buildUTMParameters(
  template: UTMTemplate,
  platform: Platform
): UTMParameters {
  const macros = PLATFORM_MACROS[platform];
  
  // Replace template variables with platform-specific macros
  const replaceTemplateVars = (value: string | undefined): string | undefined => {
    if (!value) return value;
    
    let result = value;
    for (const [templateVar, platformMacro] of Object.entries(macros)) {
      result = result.replace(new RegExp(templateVar, 'g'), platformMacro);
    }
    return result;
  };
  
  return {
    source: replaceTemplateVars(template.source) || platform,
    medium: replaceTemplateVars(template.medium) || 'cpc',
    campaign: replaceTemplateVars(template.campaign) || '',
    content: replaceTemplateVars(template.content),
    term: replaceTemplateVars(template.term),
  };
}

/**
 * Generate tracking URL with UTM parameters
 */
export function buildTrackingURL(
  baseUrl: string,
  utmParams: UTMParameters
): string {
  const url = new URL(baseUrl);
  
  // Add UTM parameters
  url.searchParams.set('utm_source', utmParams.source);
  url.searchParams.set('utm_medium', utmParams.medium);
  url.searchParams.set('utm_campaign', utmParams.campaign);
  
  if (utmParams.content) {
    url.searchParams.set('utm_content', utmParams.content);
  }
  
  if (utmParams.term) {
    url.searchParams.set('utm_term', utmParams.term);
  }
  
  return url.toString();
}

/**
 * Extract UTM parameters from URL
 */
export function extractUTMParameters(url: string): Partial<UTMParameters> {
  const urlObj = new URL(url);
  
  return {
    source: urlObj.searchParams.get('utm_source') || undefined,
    medium: urlObj.searchParams.get('utm_medium') || undefined,
    campaign: urlObj.searchParams.get('utm_campaign') || undefined,
    content: urlObj.searchParams.get('utm_content') || undefined,
    term: urlObj.searchParams.get('utm_term') || undefined,
  };
}

/**
 * Validate UTM template
 */
export function validateUTMTemplate(template: UTMTemplate): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (!template.source) {
    errors.push('utm_source is required');
  }
  
  if (!template.medium) {
    errors.push('utm_medium is required');
  }
  
  if (!template.campaign) {
    errors.push('utm_campaign is required');
  }
  
  // Check for invalid characters
  const invalidChars = /[^a-zA-Z0-9\-_.{}]/;
  
  Object.entries(template).forEach(([key, value]) => {
    if (value && invalidChars.test(value)) {
      errors.push(`${key} contains invalid characters (use only alphanumeric, -, _, ., {})`);
    }
  });
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Generate default UTM template for a campaign
 */
export function generateDefaultUTMTemplate(
  platform: Platform,
  campaignName: string
): UTMTemplate {
  const sanitizedName = campaignName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  
  return {
    source: platform,
    medium: 'cpc',
    campaign: sanitizedName,
    content: '{{ad_id}}',
    term: platform === 'google' ? '{{keyword}}' : undefined,
  };
}
