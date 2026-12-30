/**
 * Test: UTM parameter utilities
 */

import { describe, test, expect } from 'vitest'
import {
  buildUTMParameters,
  buildTrackingURL,
  extractUTMParameters,
  validateUTMTemplate,
  generateDefaultUTMTemplate,
} from '../utils/utm'
import type { UTMTemplate, Platform } from '../types'

describe('buildUTMParameters', () => {
  test('replaces Google template variables with platform macros', () => {
    const template: UTMTemplate = {
      source: 'google',
      medium: 'cpc',
      campaign: 'my-campaign',
      content: '{{ad_id}}',
      term: '{{keyword}}',
    }
    const result = buildUTMParameters(template, 'google')

    expect(result.source).toBe('google')
    expect(result.medium).toBe('cpc')
    expect(result.campaign).toBe('my-campaign')
    expect(result.content).toBe('{creative}')
    expect(result.term).toBe('{keyword}')
  })

  test('replaces Reddit template variables with platform macros', () => {
    const template: UTMTemplate = {
      source: 'reddit',
      medium: 'cpc',
      campaign: 'my-campaign',
      content: '{{ad_id}}',
    }
    const result = buildUTMParameters(template, 'reddit')

    expect(result.content).toBe('{{ad_id}}')
  })

  test('replaces X template variables with platform macros', () => {
    const template: UTMTemplate = {
      source: 'x',
      medium: 'cpc',
      campaign: 'my-campaign',
      content: '{{campaign_id}}',
    }
    const result = buildUTMParameters(template, 'x')

    expect(result.content).toBe('{campaign_id}')
  })

  test('uses platform as default source', () => {
    const template: UTMTemplate = {
      source: '',
      medium: 'cpc',
      campaign: 'test',
    }
    const result = buildUTMParameters(template, 'google')

    expect(result.source).toBe('google')
  })

  test('uses cpc as default medium', () => {
    const template: UTMTemplate = {
      source: 'google',
      medium: '',
      campaign: 'test',
    }
    const result = buildUTMParameters(template, 'google')

    expect(result.medium).toBe('cpc')
  })

  test('handles undefined content and term', () => {
    const template: UTMTemplate = {
      source: 'google',
      medium: 'cpc',
      campaign: 'test',
    }
    const result = buildUTMParameters(template, 'google')

    expect(result.content).toBeUndefined()
    expect(result.term).toBeUndefined()
  })

  test('replaces multiple template variables in single value', () => {
    const template: UTMTemplate = {
      source: 'google',
      medium: 'cpc',
      campaign: 'test',
      content: '{{campaign_id}}-{{ad_id}}',
    }
    const result = buildUTMParameters(template, 'google')

    expect(result.content).toBe('{campaignid}-{creative}')
  })
})

describe('buildTrackingURL', () => {
  test('adds UTM parameters to URL', () => {
    const baseUrl = 'https://example.com/page'
    const utmParams = {
      source: 'google',
      medium: 'cpc',
      campaign: 'spring-sale',
    }
    const result = buildTrackingURL(baseUrl, utmParams)

    expect(result).toContain('utm_source=google')
    expect(result).toContain('utm_medium=cpc')
    expect(result).toContain('utm_campaign=spring-sale')
  })

  test('adds optional content parameter', () => {
    const baseUrl = 'https://example.com'
    const utmParams = {
      source: 'google',
      medium: 'cpc',
      campaign: 'test',
      content: 'banner-1',
    }
    const result = buildTrackingURL(baseUrl, utmParams)

    expect(result).toContain('utm_content=banner-1')
  })

  test('adds optional term parameter', () => {
    const baseUrl = 'https://example.com'
    const utmParams = {
      source: 'google',
      medium: 'cpc',
      campaign: 'test',
      term: 'running+shoes',
    }
    const result = buildTrackingURL(baseUrl, utmParams)

    expect(result).toContain('utm_term=running%2Bshoes')
  })

  test('preserves existing query parameters', () => {
    const baseUrl = 'https://example.com?existing=param'
    const utmParams = {
      source: 'google',
      medium: 'cpc',
      campaign: 'test',
    }
    const result = buildTrackingURL(baseUrl, utmParams)

    expect(result).toContain('existing=param')
    expect(result).toContain('utm_source=google')
  })

  test('handles URL with hash', () => {
    const baseUrl = 'https://example.com/page#section'
    const utmParams = {
      source: 'google',
      medium: 'cpc',
      campaign: 'test',
    }
    const result = buildTrackingURL(baseUrl, utmParams)

    expect(result).toContain('utm_source=google')
    expect(result).toContain('#section')
  })
})

