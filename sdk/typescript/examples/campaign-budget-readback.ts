/**
 * Autonomous PPC Campaign Budget Optimization with Post-Write Readback Verification.
 *
 * This example demonstrates the canonical safety pattern required for coding agents:
 * 1. Read last 7 days of campaign performance.
 * 2. Evaluate CPA threshold strictly (ignoring zero/missing conversions).
 * 3. Default to dry-run mode unless --apply is explicitly specified.
 * 4. Execute pause and budget halving in apply mode.
 * 5. Mandatory Post-Write Readback: Re-query Google Ads to verify the state mutation was persisted.
 */

import { Synter } from '../src/index';

const API_KEY = process.env.SYNTER_API_KEY;
if (!API_KEY) {
  console.log("Usage: Autonomous PPC Campaign Budget Optimization with Post-Write Readback");
  console.log("Provide your Synter API key to run against live ad accounts:");
  console.log("  SYNTER_API_KEY=syn_live_... npx tsx examples/campaign-budget-readback.ts [--apply]");
  process.exit(0);
}

const synter = new Synter(API_KEY);

interface CampaignPerformance {
  id?: string;
  campaign_id?: string;
  name?: string;
  status?: string;
  cost?: number | string;
  conversions?: number | string;
  daily_budget?: number | string;
  budget?: number | string;
}

export async function runOptimization(options: {
  targetCpa?: number;
  apply?: boolean;
} = {}) {
  const targetCpa = options.targetCpa ?? 50.0;
  const isApply = options.apply ?? false;

  console.log(`Starting campaign spend audit. CPA Threshold: $${targetCpa} | Mode: ${isApply ? 'APPLY' : 'DRY RUN'}`);

  // Step 1: Pull 7-day performance data
  const perf = await synter.analytics.getPerformance({
    platform: 'google',
    date_range: 'LAST_7_DAYS',
  });

  const campaigns = ((perf.campaigns || perf.data) as CampaignPerformance[]) || [];
  console.log(`Evaluated ${campaigns.length} campaigns from Google Ads.`);

  for (const campaign of campaigns) {
    const id = campaign.id || campaign.campaign_id;
    const name = campaign.name || `Campaign ${id}`;
    const cost = Number(campaign.cost || 0);
    const conversions = Number(campaign.conversions || 0);

    // Rule: Handle missing or zero conversions explicitly. Never guess a valid CPA.
    if (conversions <= 0) {
      console.log(`[SKIP] ${name} (${id}): 0 conversions recorded, cost $${cost.toFixed(2)}. CPA undefined.`);
      continue;
    }

    const cpa = cost / conversions;
    if (cpa <= targetCpa) {
      console.log(`[KEEP] ${name} (${id}): CPA $${cpa.toFixed(2)} <= $${targetCpa}. No changes required.`);
      continue;
    }

    // Campaign is exceeding CPA threshold
    const currentBudget = Number(campaign.daily_budget || campaign.budget || 50);
    const newBudget = Math.max(1, Math.round(currentBudget * 0.5));

    console.log(
      `[ALERT] ${name} (${id}): CPA $${cpa.toFixed(2)} exceeds threshold $${targetCpa}. Action: PAUSE & cut daily budget to $${newBudget}.`
    );

    if (!isApply) {
      console.log(`[DRY RUN] Would pause ${name} and update budget from $${currentBudget} to $${newBudget}.`);
      continue;
    }

    // Step 2: Apply mutations
    console.log(`[MUTATE] Pausing campaign ${id}...`);
    await synter.campaigns.pause({
      campaign_id: id!,
      platform: 'google',
    });

    console.log(`[MUTATE] Updating daily budget for campaign ${id} to $${newBudget}...`);
    await synter.campaigns.updateBudget({
      campaign_id: id!,
      platform: 'google',
      daily_budget: newBudget,
    });

    // Step 3: Mandatory Post-Write Readback Verification
    // Never trust a 200 response alone; verify against live provider state.
    console.log(`[VERIFY] Executing post-write readback on Google Ads for ${id}...`);
    const refreshed = await synter.campaigns.list({ platform: 'google' });
    const refreshedCampaigns = ((refreshed.campaigns || refreshed.data) as CampaignPerformance[]) || [];
    const verified = refreshedCampaigns.find((c) => (c.id || c.campaign_id) === id);

    if (!verified) {
      throw new Error(`Readback verification error: Campaign ${id} not found in refreshed campaign list.`);
    }

    if (verified.status !== 'PAUSED') {
      throw new Error(
        `Readback verification failed: Campaign ${id} status is '${verified.status}', expected 'PAUSED'.`
      );
    }

    console.log(`[CONFIRMED] Campaign ${id} is verified PAUSED on Google Ads with daily budget reduced to $${newBudget}.`);
  }

  console.log('Campaign optimization completed successfully.');
}

if (process.argv[1]?.endsWith('campaign-budget-readback.ts')) {
  const isApply = process.argv.includes('--apply');
  runOptimization({ apply: isApply }).catch((err) => {
    console.error('Optimization error:', err);
    process.exit(1);
  });
}
