/**
 * Analytics platform integrations (PostHog, Heap, Mixpanel)
 * 
 * Fan out ad events to downstream analytics tools
 */

import type { AnalyticsPlatform, AnalyticsEvent } from '../types';

export interface AnalyticsIntegration {
  platform: AnalyticsPlatform;
  apiKey: string;
  enabled: boolean;
}

/**
 * Base interface for analytics adapters
 */
interface AnalyticsAdapter {
  track(event: AnalyticsEvent): Promise<void>;
  identify(userId: string, traits?: Record<string, any>): Promise<void>;
}

/**
 * PostHog adapter
 */
class PostHogAdapter implements AnalyticsAdapter {
  constructor(
    private apiKey: string,
    private host: string = 'https://app.posthog.com'
  ) {}

  async track(event: AnalyticsEvent): Promise<void> {
    const payload = {
      api_key: this.apiKey,
      event: event.event,
      properties: event.properties,
      timestamp: event.timestamp || new Date().toISOString(),
      distinct_id: event.userId || event.anonymousId,
    };

    await fetch(`${this.host}/capture/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  async identify(userId: string, traits?: Record<string, any>): Promise<void> {
    const payload = {
      api_key: this.apiKey,
      event: '$identify',
      distinct_id: userId,
      properties: {
        $set: traits,
      },
    };

    await fetch(`${this.host}/capture/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }
}

/**
 * Heap adapter
 */
class HeapAdapter implements AnalyticsAdapter {
  constructor(private appId: string) {}

  async track(event: AnalyticsEvent): Promise<void> {
    const payload = {
      app_id: this.appId,
      identity: event.userId || event.anonymousId,
      event: event.event,
      properties: event.properties,
      timestamp: event.timestamp,
    };

    await fetch('https://heapanalytics.com/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  async identify(userId: string, traits?: Record<string, any>): Promise<void> {
    const payload = {
      app_id: this.appId,
      identity: userId,
      properties: traits,
    };

    await fetch('https://heapanalytics.com/api/add_user_properties', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }
}

/**
 * Mixpanel adapter
 */
class MixpanelAdapter implements AnalyticsAdapter {
  constructor(private token: string) {}

  async track(event: AnalyticsEvent): Promise<void> {
    const payload = {
      event: event.event,
      properties: {
        ...event.properties,
        token: this.token,
        distinct_id: event.userId || event.anonymousId,
        time: event.timestamp ? new Date(event.timestamp).getTime() : Date.now(),
      },
    };

    const data = Buffer.from(JSON.stringify(payload)).toString('base64');
    
    await fetch(`https://api.mixpanel.com/track?data=${data}`, {
      method: 'GET',
    });
  }

  async identify(userId: string, traits?: Record<string, any>): Promise<void> {
    const payload = {
      $token: this.token,
      $distinct_id: userId,
      $set: traits,
    };

    const data = Buffer.from(JSON.stringify(payload)).toString('base64');
    
    await fetch(`https://api.mixpanel.com/engage?data=${data}`, {
      method: 'GET',
    });
  }
}

/**
 * Analytics integration manager
 */
export class AnalyticsIntegrationManager {
  private adapters: Map<AnalyticsPlatform, AnalyticsAdapter> = new Map();

  constructor(integrations: AnalyticsIntegration[]) {
    integrations.forEach((integration) => {
      if (!integration.enabled) return;

      let adapter: AnalyticsAdapter;

      switch (integration.platform) {
        case 'posthog':
          adapter = new PostHogAdapter(integration.apiKey);
          break;
        case 'heap':
          adapter = new HeapAdapter(integration.apiKey);
          break;
        case 'mixpanel':
          adapter = new MixpanelAdapter(integration.apiKey);
          break;
        default:
          throw new Error(`Unsupported analytics platform: ${integration.platform}`);
      }

      this.adapters.set(integration.platform, adapter);
    });
  }

  /**
   * Track event across all enabled integrations
   */
  async track(event: AnalyticsEvent): Promise<void> {
    const promises = Array.from(this.adapters.values()).map((adapter) =>
      adapter.track(event).catch((error) => {
        console.error('Analytics tracking error:', error);
      })
    );

    await Promise.allSettled(promises);
  }

  /**
   * Track event to specific platform
   */
  async trackTo(platform: AnalyticsPlatform, event: AnalyticsEvent): Promise<void> {
    const adapter = this.adapters.get(platform);
    if (!adapter) {
      throw new Error(`Analytics platform not configured: ${platform}`);
    }

    await adapter.track(event);
  }

  /**
   * Identify user across all enabled integrations
   */
  async identify(userId: string, traits?: Record<string, any>): Promise<void> {
    const promises = Array.from(this.adapters.values()).map((adapter) =>
      adapter.identify(userId, traits).catch((error) => {
        console.error('Analytics identify error:', error);
      })
    );

    await Promise.allSettled(promises);
  }
}

/**
 * Normalize ad click event for analytics platforms
 */
export function normalizeAdClickEvent(trackingParams: any): AnalyticsEvent {
  return {
    event: 'ad_click',
    properties: {
      // Platform click IDs
      ...Object.entries(trackingParams.clickIds || {}).reduce((acc, [platform, clickId]) => {
        acc[`${platform}_click_id`] = clickId as string;
        return acc;
      }, {} as Record<string, string>),
      
      // UTM parameters
      utm_source: trackingParams.utm?.source,
      utm_medium: trackingParams.utm?.medium,
      utm_campaign: trackingParams.utm?.campaign,
      utm_content: trackingParams.utm?.content,
      utm_term: trackingParams.utm?.term,
      
      // Referrer
      referrer: trackingParams.referrer,
      
      // Metadata
      tracking_type: 'paid_ad',
    },
  };
}

/**
 * Normalize conversion event for analytics platforms
 */
export function normalizeConversionEvent(params: {
  event: string;
  value?: number;
  currency?: string;
  platform?: string;
  campaignId?: string;
  metadata?: Record<string, any>;
}): AnalyticsEvent {
  return {
    event: params.event,
    properties: {
      value: params.value,
      currency: params.currency || 'USD',
      platform: params.platform,
      campaign_id: params.campaignId,
      conversion_type: 'paid_ad',
      ...params.metadata,
    },
  };
}
