# Amp Advertising Toolbox

The Amp Advertising Toolbox is a collection of AI-powered tools built into the Synter SDK, designed specifically for Amp integration. It provides intelligent campaign management, creative generation, and optimization capabilities that go beyond traditional advertising APIs.

## 🚀 Quick Start

```typescript
import { Synter } from '@synterai/sdk-js';

const synter = new Synter(process.env.SYNTER_API_KEY);

// Generate a complete campaign from a simple brief
const campaign = await synter.amp.generateCampaign({
  product: 'AI-powered email marketing platform',
  audience: 'SaaS marketing managers, 28-45 years old',
  goals: ['lead-generation', 'conversions'],
  budget: { total: 10000, currency: 'USD' },
  platforms: ['google', 'linkedin'],
  brandVoice: 'Professional, data-driven, innovative'
});

console.log(campaign.strategy);
console.log(campaign.creatives);
console.log(campaign.budgetAllocation);
```

## 📦 Installation

```bash
npm install @synterai/sdk-js
```

## 🎯 Features

### 1. **AI Campaign Generation**
Transform a simple brief into a complete, multi-platform advertising campaign with creatives, targeting, and budget allocation.

```typescript
const campaign = await synter.amp.generateCampaign({
  product: 'Your product description',
  audience: 'Target audience description',
  goals: ['conversions', 'brand-awareness'],
  budget: { total: 10000, currency: 'USD' },
  platforms: ['google', 'linkedin', 'reddit']
});
```

**Output:**
- Campaign strategy overview
- Budget allocation by platform
- Generated ad creatives (headlines, descriptions, CTAs)
- Targeting recommendations
- KPIs to track

### 2. **Creative A/B Testing**
Generate variations and automatically test what works best.

```typescript
// Generate creative variants
const variants = await synter.amp.generateCreativeVariants({
  productDescription: 'AI email marketing with 10x ROI',
  count: 5,
  platform: 'google',
  tone: 'professional'
});

// Create A/B test
const test = await synter.amp.createABTest({
  campaignId: 'cmp_123',
  variants: variants.slice(0, 2),
  trafficSplit: [50, 50],
  duration: '7d',
  successMetric: 'conversions'
});

// Get results
const results = await synter.amp.getABTestResults(test.testId);
console.log(results.winner);
```

### 3. **Intelligent Auto-Optimization**
AI-powered recommendations and automatic optimization based on performance data.

```typescript
// Get optimization recommendations
const recommendations = await synter.amp.getOptimizationRecommendations({
  campaignIds: ['cmp_123', 'cmp_456'],
  window: '7d',
  minConfidence: 0.7
});

// Auto-optimize (with dry run first)
const result = await synter.amp.autoOptimize({
  campaignIds: ['cmp_123'],
  dryRun: true, // Preview changes
  optimizationTypes: ['budget', 'bidding'],
  minConfidence: 0.8
});
```

### 4. **AI Keyword Research**
Generate keyword suggestions with intent classification and relevance scoring.

```typescript
const keywords = await synter.amp.generateKeywords({
  product: 'AI email marketing platform',
  audience: 'SaaS marketers',
  competitors: ['Mailchimp', 'HubSpot'],
  count: 50
});

// Filter by commercial intent
const commercial = keywords.keywords.filter(
  k => k.intent === 'commercial' && k.relevanceScore > 0.7
);
```

### 5. **Competitor Analysis**
Analyze competitor advertising strategies and get actionable insights.

```typescript
const analysis = await synter.amp.analyzeCompetitors({
  competitors: ['competitor1.com', 'competitor2.com'],
  industry: 'SaaS'
});

console.log(analysis.opportunities);
console.log(analysis.recommendations);
```

### 6. **Smart Budget Allocation**
AI-powered budget distribution across platforms for maximum ROI.

