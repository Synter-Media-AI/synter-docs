/**
 * Test: Toolbox helper utilities
 */

import { describe, test, expect } from 'vitest'
import {
  calculateConfidence,
  calculateBudgetSplit,
  validateCampaignBrief,
  generateUTMParams,
  predictROI,
  formatCreativeForPlatform,
  parseTargeting,
  scoreCreative,
} from '../toolbox/helpers'

describe('calculateConfidence', () => {
  test('returns confidence level between 0 and 0.99', () => {
    const variantA = { conversions: 50, impressions: 1000 }
    const variantB = { conversions: 60, impressions: 1000 }
    const result = calculateConfidence(variantA, variantB)

    expect(result).toBeGreaterThanOrEqual(0)
    expect(result).toBeLessThanOrEqual(0.99)
  })

  test('higher z-score produces higher confidence', () => {
    const variantA = { conversions: 50, impressions: 1000 }
    const variantB_small = { conversions: 52, impressions: 1000 }
    const variantB_large = { conversions: 80, impressions: 1000 }

    const smallDiff = calculateConfidence(variantA, variantB_small)
    const largeDiff = calculateConfidence(variantA, variantB_large)

    expect(largeDiff).toBeGreaterThan(smallDiff)
  })

  test('caps at 0.99 for very high z-scores', () => {
    const variantA = { conversions: 10, impressions: 10000 }
    const variantB = { conversions: 500, impressions: 10000 }
    const result = calculateConfidence(variantA, variantB)

    expect(result).toBe(0.99)
  })
})

describe('calculateBudgetSplit', () => {
  test('allocates budget proportionally by ROAS', () => {
    const campaigns = [
      { id: 'c1', roas: 2.0, spend: 100 },
      { id: 'c2', roas: 4.0, spend: 100 },
    ]
    const result = calculateBudgetSplit(campaigns, 1000)

    expect(result).toHaveLength(2)
    expect(result[0].campaignId).toBe('c1')
    expect(result[0].percentage).toBeCloseTo(33.33, 1)
    expect(result[0].allocation).toBeCloseTo(333.33, 1)

    expect(result[1].campaignId).toBe('c2')
    expect(result[1].percentage).toBeCloseTo(66.67, 1)
    expect(result[1].allocation).toBeCloseTo(666.67, 1)
  })

  test('handles single campaign', () => {
    const campaigns = [{ id: 'c1', roas: 3.0, spend: 500 }]
    const result = calculateBudgetSplit(campaigns, 1000)

    expect(result[0].percentage).toBe(100)
    expect(result[0].allocation).toBe(1000)
  })

  test('handles equal ROAS campaigns', () => {
    const campaigns = [
      { id: 'c1', roas: 2.0, spend: 100 },
      { id: 'c2', roas: 2.0, spend: 100 },
    ]
    const result = calculateBudgetSplit(campaigns, 1000)

    expect(result[0].percentage).toBe(50)
    expect(result[1].percentage).toBe(50)
  })
})

