/**
 * Amp Toolbox Examples
 * 
 * Comprehensive examples showing how to use the Amp advertising toolbox
 */

import { Synter } from '../src';

// ============================================
// EXAMPLE 1: Generate Campaign from Brief
// ============================================

async function example1_generateCampaign() {
  const synter = new Synter(process.env.SYNTER_API_KEY!);
  
  // Generate a complete campaign from a simple brief
  const campaign = await synter.amp.generateCampaign({
    product: 'AI-powered email marketing platform for SaaS companies. Features include automated workflows, predictive analytics, and A/B testing.',
    audience: 'SaaS marketing managers, 28-45 years old, tech-savvy, budget-conscious, looking to improve email conversion rates',
    goals: ['lead-generation', 'brand-awareness', 'product-signups'],
    budget: {
      total: 10000,
      currency: 'USD'
    },
    platforms: ['google', 'linkedin'],
    brandVoice: 'Professional yet approachable, data-driven, innovative',
    competitors: ['Mailchimp', 'HubSpot', 'ActiveCampaign']
  });
  
  console.log('Generated Campaign Strategy:');
  console.log(campaign.strategy);
  
  console.log('\nBudget Allocation:');
  campaign.budgetAllocation.forEach(alloc => {
    console.log(`  ${alloc.platform}: $${alloc.amount} (${alloc.percentage}%)`);
  });
  
  console.log('\nGenerated Ad Creatives:');
  campaign.creatives.forEach((creative, i) => {
    console.log(`\n  Platform: ${creative.platform}`);
    console.log(`  Headlines: ${creative.headlines.join(', ')}`);
    console.log(`  CTAs: ${creative.callsToAction.join(', ')}`);
  });
}

// ============================================
// EXAMPLE 2: A/B Testing Workflow
// ============================================

async function example2_abTesting() {
  const synter = new Synter(process.env.SYNTER_API_KEY!);
  
  // Step 1: Generate creative variants
  const variants = await synter.amp.generateCreativeVariants({
    productDescription: 'AI email marketing platform with 10x ROI',
    count: 5,
    platform: 'google',
    tone: 'professional'
  });
  
  console.log(`Generated ${variants.length} creative variants`);
  
  // Step 2: Create A/B test with top 2 variants
  const test = await synter.amp.createABTest({
    campaignId: 'cmp_123',
    variants: [
      {
        headline: variants[0].headline,
        description: variants[0].description,
        callToAction: variants[0].callToAction
      },
      {
        headline: variants[1].headline,
        description: variants[1].description,
        callToAction: variants[1].callToAction
      }
    ],
    trafficSplit: [50, 50],
    duration: '7d',
    successMetric: 'conversions'
  });
  
  console.log(`A/B Test Created: ${test.testId}`);
  console.log(`Running from ${test.startDate} to ${test.endDate}`);
  
  // Step 3: Check results later
  setTimeout(async () => {
    const results = await synter.amp.getABTestResults(test.testId);
    
    if (results.status === 'completed' && results.winner) {
      console.log(`\nWinner: Variant ${results.winner.variantId}`);
      console.log(`Confidence: ${(results.winner.confidence * 100).toFixed(1)}%`);
      console.log(`Improvement: ${results.winner.improvement.toFixed(1)}%`);
    }
  }, 7 * 24 * 60 * 60 * 1000); // Check after 7 days
}

// ============================================
// EXAMPLE 3: Auto-Optimization
// ============================================