```typescript
const allocation = await synter.amp.optimizeBudgetAllocation({
  totalBudget: 15000,
  platforms: ['google', 'linkedin', 'reddit'],
  goal: 'conversions',
  constraints: {
    minPerPlatform: 1000,
    maxPerPlatform: 10000
  }
});
```

### 7. **Audience Persona Generation**
Create detailed audience personas based on campaign data and industry knowledge.

```typescript
const personas = await synter.amp.generatePersonas({
  product: 'AI email marketing platform',
  industry: 'SaaS',
  count: 3
});

personas.personas.forEach(persona => {
  console.log(persona.name);
  console.log(persona.psychographics.painPoints);
  console.log(persona.messagingTips);
});
```

### 8. **Performance Prediction**
Predict campaign performance before launch.

```typescript
const prediction = await synter.amp.predictPerformance({
  platform: 'google',
  budget: { daily: 100, total: 3000 },
  targeting: { keywords: ['email marketing'] },
  creative: { headline: 'Transform Your Email Marketing' }
});

console.log(prediction.estimatedMetrics);
console.log(prediction.recommendations);
```

## 🎨 Complete Workflow Example

```typescript
import { Synter } from '@synterai/sdk-js';

const synter = new Synter(process.env.SYNTER_API_KEY);

// 1. Generate campaign from brief
const campaign = await synter.amp.generateCampaign({
  product: 'AI email marketing platform for SaaS',
  audience: 'Marketing managers at B2B SaaS companies',
  goals: ['conversions', 'brand-awareness'],
  budget: { total: 20000, currency: 'USD' },
  platforms: ['google', 'linkedin'],
  brandVoice: 'Professional, innovative, data-driven'
});

// 2. Create personas
const personas = await synter.amp.generatePersonas({
  product: campaign.strategy,
  count: 2
});

// 3. Generate keywords
const keywords = await synter.amp.generateKeywords({
  product: 'AI email marketing platform',
  count: 50
});

// 4. Create campaigns
const createdCampaigns = [];
for (const creative of campaign.creatives) {
  const newCampaign = await synter.campaigns.create({
    name: `Email Marketing - ${creative.platform}`,
    platform: creative.platform as any,
    budget: campaign.budgetAllocation.find(b => b.platform === creative.platform)!,
    targeting: campaign.targeting.find(t => t.platform === creative.platform),
    creatives: [{
      headline: creative.headlines[0],
      description: creative.descriptions[0],
      callToAction: creative.callsToAction[0]
    }]
  });
  createdCampaigns.push(newCampaign);
}

// 5. Launch with auto-optimization
for (const camp of createdCampaigns) {
  await synter.campaigns.launch(camp.id);
}

// 6. Enable auto-optimization
await synter.amp.autoOptimize({
  campaignIds: createdCampaigns.map(c => c.id),
  dryRun: false,
  optimizationTypes: ['budget', 'bidding', 'creative'],
  minConfidence: 0.75
});

console.log('✅ Campaign launched with AI-powered optimization!');
```

## 🛠️ Helper Utilities

The toolbox includes helpful utilities for common tasks:

```typescript
import {
  calculateConfidence,
  calculateBudgetSplit,
  validateCampaignBrief,
  generateUTMParams,
  predictROI,
  formatCreativeForPlatform,
  scoreCreative
} from '@synterai/sdk-js/toolbox/helpers';

// Score creative quality
const score = scoreCreative({
  headline: 'Transform Your Email Marketing',
  description: 'AI-powered automation for 10x ROI',
  callToAction: 'Start Free Trial'
});
console.log(score.score); // 0-100
console.log(score.feedback);

// Format for specific platform
const formatted = formatCreativeForPlatform(
  {
    headline: 'Very long headline that might exceed limits',
    description: 'Description text'
  },
  'google'
);

// Generate UTM parameters
const utm = generateUTMParams({
  source: 'google',
  medium: 'cpc',
  campaign: 'email-marketing-q4',
  term: 'email automation'
});
```

