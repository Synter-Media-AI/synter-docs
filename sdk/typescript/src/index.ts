/**
 * @synterai/sdk-js - Developer-first SDK for multi-platform ad management
 *
 * Talks to the real, production `https://synterai.com` API — see
 * ../../sdk-shared/SPEC.md for the full transport contract this SDK
 * implements.
 */

export { Synter, SynterError, SynterValidationError, DEFAULT_BASE_URL, DEFAULT_ARTIFACT_BASE_URL } from './client';
export type { SynterConfig, UploadImageInput } from './client';

// Resource classes (for advanced consumers who want to reference the types directly)
export { CampaignsResource } from './resources/campaigns';
export { AnalyticsResource } from './resources/analytics';
export { KeywordsResource } from './resources/keywords';
export { ConversionsResource } from './resources/conversions';
export { CreativeResource } from './resources/creative';
export { MetaResource } from './resources/meta';
export { LinkedInResource } from './resources/linkedin';
export { RedditResource } from './resources/reddit';
export { AudiencesResource } from './resources/audiences';
export { ShieldResource } from './resources/shield';
export { AngstromResource } from './resources/angstrom';
export { SkillsResource } from './resources/skills';
export { VisibilityResource } from './resources/visibility';

// Per-tool input/result types
export type {
  ListCampaignsInput,
  CreateSearchCampaignInput,
  CreateDisplayCampaignInput,
  CreatePmaxCampaignInput,
  PauseCampaignInput,
  UpdateCampaignBudgetInput,
} from './resources/campaigns';
export type { GetPerformanceInput, GetDailySpendInput } from './resources/analytics';
export type { AddKeywordsInput, AddNegativeKeywordsInput } from './resources/keywords';
export type { CreateConversionInput, DiagnoseTrackingInput } from './resources/conversions';
export type { GenerateImageInput, GenerateVideoInput } from './resources/creative';
export type { CreateMetaCampaignInput } from './resources/meta';
export type { CreateLinkedInCampaignInput } from './resources/linkedin';
export type { CreateRedditCampaignInput } from './resources/reddit';
export type {
  StageAudienceArtifactInput,
  StageAudienceArtifactResult,
  SyncAudienceInput,
  ManageAudienceInput,
} from './resources/audiences';
export type { InspectShieldInput, AgentShieldPolicy } from './resources/shield';
export type { VerifyAngstromClaimInput, AngstromVerificationResult } from './resources/angstrom';
export type { GrowthSkillId, GrowthSkillPlaybook } from './resources/skills';
export type { GetVisibilityInput, VisibilityReportResult, EngineVisibilityScore } from './resources/visibility';
export type { AdPlatform, DateRange } from './resources/shared-types';

// Legacy support types (used by utils/* below)
export type * from './types';

// Export Amp Toolbox
export { AmpToolbox } from './toolbox/amp-tools';
export type {
  AmpToolboxConfig,
  CampaignBriefInput,
  GeneratedCampaign,
  OptimizationRecommendation,
  CreativeVariant,
} from './toolbox/amp-tools';

// Export utilities for advanced users
export * from './utils/utm';
export * from './utils/conversion-tracking';
export * from './utils/analytics-integrations';

// Default export
export { Synter as default } from './client';
