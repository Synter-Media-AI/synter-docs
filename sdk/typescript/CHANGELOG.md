# Changelog

## 0.2.2 - 2026-12-30

Multi-platform `campaigns.pause()` and `campaigns.updateBudget()` routing across Google, Meta, LinkedIn, Microsoft, Reddit, TikTok, and X (including `--status PAUSED` on X and `--daily-budget-major` on Meta), `--campaign-id` forwarding on `getPerformance`, structured `SynterError` fields (`retryAfterSeconds`, `actionUrl`, `errorStatus`, `nextStep`, `nextStepType`, `docsUrl`, `body`), `X-Synter-Workspace` header support, write-safe `retryWrites: false` default, and HTTP `202 pending_review` handling.

## 0.2.0 — 2026-10-02

Metadata: public repo link (Synter-Media-AI/synter-docs), synterai.com homepage, hello@synterai.com author, and the official-packages provenance line in the README.

Default production URLs and documentation links now use synterai.com. The artifact API uses api.synterai.com where applicable.

Explicit `baseUrl` and `artifactBaseUrl` options take precedence over `SYNTER_API_URL` and `SYNTER_ARTIFACT_API_URL` in Node.js. Browser clients can use the options without a `process` global.

The syntermedia.ai machine endpoints remain dual-served for previously published versions and explicit overrides.