## ⚙️ Configuration

Configure the Amp Toolbox when initializing the SDK:

```typescript
const synter = new Synter(
  process.env.SYNTER_API_KEY,
  {
    aiModel: 'gpt-4', // or 'gpt-4-turbo', 'gpt-3.5-turbo'
    autoOptimize: true,
    optimizeInterval: 24, // hours
    enableABTesting: true
  }
);
```

## 📊 Real-World Use Cases

### Use Case 1: Launch Campaign in 5 Minutes
```typescript
const campaign = await synter.amp.generateCampaign(brief);
const createdCampaign = await synter.campaigns.create({
  ...campaign.creatives[0],
  budget: campaign.budgetAllocation[0]
});
await synter.campaigns.launch(createdCampaign.id);
```

### Use Case 2: Continuous Optimization
```typescript
// Run daily
setInterval(async () => {
  const result = await synter.amp.autoOptimize({
    dryRun: false,
    minConfidence: 0.8
  });
  console.log(`Applied ${result.appliedOptimizations.length} optimizations`);
}, 24 * 60 * 60 * 1000);
```

### Use Case 3: Multi-Platform Expansion
```typescript
const allocation = await synter.amp.optimizeBudgetAllocation({
  totalBudget: 50000,
  platforms: ['google', 'linkedin', 'reddit', 'x'],
  goal: 'conversions'
});

// Create campaign on each recommended platform
for (const alloc of allocation.allocation) {
  // ... create campaign
}
```

## 🔐 Authentication

All Amp Toolbox features require a valid API key:

```typescript
// Get your API key from https://synterai.com/settings/api-keys
const synter = new Synter('sk_live_your_api_key_here');
```

## 📚 API Reference

### `amp.generateCampaign(brief: CampaignBriefInput): Promise<GeneratedCampaign>`
Generate complete campaign from brief description.

### `amp.generateCreativeVariants(options): Promise<CreativeVariant[]>`
Generate creative variations for A/B testing.

### `amp.getOptimizationRecommendations(options): Promise<OptimizationRecommendation[]>`
Get AI-powered optimization recommendations.

### `amp.autoOptimize(options): Promise<AutoOptimizeResult>`
Automatically apply performance optimizations.

### `amp.generateKeywords(options): Promise<KeywordResult>`
Generate keyword suggestions with intent classification.

### `amp.analyzeCompetitors(options): Promise<CompetitorAnalysis>`
Analyze competitor advertising strategies.

### `amp.createABTest(options): Promise<ABTest>`
Create A/B test for campaign creatives.

### `amp.getABTestResults(testId: string): Promise<ABTestResults>`
Get A/B test results and winner.

### `amp.generatePersonas(options): Promise<PersonaResult>`
Generate audience personas.

### `amp.predictPerformance(options): Promise<PerformancePrediction>`
Predict campaign performance before launch.

### `amp.optimizeBudgetAllocation(options): Promise<BudgetAllocation>`
Get optimal budget distribution across platforms.

## 🌟 Why Amp Toolbox?

- **🤖 AI-Powered**: Leverages GPT-4 for intelligent campaign creation and optimization
- **⚡ Fast**: Generate complete campaigns in seconds, not hours
- **📈 Data-Driven**: All recommendations backed by performance data and ML models
- **🎯 Multi-Platform**: Unified interface for Google, LinkedIn, Reddit, and X
- **🔍 Transparent**: Full visibility into AI reasoning and confidence scores
- **🛡️ Safe**: Dry-run mode for all destructive operations
- **🔧 Flexible**: Use as much or as little automation as you want

## 🤝 Support

- **Documentation**: https://synterai.com/docs/amp-toolbox
- **Discord**: https://discord.gg/syntermedia
- **Email**: support@syntermedia.ai

## 📄 License

MIT License - See LICENSE file for details

---

**Ship ads like you ship code.** 🚀