describe('validateCampaignBrief', () => {
  const validBrief = {
    product: 'A great product description here',
    audience: 'B2B SaaS companies with 50+ employees',
    goals: ['increase conversions', 'reduce CAC'],
    budget: { total: 5000 },
  }

  test('valid brief passes validation', () => {
    const result = validateCampaignBrief(validBrief)

    expect(result.valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  test('short product description is invalid', () => {
    const brief = { ...validBrief, product: 'short' }
    const result = validateCampaignBrief(brief)

    expect(result.valid).toBe(false)
    expect(result.errors).toContainEqual(expect.stringContaining('Product'))
  })

  test('short audience description is invalid', () => {
    const brief = { ...validBrief, audience: 'short' }
    const result = validateCampaignBrief(brief)

    expect(result.valid).toBe(false)
    expect(result.errors).toContainEqual(expect.stringContaining('Audience'))
  })

  test('empty goals array is invalid', () => {
    const brief = { ...validBrief, goals: [] }
    const result = validateCampaignBrief(brief)

    expect(result.valid).toBe(false)
    expect(result.errors).toContainEqual(expect.stringContaining('goal'))
  })

  test('missing goals is invalid', () => {
    const brief = { ...validBrief, goals: undefined }
    const result = validateCampaignBrief(brief)

    expect(result.valid).toBe(false)
  })

  test('budget under 100 is invalid', () => {
    const brief = { ...validBrief, budget: { total: 50 } }
    const result = validateCampaignBrief(brief)

    expect(result.valid).toBe(false)
    expect(result.errors).toContainEqual(expect.stringContaining('Budget'))
  })

  test('missing budget is invalid', () => {
    const brief = { ...validBrief, budget: undefined }
    const result = validateCampaignBrief(brief)

    expect(result.valid).toBe(false)
  })
})

describe('generateUTMParams', () => {
  test('generates required UTM parameters', () => {
    const result = generateUTMParams({
      source: 'google',
      medium: 'cpc',
      campaign: 'spring-sale',
    })

    expect(result).toContain('utm_source=google')
    expect(result).toContain('utm_medium=cpc')
    expect(result).toContain('utm_campaign=spring-sale')
  })

  test('includes optional term parameter', () => {
    const result = generateUTMParams({
      source: 'google',
      medium: 'cpc',
      campaign: 'test',
      term: 'running shoes',
    })

    expect(result).toContain('utm_term=running+shoes')
  })

  test('includes optional content parameter', () => {
    const result = generateUTMParams({
      source: 'google',
      medium: 'cpc',
      campaign: 'test',
      content: 'banner-v2',
    })

    expect(result).toContain('utm_content=banner-v2')
  })

  test('URL encodes special characters', () => {
    const result = generateUTMParams({
      source: 'google',
      medium: 'cpc',
      campaign: 'spring & summer sale',
    })

    expect(result).toContain('utm_campaign=spring+%26+summer+sale')
  })
})

describe('predictROI', () => {
  test('returns zero values for empty historical data', () => {
    const result = predictROI(1000, [])

    expect(result.expectedRevenue).toBe(0)
    expect(result.expectedROI).toBe(0)
    expect(result.confidence).toBe(0)
  })

  test('calculates expected revenue based on avg ROI', () => {
    const historicalData = [
      { spend: 1000, revenue: 2000 }, // ROI = 100%
      { spend: 1000, revenue: 3000 }, // ROI = 200%
    ]
    const result = predictROI(1000, historicalData)

    expect(result.expectedROI).toBeCloseTo(1.5, 2)
    expect(result.expectedRevenue).toBeCloseTo(2500, 0)
  })

  test('confidence is higher with consistent data', () => {
    const consistentData = [
      { spend: 1000, revenue: 2000 },
      { spend: 1000, revenue: 2000 },
      { spend: 1000, revenue: 2000 },
    ]
    const inconsistentData = [
      { spend: 1000, revenue: 500 },
      { spend: 1000, revenue: 2000 },
      { spend: 1000, revenue: 4000 },
    ]

    const consistentResult = predictROI(1000, consistentData)
    const inconsistentResult = predictROI(1000, inconsistentData)

    expect(consistentResult.confidence).toBeGreaterThan(inconsistentResult.confidence)
  })

  test('confidence is capped at 1', () => {
    const perfectData = [{ spend: 1000, revenue: 2000 }]
    const result = predictROI(1000, perfectData)

    expect(result.confidence).toBeLessThanOrEqual(1)
  })

  test('confidence is floored at 0', () => {
    const wildlyInconsistentData = [
      { spend: 1000, revenue: 10000 },
      { spend: 1000, revenue: 0 },
    ]
    const result = predictROI(1000, wildlyInconsistentData)

    expect(result.confidence).toBeGreaterThanOrEqual(0)
  })
})

describe('formatCreativeForPlatform', () => {
  const longHeadline = 'A'.repeat(100)
  const longDescription = 'B'.repeat(1000)

  test.each([
    ['google', 30, 90],
    ['x', 280, 280],
    ['linkedin', 200, 600],
  ] as const)('truncates to %s limits (headline: %d, desc: %d)', (platform, headlineLimit, descLimit) => {
    const result = formatCreativeForPlatform(
      { headline: longHeadline, description: longDescription },
      platform
    )

    expect(result.headline.length).toBeLessThanOrEqual(headlineLimit)
    expect(result.description.length).toBeLessThanOrEqual(descLimit)
    expect(result.truncated).toBe(true)
  })

  test('reddit has larger limits so short content is not truncated', () => {
    const result = formatCreativeForPlatform(
      { headline: longHeadline, description: longDescription },
      'reddit'
    )
    expect(result.headline.length).toBeLessThanOrEqual(300)
    expect(result.description.length).toBeLessThanOrEqual(40000)
  })

  test('adds ellipsis when truncating', () => {
    const result = formatCreativeForPlatform(
      { headline: longHeadline, description: 'Short desc' },
      'google'
    )

    expect(result.headline.endsWith('...')).toBe(true)
  })

  test('does not truncate short content', () => {
    const result = formatCreativeForPlatform(
      { headline: 'Short headline', description: 'Short description' },
      'google'
    )

    expect(result.truncated).toBe(false)
    expect(result.headline).toBe('Short headline')
    expect(result.description).toBe('Short description')
  })
})

describe('parseTargeting', () => {
  test('transforms to Google format', () => {
    const targeting = {
      keywords: ['shoes', 'running'],
      locations: ['US', 'CA'],
      demographics: { age: [25, 45] },
      devices: ['mobile'],
    }
    const result = parseTargeting(targeting, 'google')

    expect(result.keywords).toEqual(['shoes', 'running'])
    expect(result.locations).toEqual(['US', 'CA'])
    expect(result.ageRange).toEqual([25, 45])
    expect(result.deviceTargeting).toEqual(['mobile'])
  })

  test('transforms to Reddit format', () => {
    const targeting = {
      subreddits: ['r/running', 'r/fitness'],
      interests: ['sports'],
      locations: ['US'],
    }
    const result = parseTargeting(targeting, 'reddit')

    expect(result.subreddits).toEqual(['r/running', 'r/fitness'])
    expect(result.interests).toEqual(['sports'])
    expect(result.locations).toEqual(['US'])
  })

  test('transforms to X format', () => {
    const targeting = {
      keywords: ['tech', 'startup'],
      interests: ['technology'],
      followers: ['@elonmusk'],
    }
    const result = parseTargeting(targeting, 'x')

    expect(result.keywords).toEqual(['tech', 'startup'])
    expect(result.interests).toEqual(['technology'])
    expect(result.followers).toEqual(['@elonmusk'])
  })

  test('transforms to LinkedIn format', () => {
    const targeting = {
      jobTitles: ['CEO', 'CTO'],
      industries: ['Technology'],
      companySizes: ['51-200'],
      seniority: ['Director'],
    }
    const result = parseTargeting(targeting, 'linkedin')

    expect(result.jobTitles).toEqual(['CEO', 'CTO'])
    expect(result.industries).toEqual(['Technology'])
    expect(result.companySizes).toEqual(['51-200'])
    expect(result.seniority).toEqual(['Director'])
  })

  test('provides defaults for missing fields', () => {
    const result = parseTargeting({}, 'google')

    expect(result.keywords).toEqual([])
    expect(result.locations).toEqual([])
    expect(result.ageRange).toEqual([18, 65])
    expect(result.deviceTargeting).toEqual(['mobile', 'desktop'])
  })
})

describe('scoreCreative', () => {
  test('perfect creative scores 100', () => {
    const creative = {
      headline: 'Get 50% Off Today - Free Shipping!',
      description: 'Discover our proven products with guaranteed satisfaction.',
      callToAction: 'Shop Now',
    }
    const result = scoreCreative(creative)

    expect(result.score).toBe(100)
    expect(result.feedback).toEqual(['Creative looks good!'])
  })

  test('short headline deducts 20 points', () => {
    const creative = {
      headline: 'Hi',
      description: 'This is a longer description for testing.',
      callToAction: 'Buy Now',
    }
    const result = scoreCreative(creative)

    expect(result.feedback).toContainEqual(expect.stringContaining('too short'))
  })

  test('long headline deducts 10 points', () => {
    const creative = {
      headline: 'A'.repeat(65),
      description: 'This is a description.',
      callToAction: 'Buy Now',
    }
    const result = scoreCreative(creative)

    expect(result.feedback).toContainEqual(expect.stringContaining('too long'))
  })

  test('missing power words deducts 10 points', () => {
    const creative = {
      headline: 'Check out our products today',
      description: 'This is a description that is long enough.',
      callToAction: 'Buy Now',
    }
    const result = scoreCreative(creative)

    expect(result.feedback).toContainEqual(expect.stringContaining('power words'))
  })

  test('headline without numbers deducts 5 points', () => {
    const creative = {
      headline: 'Free products for everyone today',
      description: 'This is a description that is long enough.',
      callToAction: 'Buy Now',
    }
    const result = scoreCreative(creative)

    expect(result.feedback).toContainEqual(expect.stringContaining('numbers'))
  })

  test('missing CTA deducts 15 points', () => {
    const creative = {
      headline: '50% Off - Free Shipping Today!',
      description: 'This is a description that is long enough.',
    }
    const result = scoreCreative(creative)

    expect(result.feedback).toContainEqual(expect.stringContaining('call-to-action'))
  })

  test('short description deducts 15 points', () => {
    const creative = {
      headline: '50% Off - Free Shipping!',
      description: 'Short',
      callToAction: 'Buy Now',
    }
    const result = scoreCreative(creative)

    expect(result.feedback).toContainEqual(expect.stringContaining('more detailed'))
  })

  test('score does not go below 0', () => {
    const creative = {
      headline: 'Hi',
      description: 'No',
    }
    const result = scoreCreative(creative)

    expect(result.score).toBeGreaterThanOrEqual(0)
  })
})