async function example3_autoOptimization() {
  const synter = new Synter(process.env.SYNTER_API_KEY!, {
    autoOptimize: true,
    optimizeInterval: 24 // Run every 24 hours
  });
  
  // Get optimization recommendations (dry run first)
  const recommendations = await synter.amp.getOptimizationRecommendations({
    campaignIds: ['cmp_123', 'cmp_456'],
    window: '7d',
    minConfidence: 0.7
  });
  
  console.log(`Found ${recommendations.length} optimization opportunities:`);
  
  recommendations.forEach((rec, i) => {
    console.log(`\n${i + 1}. ${rec.type.toUpperCase()} Optimization`);
    console.log(`   Campaign: ${rec.campaignId}`);
    console.log(`   Current: ${rec.current.metric} = ${rec.current.value}`);
    console.log(`   Recommendation: ${rec.recommendation}`);
    console.log(`   Expected Impact: ${rec.expectedImpact.change > 0 ? '+' : ''}${rec.expectedImpact.changePercent}%`);
    console.log(`   Confidence: ${(rec.confidence * 100).toFixed(1)}%`);
    console.log(`   Reasoning: ${rec.reasoning}`);
  });
  
  // Apply optimizations automatically (after review)
  const result = await synter.amp.autoOptimize({
    campaignIds: ['cmp_123', 'cmp_456'],
    dryRun: false, // Actually apply changes
    optimizationTypes: ['budget', 'bidding'],
    minConfidence: 0.8 // Only apply high-confidence optimizations
  });
  
  console.log(`\nApplied ${result.appliedOptimizations.length} optimizations`);
  console.log(`Skipped ${result.skippedOptimizations.length} low-confidence optimizations`);
}

// ============================================
// EXAMPLE 4: Keyword Research
// ============================================

async function example4_keywordResearch() {
  const synter = new Synter(process.env.SYNTER_API_KEY!);
  
  const keywordData = await synter.amp.generateKeywords({
    product: 'AI-powered email marketing platform for SaaS',
    audience: 'SaaS marketing managers',
    competitors: ['Mailchimp', 'HubSpot'],
    count: 50
  });
  
  // Filter by intent
  const commercialKeywords = keywordData.keywords.filter(
    k => k.intent === 'commercial' && k.relevanceScore > 0.7
  );
  
  console.log('Top Commercial Intent Keywords:');
  commercialKeywords.slice(0, 10).forEach((kw, i) => {
    console.log(`${i + 1}. "${kw.keyword}"`);
    console.log(`   Volume: ${kw.estimatedVolume || 'N/A'}`);
    console.log(`   Competition: ${kw.competition}`);
    console.log(`   Relevance: ${(kw.relevanceScore * 100).toFixed(0)}%`);
  });
}

// ============================================
// EXAMPLE 5: Competitor Analysis
// ============================================

async function example5_competitorAnalysis() {
  const synter = new Synter(process.env.SYNTER_API_KEY!);
  
  const analysis = await synter.amp.analyzeCompetitors({
    competitors: ['mailchimp.com', 'hubspot.com', 'activecampaign.com'],
    industry: 'SaaS Email Marketing'
  });
  
  console.log('Competitor Analysis:\n');
  
  analysis.competitors.forEach(comp => {
    console.log(`${comp.name} (${comp.url})`);
    console.log(`  Ad Strategies: ${comp.adStrategies.join(', ')}`);
    console.log(`  Messaging: ${comp.messaging.join(', ')}`);
    console.log(`  Strengths: ${comp.strengths.join(', ')}`);
    console.log(`  Weaknesses: ${comp.weaknesses.join(', ')}`);
    console.log('');
  });
  
  console.log('Opportunities:');
  analysis.opportunities.forEach(opp => console.log(`  - ${opp}`));
  
  console.log('\nRecommendations:');
  analysis.recommendations.forEach(rec => console.log(`  - ${rec}`));
}

// ============================================
// EXAMPLE 6: Budget Optimization
// ============================================

