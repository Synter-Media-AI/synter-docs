/**
 * `angstrom` category — Synter Ångström attribution claim verification.
 */

import type { Synter } from '../client';
import type { AdPlatform } from './shared-types';

export interface VerifyAngstromClaimInput {
  platform?: AdPlatform;
  claimed_conversions?: number;
  claimed_revenue_usd?: number;
  touchpoint_ids?: string[];
}

export interface AngstromVerificationResult {
  confidence_score: number;
  verdict: 'VERIFIED' | 'DISPUTED' | 'UNVERIFIABLE';
  incremental_lift_multiplier: number;
  deterministic_touchpoints_verified: number;
  rubric: {
    single_touch_discount: number;
    cross_network_dedup_factor: number;
    latency_decay_score: number;
  };
  explanation: string;
}

export class AngstromResource {
  constructor(private readonly client: Synter) {}

  /**
   * Verify attribution claims against Synter Ångström's deterministic confidence rubric.
   */
  async verify(input: VerifyAngstromClaimInput = {}): Promise<AngstromVerificationResult> {
    const args: string[] = [];
    if (input.platform) args.push('--platform', input.platform);
    if (input.claimed_conversions !== undefined) args.push('--conversions', String(input.claimed_conversions));
    if (input.claimed_revenue_usd !== undefined) args.push('--revenue', String(input.claimed_revenue_usd));
    if (input.touchpoint_ids && input.touchpoint_ids.length > 0) {
      args.push('--touchpoints', input.touchpoint_ids.join(','));
    }

    const result = await this.client.runTool('verify_angstrom_claim', args, input.platform);
    return result as unknown as AngstromVerificationResult;
  }
}
