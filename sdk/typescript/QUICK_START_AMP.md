# ⚡ Quick Start: Amp Advertising Toolbox

Get started with AI-powered advertising in 5 minutes.

## Step 1: Install SDK

```bash
npm install @synterai/sdk-js
```

## Step 2: Get API Key

1. Go to https://synterai.com/settings/api-keys
2. Click "Create API Key"
3. Copy your key (starts with `sk_live_` or `sk_test_`)

## Step 3: Basic Usage

```typescript
import { Synter } from '@synterai/sdk-js';

// Initialize
const synter = new Synter(process.env.SYNTER_API_KEY);

// Generate a campaign in seconds
const campaign = await synter.amp.generateCampaign({
  product: 'AI-powered email marketing platform',
  audience: 'SaaS marketing managers, 25-45 years old',
  goals: ['conversions', 'brand-awareness'],
  budget: { total: 10000, currency: 'USD' },
  platforms: ['google', 'linkedin']
});

console.log('Strategy:', campaign.strategy);
console.log('Budget:', campaign.budgetAllocation);
console.log('Creatives:', campaign.creatives);
```

## Step 4: Launch Your First Campaign

```typescript
// Use the generated campaign to create real ads
const googleCampaign = await synter.campaigns.create({
  name: 'AI Email Marketing - Google',
  platform: 'google',
  budget: {
    daily: 100,
    total: 3000,
    currency: 'USD'
  },
  creatives: [{
    headline: campaign.creatives[0].headlines[0],
    description: campaign.creatives[0].descriptions[0],
    callToAction: campaign.creatives[0].callsToAction[0]
  }],
  targeting: campaign.targeting[0]
});

// Launch it!
await synter.campaigns.launch(googleCampaign.id);

console.log('✅ Campaign launched!');
```

## Step 5: Enable Auto-Optimization

```typescript
// Let AI optimize your campaigns daily
const result = await synter.amp.autoOptimize({
  campaignIds: [googleCampaign.id],
  dryRun: false, // Apply changes automatically
  minConfidence: 0.8 // Only high-confidence optimizations
});

console.log(`Applied ${result.appliedOptimizations.length} optimizations`);
```

## 🎯 Common Use Cases

### Generate Creative Variants
```typescript
const variants = await synter.amp.generateCreativeVariants({
  productDescription: 'AI email platform',
  count: 5,
  platform: 'google',
  tone: 'professional'
});
```

### Get Keyword Ideas
```typescript
const keywords = await synter.amp.generateKeywords({
  product: 'AI email marketing',
  count: 30
});
```

### Analyze Competitors
```typescript
const analysis = await synter.amp.analyzeCompetitors({
  competitors: ['mailchimp.com', 'hubspot.com']
});
```

### Optimize Budget Allocation
```typescript
const allocation = await synter.amp.optimizeBudgetAllocation({
  totalBudget: 15000,
  platforms: ['google', 'linkedin', 'reddit'],
  goal: 'conversions'
});
```

## 🔧 Configuration

```typescript
const synter = new Synter(
  process.env.SYNTER_API_KEY,
  {
    aiModel: 'gpt-4',        // AI model to use
    autoOptimize: true,      // Enable auto-optimization
    optimizeInterval: 24     // Optimize every 24 hours
  }
);
```

## 📚 Next Steps

- **Full Documentation**: See [AMP_TOOLBOX_README.md](./AMP_TOOLBOX_README.md)
- **Examples**: Check [examples/amp-toolbox-examples.ts](./examples/amp-toolbox-examples.ts)
- **API Reference**: https://synterai.com/docs/amp-toolbox

## 🆘 Troubleshooting

### "Unauthorized" Error
Make sure your API key is set:
```bash
export SYNTER_API_KEY=sk_live_your_key_here
```

### TypeScript Errors
Install type definitions:
```bash
npm install --save-dev @types/node
```

### Import Issues
Use ES modules in package.json:
```json
{
  "type": "module"
}
```

## 💡 Pro Tips

1. **Use Dry Run First**: Test optimizations with `dryRun: true`
2. **Start Small**: Begin with one platform, then expand
3. **Monitor Confidence**: Only apply high-confidence recommendations (>0.8)
4. **Test Creatives**: Use A/B testing for data-driven decisions
5. **Review Regularly**: Check optimization results weekly

## ⭐ Complete Example

```typescript
import { Synter } from '@synterai/sdk-js';

async function launchCampaign() {
  const synter = new Synter(process.env.SYNTER_API_KEY);
  
  // 1. Generate campaign
  const campaign = await synter.amp.generateCampaign({
    product: 'Your product',
    audience: 'Your audience',
    goals: ['conversions'],
    budget: { total: 5000, currency: 'USD' },
    platforms: ['google']
  });
  
  // 2. Create & launch
  const created = await synter.campaigns.create({
    name: 'My First Campaign',
    platform: 'google',
    budget: campaign.budgetAllocation[0],
    creatives: [campaign.creatives[0]]
  });
  
  await synter.campaigns.launch(created.id);
  
  // 3. Enable optimization
  await synter.amp.autoOptimize({
    campaignIds: [created.id],
    dryRun: false
  });
  
  console.log('✅ Campaign live with auto-optimization!');
}

launchCampaign();
```

---

**Ready to ship ads like code?** 🚀