async function example6_budgetOptimization() {
  const synter = new Synter(process.env.SYNTER_API_KEY!);
  
  const allocation = await synter.amp.optimizeBudgetAllocation({
    totalBudget: 15000,
    platforms: ['google', 'linkedin', 'reddit'],
    goal: 'conversions',
    constraints: {
      minPerPlatform: 1000,
      maxPerPlatform: 10000
    }
  });
  
  console.log(`Budget Allocation for $${allocation.totalBudget}:`);
  console.log(`Expected Overall ROI: ${allocation.expectedOverallROI.toFixed(2)}x\n`);
  
  allocation.allocation.forEach(alloc => {
    console.log(`${alloc.platform.toUpperCase()}:`);
    console.log(`  Amount: $${alloc.amount}`);
    console.log(`  Percentage: ${alloc.percentage.toFixed(1)}%`);
    console.log(`  Expected ROI: ${alloc.expectedROI.toFixed(2)}x`);
    console.log(`  Reasoning: ${alloc.reasoning}`);
    console.log('');
  });
}

// ============================================
// EXAMPLE 7: Persona Generation
// ============================================

async function example7_personaGeneration() {
  const synter = new Synter(process.env.SYNTER_API_KEY!);
  
  const personas = await synter.amp.generatePersonas({
    product: 'AI email marketing platform',
    industry: 'SaaS',
    count: 3
  });
  
  console.log('Generated Audience Personas:\n');
  
  personas.personas.forEach((persona, i) => {
    console.log(`${i + 1}. ${persona.name}`);
    console.log(`   Demographics:`);
    console.log(`     Age: ${persona.demographics.age}`);
    console.log(`     Location: ${persona.demographics.location}`);
    console.log(`   Interests: ${persona.psychographics.interests.join(', ')}`);
    console.log(`   Pain Points: ${persona.psychographics.painPoints.join(', ')}`);
    console.log(`   Preferred Platforms: ${persona.behavior.platforms.join(', ')}`);
    console.log(`   Messaging Tips:`);
    persona.messagingTips.forEach(tip => console.log(`     - ${tip}`));
    console.log('');
  });
}

// ============================================
// EXAMPLE 8: Performance Prediction
// ============================================

async function example8_performancePrediction() {
  const synter = new Synter(process.env.SYNTER_API_KEY!);
  
  const prediction = await synter.amp.predictPerformance({
    platform: 'google',
    budget: {
      daily: 100,
      total: 3000
    },
    targeting: {
      keywords: ['email marketing software', 'email automation', 'marketing automation'],
      locations: ['US', 'CA', 'UK']
    },
    creative: {
      headline: 'AI-Powered Email Marketing - 10x Your ROI',
      description: 'Automated workflows, predictive analytics, and A/B testing in one platform'
    }
  });
  
  console.log('Performance Prediction:');
  console.log(`Confidence: ${(prediction.confidence * 100).toFixed(1)}%\n`);
  
  console.log('Estimated Metrics:');
  console.log(`  Impressions: ${prediction.estimatedMetrics.impressions.min.toLocaleString()} - ${prediction.estimatedMetrics.impressions.max.toLocaleString()}`);
  console.log(`  Expected: ${prediction.estimatedMetrics.impressions.expected.toLocaleString()}`);
  console.log('');
  console.log(`  Clicks: ${prediction.estimatedMetrics.clicks.min.toLocaleString()} - ${prediction.estimatedMetrics.clicks.max.toLocaleString()}`);
  console.log(`  Expected: ${prediction.estimatedMetrics.clicks.expected.toLocaleString()}`);
  console.log('');
  console.log(`  Conversions: ${prediction.estimatedMetrics.conversions.min} - ${prediction.estimatedMetrics.conversions.max}`);
  console.log(`  Expected: ${prediction.estimatedMetrics.conversions.expected}`);
  console.log('');
  console.log(`  CPA: $${prediction.estimatedMetrics.cpa.min} - $${prediction.estimatedMetrics.cpa.max}`);
  console.log(`  Expected: $${prediction.estimatedMetrics.cpa.expected}`);
  
  console.log('\nRecommendations:');
  prediction.recommendations.forEach(rec => console.log(`  - ${rec}`));
}

// ============================================
// EXAMPLE 9: Complete Workflow
// ============================================

