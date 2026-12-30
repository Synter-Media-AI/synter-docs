import { describe, expect, it, vi } from 'vitest';
import { Synter } from '../client';

describe('Agent Intelligence & Readback Integration', () => {
  it('instantiates shield, angstrom, skills, and visibility resources on the client', () => {
    const client = new Synter({ apiKey: 'syn_test_12345678901234567890123456789012' });
    expect(client.shield).toBeDefined();
    expect(client.angstrom).toBeDefined();
    expect(client.skills).toBeDefined();
    expect(client.visibility).toBeDefined();
  });

  it('inspects agent shield limits and dispatches inspect_agent_shield tool', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        status: 'ACTIVE',
        policies: [{ policy_id: 'spend-clamp-daily', enforced: true }],
        kill_switch_engaged: false,
        notice: 'Agent Shield operational',
      }),
    });

    const client = new Synter({
      apiKey: 'syn_test_12345678901234567890123456789012',
      fetch: mockFetch as unknown as typeof fetch,
    });

    const result = await client.shield.inspect({ platform: 'google' });
    expect(result.status).toBe('ACTIVE');
    expect(result.kill_switch_engaged).toBe(false);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.script_name).toBe('inspect_agent_shield');
    expect(body.args).toEqual(['--platform', 'google']);
    expect(body.platform).toBe('google');
  });

  it('verifies attribution claim against Ångström rubric', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        confidence_score: 0.94,
        verdict: 'VERIFIED',
        incremental_lift_multiplier: 1.18,
        deterministic_touchpoints_verified: 5,
        rubric: {
          single_touch_discount: 0.85,
          cross_network_dedup_factor: 0.92,
          latency_decay_score: 0.96,
        },
        explanation: '5 deterministic touchpoints verified against ledger',
      }),
    });

    const client = new Synter({
      apiKey: 'syn_test_12345678901234567890123456789012',
      fetch: mockFetch as unknown as typeof fetch,
    });

    const claim = await client.angstrom.verify({
      platform: 'google',
      claimed_conversions: 10,
      claimed_revenue_usd: 1500,
      touchpoint_ids: ['tp_1', 'tp_2'],
    });

    expect(claim.verdict).toBe('VERIFIED');
    expect(claim.confidence_score).toBe(0.94);
    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.script_name).toBe('verify_angstrom_claim');
    expect(body.args).toContain('--conversions');
    expect(body.args).toContain('10');
  });

  it('loads autonomous skill runbooks', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        skill_id: 'pmax-brand-cannibalization',
        name: 'PMax Brand Cannibalization Protection',
        category: 'Protection',
      }),
    });

    const client = new Synter({
      apiKey: 'syn_test_12345678901234567890123456789012',
      fetch: mockFetch as unknown as typeof fetch,
    });

    const playbook = await client.skills.get('pmax-brand-cannibalization');
    expect(playbook.skill_id).toBe('pmax-brand-cannibalization');
    expect(client.skills.list()).toContain('pmax-brand-cannibalization');
  });

  it('reads LLM brand visibility and share of voice', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        brand: 'Synter',
        overall_aeo_score: 84,
        engines: [{ engine: 'chatgpt', share_of_voice_pct: 38.5, mention_count: 14, ranking_position_avg: 1.2 }],
        recommendations: ['Maintain open-source MCP presence'],
      }),
    });

    const client = new Synter({
      apiKey: 'syn_test_12345678901234567890123456789012',
      fetch: mockFetch as unknown as typeof fetch,
    });

    const report = await client.visibility.get({ query: 'best ai ad platform' });
    expect(report.overall_aeo_score).toBe(84);
    expect(report.engines[0].share_of_voice_pct).toBe(38.5);
  });

  it('performs deterministic post-write readback on updateBudgetAndVerify', async () => {
    let callCount = 0;
    const mockFetch = vi.fn().mockImplementation(async () => {
      callCount++;
      if (callCount === 1) {
        // Mutation call
        return {
          ok: true,
          status: 200,
          json: async () => ({ success: true, campaign_id: '123' }),
        };
      }
      // Readback call
      return {
        ok: true,
        status: 200,
        json: async () => ({
          campaigns: [
            {
              id: '123',
              name: 'Brand Search',
              daily_budget_usd: 150.0,
              status: 'ENABLED',
            },
          ],
        }),
      };
    });

    const client = new Synter({
      apiKey: 'syn_test_12345678901234567890123456789012',
      fetch: mockFetch as unknown as typeof fetch,
    });

    const result = await client.campaigns.updateBudgetAndVerify({
      platform: 'google',
      campaign_id: '123',
      daily_budget: 150.0,
      maxWaitMs: 2000,
      pollIntervalMs: 50,
    });

    expect(result.verified).toBe(true);
    expect(result.mutation).toEqual({ success: true, campaign_id: '123' });
    expect(callCount).toBe(2);
  });

  it('performs deterministic post-write readback on pauseAndVerify', async () => {
    let callCount = 0;
    const mockFetch = vi.fn().mockImplementation(async () => {
      callCount++;
      if (callCount === 1) {
        // Mutation call
        return {
          ok: true,
          status: 200,
          json: async () => ({ success: true, campaign_id: '456', status: 'PAUSED' }),
        };
      }
      // Readback call
      return {
        ok: true,
        status: 200,
        json: async () => ({
          campaigns: [
            {
              id: '456',
              name: 'Display Retargeting',
              status: 'PAUSED',
            },
          ],
        }),
      };
    });

    const client = new Synter({
      apiKey: 'syn_test_12345678901234567890123456789012',
      fetch: mockFetch as unknown as typeof fetch,
    });

    const result = await client.campaigns.pauseAndVerify({
      platform: 'google',
      campaign_id: '456',
      maxWaitMs: 2000,
      pollIntervalMs: 50,
    });

    expect(result.verified).toBe(true);
    expect(result.readback).toBeDefined();
    expect(callCount).toBe(2);
  });
});
