/**
 * Legacy support types.
 *
 * These are unrelated to the catalog.json-driven tool methods (see
 * `resources/*.ts` and `resources/shared-types.ts` for those) — they back
 * `utils/utm.ts`, `utils/conversion-tracking.ts`, and
 * `utils/analytics-integrations.ts`, which are out of scope for the
 * transport rewrite and kept as-is. Trimmed of the fictional REST-API
 * business types (`Campaign`, `Conversion`, `Agent*`, `DataExport*`, etc.)
 * that used to live here alongside the old, non-functional client.
 */

// ============================================
// PLATFORMS (narrow — click-ID/UTM-macro scope only; see resources/shared-types.ts for the full 7-platform enum)
// ============================================

export type Platform = 'google' | 'reddit' | 'x';

export type PlatformStatus = 'connected' | 'disconnected' | 'error';

export interface PlatformConnection {
  platform: Platform;
  status: PlatformStatus;
  accountId?: string;
  accountName?: string;
  connectedAt?: string;
  lastSyncedAt?: string;
}

// ============================================
// UTM PARAMETERS
// ============================================

export interface UTMTemplate {
  source: string;
  medium: string;
  campaign: string;
  content?: string;
  term?: string;
}

export interface UTMParameters extends UTMTemplate {
  /** Auto-populated fields using platform macros */
  dynamicFields?: Record<string, string>;
}

// ============================================
// ANALYTICS INTEGRATIONS
// ============================================

export type AnalyticsPlatform = 'posthog' | 'heap' | 'mixpanel' | 'segment';

export interface AnalyticsEvent {
  event: string;
  properties?: Record<string, any>;
  timestamp?: string;
  userId?: string;
  anonymousId?: string;
}

export interface AnalyticsIntegrationConfig {
  platform: AnalyticsPlatform;
  apiKey: string;
  enabled: boolean;
}