async function example9_completeWorkflow() {
  const synter = new Synter(process.env.SYNTER_API_KEY!);
  
  console.log('=== COMPLETE AMP ADVERTISING WORKFLOW ===\n');
  
  // Step 1: Generate campaign from brief
  console.log('Step 1: Generating campaign...');
  const campaign = await synter.amp.generateCampaign({
    product: 'AI email marketing platform',
    audience: 'SaaS marketing managers',
    goals: ['conversions'],
    budget: { total: 10000, currency: 'USD' },
    platforms: ['google', 'linkedin']
  });
  
  // Step 2: Generate personas
  console.log('Step 2: Creating audience personas...');
  const personas = await synter.amp.generatePersonas({
    product: 'AI email marketing platform',
    count: 2
  });
  
  // Step 3: Analyze competitors
  console.log('Step 3: Analyzing competitors...');
  const competitorAnalysis = await synter.amp.analyzeCompetitors({
    competitors: ['mailchimp.com', 'hubspot.com']
  });
  
  // Step 4: Generate keyword research
  console.log('Step 4: Researching keywords...');
  const keywords = await synter.amp.generateKeywords({
    product: 'AI email marketing platform',
    count: 30
  });
  
  // Step 5: Create campaigns on each platform
  console.log('Step 5: Creating campaigns...');
  const createdCampaigns = [];
  for (const creative of campaign.creatives) {
    const platformCampaign = await synter.campaigns.create({
      name: `AI Email Marketing - ${creative.platform}`,
      platform: creative.platform as any,
      budget: {
        daily: campaign.budgetAllocation.find(b => b.platform === creative.platform)!.amount / 30,
        total: campaign.budgetAllocation.find(b => b.platform === creative.platform)!.amount,
        currency: 'USD'
      },
      targeting: campaign.targeting.find(t => t.platform === creative.platform),
      creatives: [{
        headline: creative.headlines[0],
        description: creative.descriptions[0],
        callToAction: creative.callsToAction[0]
      }]
    });
    createdCampaigns.push(platformCampaign);
  }
  
  // Step 6: Launch campaigns
  console.log('Step 6: Launching campaigns...');
  for (const camp of createdCampaigns) {
    await synter.campaigns.launch(camp.id);
  }
  
  // Step 7: Set up auto-optimization
  console.log('Step 7: Enabling auto-optimization...');
  await synter.agents.run('budget-optimizer', {
    dryRun: false,
    params: {
      campaignIds: createdCampaigns.map(c => c.id),
      schedule: 'daily'
    }
  });
  
  console.log('\n=== WORKFLOW COMPLETE ===');
  console.log(`Created ${createdCampaigns.length} campaigns`);
  console.log('Auto-optimization enabled');
  console.log('Monitor performance at: https://synterai.com/dashboard');
}

// Run examples
if (require.main === module) {
  const exampleName = process.argv[2];
  
  switch (exampleName) {
    case '1':
      example1_generateCampaign();
      break;
    case '2':
      example2_abTesting();
      break;
    case '3':
      example3_autoOptimization();
      break;
    case '4':
      example4_keywordResearch();
      break;
    case '5':
      example5_competitorAnalysis();
      break;
    case '6':
      example6_budgetOptimization();
      break;
    case '7':
      example7_personaGeneration();
      break;
    case '8':
      example8_performancePrediction();
      break;
    case '9':
      example9_completeWorkflow();
      break;
    default:
      console.log('Usage: node examples/amp-toolbox-examples.js [1-9]');
      console.log('');
      console.log('Examples:');
      console.log('  1 - Generate Campaign from Brief');
      console.log('  2 - A/B Testing Workflow');
      console.log('  3 - Auto-Optimization');
      console.log('  4 - Keyword Research');
      console.log('  5 - Competitor Analysis');
      console.log('  6 - Budget Optimization');
      console.log('  7 - Persona Generation');
      console.log('  8 - Performance Prediction');
      console.log('  9 - Complete Workflow');
  }
}
