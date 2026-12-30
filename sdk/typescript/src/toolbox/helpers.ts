/**
 * Helper utilities for the Amp Advertising Toolbox
 */

/**
 * Calculate confidence interval for A/B test results
 */
export function calculateConfidence(
  variantA: { conversions: number; impressions: number },
  variantB: { conversions: number; impressions: number }
): number {
  const rateA = variantA.conversions / variantA.impressions;
  const rateB = variantB.conversions / variantB.impressions;
  
  const seA = Math.sqrt((rateA * (1 - rateA)) / variantA.impressions);
  const seB = Math.sqrt((rateB * (1 - rateB)) / variantB.impressions);
  
  const zScore = Math.abs(rateB - rateA) / Math.sqrt(seA ** 2 + seB ** 2);
  
  // Convert z-score to confidence level (simplified)
  return Math.min(0.99, zScore / 3);
}

/**
 * Calculate optimal budget split based on performance
 */
export function calculateBudgetSplit(
  campaigns: Array<{
    id: string;
    roas: number;
    spend: number;
  }>,
  totalBudget: number
): Array<{
  campaignId: string;
  allocation: number;
  percentage: number;
}> {
  const totalROAS = campaigns.reduce((sum, c) => sum + c.roas, 0);
  
  return campaigns.map((campaign) => {
    const percentage = (campaign.roas / totalROAS) * 100;
    const allocation = (totalBudget * percentage) / 100;
    
    return {
      campaignId: campaign.id,
      allocation,
      percentage,
    };
  });
}

/**
 * Parse and validate campaign brief
 */
export function validateCampaignBrief(brief: any): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (!brief.product || brief.product.trim().length < 10) {
    errors.push('Product description must be at least 10 characters');
  }
  
  if (!brief.audience || brief.audience.trim().length < 10) {
    errors.push('Audience description must be at least 10 characters');
  }
  
  if (!brief.goals || !Array.isArray(brief.goals) || brief.goals.length === 0) {
    errors.push('At least one campaign goal is required');
  }
  
  if (!brief.budget || !brief.budget.total || brief.budget.total < 100) {
    errors.push('Budget must be at least 100');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Generate UTM parameters for campaign tracking
 */
export function generateUTMParams(options: {
  source: string;
  medium: string;
  campaign: string;
  term?: string;
  content?: string;
}): string {
  const params = new URLSearchParams({
    utm_source: options.source,
    utm_medium: options.medium,
    utm_campaign: options.campaign,
  });
  
  if (options.term) {
    params.set('utm_term', options.term);
  }
  
  if (options.content) {
    params.set('utm_content', options.content);
  }
  
  return params.toString();
}

/**
 * Calculate expected ROI based on historical data
 */
export function predictROI(
  budget: number,
  historicalData: Array<{
    spend: number;
    revenue: number;
  }>
): {
  expectedRevenue: number;
  expectedROI: number;
  confidence: number;
} {
  if (historicalData.length === 0) {
    return { expectedRevenue: 0, expectedROI: 0, confidence: 0 };
  }
  
  const avgROI = historicalData.reduce((sum, d) => {
    return sum + ((d.revenue - d.spend) / d.spend);
  }, 0) / historicalData.length;
  
  const expectedRevenue = budget * (1 + avgROI);
  
  // Calculate confidence based on data consistency
  const variance = historicalData.reduce((sum, d) => {
    const roi = (d.revenue - d.spend) / d.spend;
    return sum + Math.pow(roi - avgROI, 2);
  }, 0) / historicalData.length;
  
  const confidence = Math.max(0, Math.min(1, 1 - Math.sqrt(variance)));
  
  return {
    expectedRevenue,
    expectedROI: avgROI,
    confidence,
  };
}

/**
 * Format creative text to fit platform constraints
 */
export function formatCreativeForPlatform(
  creative: {
    headline: string;
    description: string;
  },
  platform: 'google' | 'reddit' | 'x' | 'linkedin'
): {
  headline: string;
  description: string;
  truncated: boolean;
} {
  const limits = {
    google: { headline: 30, description: 90 },
    reddit: { headline: 300, description: 40000 },
    x: { headline: 280, description: 280 },
    linkedin: { headline: 200, description: 600 },
  };
  
  const limit = limits[platform];
  let truncated = false;
  
  let headline = creative.headline;
  if (headline.length > limit.headline) {
    headline = headline.substring(0, limit.headline - 3) + '...';
    truncated = true;
  }
  
  let description = creative.description;
  if (description.length > limit.description) {
    description = description.substring(0, limit.description - 3) + '...';
    truncated = true;
  }
  
  return { headline, description, truncated };
}

/**
 * Parse targeting recommendations into platform-specific format
 */
export function parseTargeting(
  targeting: any,
  platform: 'google' | 'reddit' | 'x' | 'linkedin'
): any {
  // Platform-specific targeting transformation
  switch (platform) {
    case 'google':
      return {
        keywords: targeting.keywords || [],
        locations: targeting.locations || [],
        ageRange: targeting.demographics?.age || [18, 65],
        deviceTargeting: targeting.devices || ['mobile', 'desktop'],
      };
    
    case 'reddit':
      return {
        subreddits: targeting.subreddits || [],
        interests: targeting.interests || [],
        locations: targeting.locations || [],
      };
    
    case 'x':
      return {
        keywords: targeting.keywords || [],
        interests: targeting.interests || [],
        followers: targeting.followers || [],
      };
    
    case 'linkedin':
      return {
        jobTitles: targeting.jobTitles || [],
        industries: targeting.industries || [],
        companySizes: targeting.companySizes || [],
        seniority: targeting.seniority || [],
      };
    
    default:
      return targeting;
  }
}

/**
 * Score creative quality (0-100)
 */
export function scoreCreative(creative: {
  headline: string;
  description: string;
  callToAction?: string;
}): {
  score: number;
  feedback: string[];
} {
  let score = 100;
  const feedback: string[] = [];
  
  // Check headline length
  if (creative.headline.length < 10) {
    score -= 20;
    feedback.push('Headline is too short');
  } else if (creative.headline.length > 60) {
    score -= 10;
    feedback.push('Headline might be too long for some platforms');
  }
  
  // Check for power words
  const powerWords = ['free', 'new', 'proven', 'guaranteed', 'easy', 'instant'];
  const hasPowerWord = powerWords.some((word) =>
    creative.headline.toLowerCase().includes(word)
  );
  if (!hasPowerWord) {
    score -= 10;
    feedback.push('Consider adding power words to headline');
  }
  
  // Check for numbers
  if (!/\d/.test(creative.headline)) {
    score -= 5;
    feedback.push('Headlines with numbers often perform better');
  }
  
  // Check CTA
  if (!creative.callToAction || creative.callToAction.length < 3) {
    score -= 15;
    feedback.push('Add a strong call-to-action');
  }
  
  // Check description
  if (creative.description.length < 20) {
    score -= 15;
    feedback.push('Description should be more detailed');
  }
  
  return {
    score: Math.max(0, score),
    feedback: feedback.length > 0 ? feedback : ['Creative looks good!'],
  };
}
