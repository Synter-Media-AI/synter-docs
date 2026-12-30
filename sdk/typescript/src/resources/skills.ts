/**
 * `skills` category — Core autonomous growth playbooks.
 */

import type { Synter } from '../client';

export type GrowthSkillId =
  | 'pmax-brand-cannibalization'
  | 'search-hygiene-shield'
  | 'marginal-cpa-budget-rebalancer'
  | 'meta-asc-dark-pool-auditor'
  | 'single-truth-attribution';

export interface GrowthSkillPlaybook {
  skill_id: GrowthSkillId;
  name: string;
  category: string;
  description: string;
  required_tools: string[];
  execution_steps: string[];
  safety_checks: string[];
  expected_outcome: string;
}

export class SkillsResource {
  constructor(private readonly client: Synter) {}

  /**
   * Load an autonomous growth runbook by ID.
   */
  async get(skillId: GrowthSkillId): Promise<GrowthSkillPlaybook> {
    const result = await this.client.runTool('get_skill', ['--skill-id', skillId]);
    return result as unknown as GrowthSkillPlaybook;
  }

  /**
   * List available autonomous growth runbook IDs.
   */
  list(): GrowthSkillId[] {
    return [
      'pmax-brand-cannibalization',
      'search-hygiene-shield',
      'marginal-cpa-budget-rebalancer',
      'meta-asc-dark-pool-auditor',
      'single-truth-attribution',
    ];
  }
}
