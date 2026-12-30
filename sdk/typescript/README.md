# @synterai/sdk-js

[![npm version](https://img.shields.io/npm/v/@synterai/sdk-js.svg)](https://www.npmjs.com/package/@synterai/sdk-js)

TypeScript SDK for the [Synter](https://synterai.com) advertising API — manage campaigns across 43+ ad platforms from your own code, with full types and IDE autocomplete.

> **Live on npm (`npm install @synterai/sdk-js`).** Pre-1.0: pin a version in production. Supports multi-platform `campaigns.pause()` and `campaigns.updateBudget()` across Google, Meta (`--daily-budget-major`), LinkedIn, Microsoft, Reddit, TikTok, and X, structured `SynterError` fields (`retryAfterSeconds`, `actionUrl`, `errorStatus`, `nextStep`, `docsUrl`), workspace scoping (`workspaceId` -> `X-Synter-Workspace`), and write-safe retries (`retryWrites: false` by default).

## What this actually talks to

Every method in this SDK calls the same live, production endpoint that powers Synter's MCP server (`@synterai/mcp-server`) and the `synter` CLI: `POST https://synterai.com/api/v1/tools/run`. There is no separate "SDK backend" — if a method works here, it works because the exact same call already works for every MCP client (Claude, Cursor, Codex, Devin, ChatGPT) today.

See [`../sdk-shared/SPEC.md`](../sdk-shared/SPEC.md) and [`../sdk-shared/catalog.json`](../sdk-shared/catalog.json) for the full transport contract this SDK — and every sibling-language SDK — implements.

## Install

```bash
npm install @synterai/sdk-js
```

## Authentication

Get an API key at [synterai.com/developer](https://synterai.com/developer). Keys look like `syn_` followed by 32 base64url characters. Keys issued from a sandbox workspace use the `syn_test_` prefix instead and only work against that sandbox — no live ad-account risk.

> **⚠️ Server-side only.** Your `SYNTER_API_KEY` is a secret that can spend money and modify your ad accounts. Use this SDK from a **backend** — a Node service, a Next.js API route or Server Action, an edge/serverless function. **Never** instantiate `Synter` in client-side code (React components, browser bundles, mobile apps); the key would ship to every visitor. For a React/SPA frontend, call your own backend, and have the backend call Synter.

```ts
import { Synter } from '@synterai/sdk-js';

const synter = new Synter(process.env.SYNTER_API_KEY!);
// or, with options:
const synter = new Synter({
  apiKey: process.env.SYNTER_API_KEY!,
  timeout: 30_000, // ms, default 30s
  maxRetries: 3,   // default 3
});
```

## Quickstart

```ts
import { Synter } from '@synterai/sdk-js';

const synter = new Synter(process.env.SYNTER_API_KEY!);

// List campaigns (defaults to Google if no platform is given)
const campaigns = await synter.campaigns.list({ status: 'ENABLED', limit: 10 });

// Create a Google Search campaign
await synter.campaigns.createSearch({
  campaign_name: 'Q4 Launch',
  daily_budget: 50,
  keywords: ['running shoes'],
  headlines: ['Fast. Light. Yours.', 'New Season, New PR', 'Free Shipping Today'],
  descriptions: ['Premium running shoes built for speed.', 'Order today, ships free.'],
  final_url: 'https://example.com/shoes',
});

// Pull performance metrics
const perf = await synter.analytics.getPerformance({ date_range: 'LAST_30_DAYS' });

// Generate an AI creative
const image = await synter.creative.generateImage({ prompt: 'a running shoe on a cloud, product photography' });

// Escape hatch: call any of the 140+ backend scripts by name
await synter.execute('google_ads_list_audiences', { status: 'ENABLED' }, 'google');
```

## Post-Write Readback Verification (Agent Safety Pattern)

When coding agents or automated scripts modify campaign state (such as pausing overspending campaigns or halving daily budgets), **never trust an HTTP 200 `{success: true}` alone**. Always execute an explicit post-write readback to verify that the upstream ad platform actually persisted and confirmed the state change:

```ts
import { Synter } from '@synterai/sdk-js';

const synter = new Synter(process.env.SYNTER_API_KEY!);

async function optimizeCampaignBudget(campaignId: string, targetCpa: number, isDryRun = true) {
  // 1. Fetch 7-day performance
  const perf = await synter.analytics.getPerformance({ platform: 'google', date_range: 'LAST_7_DAYS' });
  const campaign = (perf.campaigns as any[])?.find(c => c.id === campaignId || c.campaign_id === campaignId);

  if (!campaign) throw new Error(`Campaign ${campaignId} not found`);

  const cost = Number(campaign.cost || 0);
  const conversions = Number(campaign.conversions || 0);

  // Handle missing or zero conversions explicitly — never guess a CPA
  if (conversions <= 0) {
    console.log(`[SKIP] Campaign ${campaignId}: 0 conversions recorded, CPA is undefined.`);
    return;
  }

  const cpa = cost / conversions;
  if (cpa <= targetCpa) {
    console.log(`[OK] Campaign ${campaignId}: CPA $${cpa.toFixed(2)} <= threshold $${targetCpa}. No action needed.`);
    return;
  }

  const currentBudget = Number(campaign.daily_budget || campaign.budget || 50);
  const newBudget = Math.max(1, Math.round(currentBudget * 0.5));

  console.log(`[ACTION] Campaign ${campaignId}: CPA $${cpa.toFixed(2)} > threshold $${targetCpa}. Target: PAUSE and cut budget to $${newBudget}/day.`);

  if (isDryRun) {
    console.log(`[DRY RUN] Would pause campaign ${campaignId} and reduce daily budget from $${currentBudget} to $${newBudget}.`);
    return;
  }

  // 2. Execute mutations in apply mode
  const pauseResult = await synter.campaigns.pause({ campaign_id: campaignId, platform: 'google' });
  const budgetResult = await synter.campaigns.updateBudget({ campaign_id: campaignId, platform: 'google', daily_budget: newBudget });

  // 3. MANDATORY POST-WRITE READBACK VERIFICATION
  // Re-read campaign state from Google Ads to verify provider applied the mutations
  const refreshed = await synter.campaigns.list({ platform: 'google' });
  const verified = (refreshed.campaigns as any[])?.find(c => c.id === campaignId || c.campaign_id === campaignId);

  if (!verified) {
    throw new Error(`Readback verification failed: Campaign ${campaignId} not returned in refreshed list.`);
  }

  if (verified.status !== 'PAUSED') {
    throw new Error(`Readback verification failed: Campaign ${campaignId} status is '${verified.status}', expected 'PAUSED'.`);
  }

  console.log(`[VERIFIED] Campaign ${campaignId} successfully paused and daily budget reduced to $${newBudget}. Confirmed on live platform.`);
}
```

## API surface

Methods are grouped by category, matching the tool catalog:

| Namespace | Methods |
|---|---|
| `synter.campaigns` | `list`, `createSearch`, `createDisplay`, `createPmax`, `pause`, `updateBudget` |
| `synter.analytics` | `getPerformance`, `getDailySpend` |
| `synter.keywords` | `add`, `addNegative` |
| `synter.conversions` | `create`, `list`, `diagnoseTracking` |
| `synter.creative` | `generateImage`, `generateVideo` |
| `synter.meta` | `createCampaign` |
| `synter.linkedin` | `createCampaign` |
| `synter.reddit` | `createCampaign` |
| `synter.audiences` | `stageArtifact`, `sync`, `manage` |
| `synter` (top level) | `listAdAccounts`, `uploadImage`, `listLandingPages`, `execute` |

Every method takes a fully-typed input object (required fields are non-optional in TypeScript) and returns `Promise<Record<string, unknown>>` — the backend scripts return script-specific JSON that isn't worth over-narrowing today.

`synter.execute(scriptName, args, platform?)` is the universal escape hatch: it can call any of the 140+ backend scripts beyond the typed methods above, converting an idiomatic `{flagName: value}` map into the CLI-flag wire format internally.

## Errors

```ts
import { SynterError, SynterValidationError } from '@synterai/sdk-js';

try {
  await synter.campaigns.createSearch({ /* missing required fields */ } as any);
} catch (err) {
  if (err instanceof SynterValidationError) {
    // Caught client-side, before any network call — e.g. a missing required field.
  } else if (err instanceof SynterError) {
    // The API rejected the call: err.status, err.message, err.code, err.details
  }
}
```

The client automatically retries up to 3 times (exponential backoff, 1s base / 10s cap) on `429` responses (honoring `Retry-After`) and on network/timeout errors. Other 4xx/5xx responses are not retried.

## Known issues (intentionally preserved, not "fixed" here)

These mirror real, current production behavior of the backend scripts. The SDK calls the backend exactly as it works today rather than silently diverging — see `../sdk-shared/SPEC.md`'s "Known issues" section and `catalog.json`'s `knownIssues`:

1. `campaigns.pause()` and `campaigns.updateBudget()` accept a `platform` field (their schemas advertise all 7 platforms), but the live dispatch always uses `platform=google` regardless of what's passed.
2. `uploadImage()` accepts an optional `platform` (google/meta/linkedin), but live dispatch always hardcodes `platform=google`.
3. `campaigns.createDisplay()` and `campaigns.createPmax()` use different flag names for the same concept — `--landscape-image`/`--square-image` vs. `--landscape-image-url`/`--square-image-url`.

These are flagged to Joel as product bugs to fix upstream (in `catalog.json` first, then every SDK), not something to patch ad hoc in one language.

## Amp Toolbox

`synter.amp` is a separate, AI-powered toolbox for Amp integration (campaign generation, creative variants, budget optimization, etc.) — see [`AMP_TOOLBOX_README.md`](./AMP_TOOLBOX_README.md). It predates and is independent of the catalog-driven transport rewrite above.

## Development

```bash
npm run build      # tsup, dual ESM/CJS + .d.ts
npm run typecheck  # tsc --noEmit
npx vitest run     # test suite (mocked fetch, no real network/API key required)
```

## License

MIT
