/**
 * `creative` category — catalog.json tools: generate_image, generate_video.
 * Neither is tied to a platform's OAuth credentials (SPEC.md's "Platform
 * resolution" rule 3 — no `platform` key at all).
 */

import type { Synter } from '../client';
import { buildArgsFromMapping, type ArgMappingEntry } from '../internal/arg-mapping';

const GENERATE_IMAGE_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'prompt', flag: '--prompt', type: 'string', required: true },
  { field: 'size', flag: '--size', type: 'string' },
  { field: 'provider', flag: '--provider', type: 'string' },
  { field: 'name', flag: '--name', type: 'string' },
];

export interface GenerateImageInput {
  /** Be specific about style, layout, colors. */
  prompt: string;
  /** default: 1200x628 */
  size?: '1200x628' | '1200x1200' | '1080x1080' | '1920x1080';
  /** default: imagen */
  provider?: 'imagen' | 'flux' | 'sdxl';
  /** Asset name for organization. */
  name?: string;
}

const GENERATE_VIDEO_ARG_MAPPING: ArgMappingEntry[] = [
  { field: 'product_name', flag: '--product', type: 'string', required: true },
  { field: 'key_benefit', flag: '--benefit', type: 'string', required: true },
  { field: 'concept', flag: '--concept', type: 'string' },
  { field: 'target_audience', flag: '--audience', type: 'string' },
  { field: 'duration', flag: '--duration', type: 'number' },
  { field: 'provider', flag: '--provider', type: 'string' },
];

export interface GenerateVideoInput {
  product_name: string;
  /** Main value proposition. */
  key_benefit: string;
  /** default: pas */
  concept?: 'pas' | 'aida' | 'before_after' | 'testimonial' | 'demo' | 'execute';
  target_audience?: string;
  /** default: 8 */
  duration?: 6 | 8 | 15 | 30;
  /** default: veo */
  provider?: 'veo' | 'runway' | 'luma' | 'creatify';
}

export class CreativeResource {
  constructor(private readonly client: Synter) {}

  /** Generate an AI image for ad creatives using Imagen 4, Flux, or Stable Diffusion. */
  async generateImage(input: GenerateImageInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(GENERATE_IMAGE_ARG_MAPPING, input);
    return this.client.runTool('generate_image', args);
  }

  /** Generate an AI video ad using Veo, Runway, or Luma. Great for YouTube and social ads. */
  async generateVideo(input: GenerateVideoInput): Promise<Record<string, unknown>> {
    const args = buildArgsFromMapping(GENERATE_VIDEO_ARG_MAPPING, input);
    return this.client.runTool('generate_video_ad', args);
  }
}
