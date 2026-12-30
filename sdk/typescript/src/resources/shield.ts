/**
 * `shield` category — Agent Shield spend limits, burst thresholds,
 * circuit breakers, and kill-switch inspection.
 */

import type { Synter } from '../client';
import type { AdPlatform } from './shared-types';

export interface InspectShieldInput {
  platform?: AdPlatform;
}

export interface AgentShieldPolicy {
  policy_id: string;
  name: string;
  enforced: boolean;
  max_daily_spend_usd: number;
  max_hourly_spend_usd: number;
  burst_threshold_multiplier: number;
  circuit_breaker_active: boolean;
  kill_switch_engaged: boolean;
}

export class ShieldResource {
  constructor(private readonly client: Synter) {}

  /**
   * Inspect Agent Shield velocity limits, burst thresholds, circuit breakers,
   * and kill-switch status before executing ad-spend mutations.
   */
  async inspect(input: InspectShieldInput = {}): Promise<{
    status: 'ACTIVE' | 'TRIPPED' | 'PAUSED';
    policies: AgentShieldPolicy[];
    kill_switch_engaged: boolean;
    notice: string;
  }> {
    const args: string[] = [];
    if (input.platform) {
      args.push('--platform', input.platform);
    }
    const result = await this.client.runTool('inspect_agent_shield', args, input.platform);
    return result as unknown as {
      status: 'ACTIVE' | 'TRIPPED' | 'PAUSED';
      policies: AgentShieldPolicy[];
      kill_switch_engaged: boolean;
      notice: string;
    };
  }
}