describe('extractUTMParameters', () => {
  test('extracts all UTM parameters from URL', () => {
    const url =
      'https://example.com?utm_source=google&utm_medium=cpc&utm_campaign=spring&utm_content=banner&utm_term=shoes'
    const result = extractUTMParameters(url)

    expect(result.source).toBe('google')
    expect(result.medium).toBe('cpc')
    expect(result.campaign).toBe('spring')
    expect(result.content).toBe('banner')
    expect(result.term).toBe('shoes')
  })

  test('returns undefined for missing parameters', () => {
    const url = 'https://example.com?utm_source=google'
    const result = extractUTMParameters(url)

    expect(result.source).toBe('google')
    expect(result.medium).toBeUndefined()
    expect(result.campaign).toBeUndefined()
    expect(result.content).toBeUndefined()
    expect(result.term).toBeUndefined()
  })

  test('handles URL with no UTM parameters', () => {
    const url = 'https://example.com/page?foo=bar'
    const result = extractUTMParameters(url)

    expect(result.source).toBeUndefined()
    expect(result.medium).toBeUndefined()
    expect(result.campaign).toBeUndefined()
  })

  test('handles URL with encoded values', () => {
    const url = 'https://example.com?utm_source=google&utm_campaign=spring%20sale'
    const result = extractUTMParameters(url)

    expect(result.campaign).toBe('spring sale')
  })
})

describe('validateUTMTemplate', () => {
  test('valid template returns no errors', () => {
    const template: UTMTemplate = {
      source: 'google',
      medium: 'cpc',
      campaign: 'spring-sale',
    }
    const result = validateUTMTemplate(template)

    expect(result.valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  test('missing source is invalid', () => {
    const template = {
      source: '',
      medium: 'cpc',
      campaign: 'test',
    } as UTMTemplate
    const result = validateUTMTemplate(template)

    expect(result.valid).toBe(false)
    expect(result.errors).toContain('utm_source is required')
  })

  test('missing medium is invalid', () => {
    const template = {
      source: 'google',
      medium: '',
      campaign: 'test',
    } as UTMTemplate
    const result = validateUTMTemplate(template)

    expect(result.valid).toBe(false)
    expect(result.errors).toContain('utm_medium is required')
  })

  test('missing campaign is invalid', () => {
    const template = {
      source: 'google',
      medium: 'cpc',
      campaign: '',
    } as UTMTemplate
    const result = validateUTMTemplate(template)

    expect(result.valid).toBe(false)
    expect(result.errors).toContain('utm_campaign is required')
  })

  test('allows valid characters including template braces', () => {
    const template: UTMTemplate = {
      source: 'google',
      medium: 'cpc',
      campaign: 'spring_sale-2024',
      content: '{campaignid}',
      term: '{{keyword}}',
    }
    const result = validateUTMTemplate(template)

    expect(result.valid).toBe(true)
  })

  test('invalid characters in source', () => {
    const template: UTMTemplate = {
      source: 'google ads',
      medium: 'cpc',
      campaign: 'test',
    }
    const result = validateUTMTemplate(template)

    expect(result.valid).toBe(false)
    expect(result.errors).toContainEqual(expect.stringContaining('source'))
    expect(result.errors).toContainEqual(expect.stringContaining('invalid characters'))
  })

  test('collects multiple errors', () => {
    const template = {
      source: '',
      medium: '',
      campaign: '',
    } as UTMTemplate
    const result = validateUTMTemplate(template)

    expect(result.valid).toBe(false)
    expect(result.errors.length).toBe(3)
  })
})

describe('generateDefaultUTMTemplate', () => {
  test.each<[Platform, string]>([
    ['google', 'google'],
    ['reddit', 'reddit'],
    ['x', 'x'],
  ])('uses platform "%s" as source', (platform, expectedSource) => {
    const template = generateDefaultUTMTemplate(platform, 'Test Campaign')

    expect(template.source).toBe(expectedSource)
  })

  test('uses cpc as default medium', () => {
    const template = generateDefaultUTMTemplate('google', 'Test Campaign')

    expect(template.medium).toBe('cpc')
  })

  test('sanitizes campaign name', () => {
    const template = generateDefaultUTMTemplate('google', 'Spring Sale 2024!')

    expect(template.campaign).toBe('spring-sale-2024')
  })

  test('removes leading and trailing dashes', () => {
    const template = generateDefaultUTMTemplate('google', '---Test Campaign---')

    expect(template.campaign).toBe('test-campaign')
  })

  test('collapses multiple special characters', () => {
    const template = generateDefaultUTMTemplate('google', 'Test   @@  Campaign!!!')

    expect(template.campaign).toBe('test-campaign')
  })

  test('includes ad_id macro for content', () => {
    const template = generateDefaultUTMTemplate('google', 'Test')

    expect(template.content).toBe('{{ad_id}}')
  })

  test('includes keyword macro for Google only', () => {
    const googleTemplate = generateDefaultUTMTemplate('google', 'Test')
    const redditTemplate = generateDefaultUTMTemplate('reddit', 'Test')

    expect(googleTemplate.term).toBe('{{keyword}}')
    expect(redditTemplate.term).toBeUndefined()
  })
})
