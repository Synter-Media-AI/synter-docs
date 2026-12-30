/**
 * `visibility` category — LLM search brand visibility and AEO share of voice.
 */

import type { Synter } from '../client';

export interface GetVisibilityInput {
  query?: string;
  competitor_domains?: string[];
}

export interface EngineVisibilityScore {
  engine: 'chatgpt' | 'claude' | 'perplexity' | 'gemini';
  share_of_voice_pct: number;
  mention_count: number;
  ranking_position_avg: number;
}

export interface VisibilityReportResult {
  brand: string;
  overall_aeo_score: number;
  engines: EngineVisibilityScore[];
  recommendations: string[];
}

export class VisibilityResource {
  constructor(private readonly client: Synter) {}

  /**
   * Read AI search brand visibility and AEO share of voice across ChatGPT, Claude, Perplexity, and Gemini.
   */
  async get(input: GetVisibilityInput = {}): Promise<VisibilityReportResult> {
    const args: string[] = [];
    if (input.query) args.push('--query', input.query);
    if (input.competitor_domains && input.competitor_domains.length > 0) {
      args.push('--competitors', input.competitor_domains.join(','));
    }

    const result = await this.client.runTool('get_llm_visibility', args);
    return result as unknown as VisibilityReportResult;
  }
}
