/**
 * Error types for @synterai/sdk-js
 *
 * Per SPEC.md's "Error model" section: every SDK exposes one error type
 * carrying `message`, `status`, `code`, and `details`, plus a distinct,
 * clearly-named error for client-side validation failures (caught before
 * any network call) so callers can tell "I called it wrong" apart from
 * "the API rejected it" apart from "the network failed".
 */

export interface SynterErrorMeta {
  /** Top-level `retry_after_seconds` or parsed `Retry-After` header (HTTP 429). */
  retryAfterSeconds?: number | null;
  /** Top-level `action_url` remediation link (e.g. HTTP 402 billing or OAuth reconnect). */
  actionUrl?: string | null;
  /** Top-level `status` string from error envelope (e.g. `"blocked"` on HTTP 403). */
  errorStatus?: string | null;
  /** Structured `next_step` guidance from the Synter Next-Step contract. */
  nextStep?: string | null;
  /** Structured `next_step_type` (`upgrade`, `configure`, `approve`, `retry`, `docs`, `report_bug`). */
  nextStepType?: string | null;
  /** Deep-linked documentation anchor URL (`docs_url`). */
  docsUrl?: string | null;
  /** Full parsed JSON error body for inspecting any additional fields. */
  body?: Record<string, unknown> | null;
}

/**
 * Raised for any non-2xx response from the Synter API, and for network
 * failures that exhaust the retry budget (in which case `status` is `0`,
 * per SPEC.md's error model: "0 or absent for network-level failures").
 */
export class SynterError extends Error {
  /** HTTP status code; `0` for network-level failures. */
  readonly status: number;
  /** Machine-readable error code from the response body, when present. */
  readonly code: string | null;
  /** Additional structured error detail from the response body, when present. */
  readonly details: Record<string, unknown> | null;
  /** Top-level `retry_after_seconds` or parsed `Retry-After` header on HTTP 429. */
  readonly retryAfterSeconds: number | null;
  /** Top-level `action_url` remediation link (e.g. HTTP 402 upgrade/payment setup). */
  readonly actionUrl: string | null;
  /** Top-level `status` field from the error JSON body (e.g. `"blocked"` on HTTP 403). */
  readonly errorStatus: string | null;
  /** Structured next-step remediation sentence, when present. */
  readonly nextStep: string | null;
  /** Structured next-step action type, when present. */
  readonly nextStepType: string | null;
  /** Documentation anchor URL, when present. */
  readonly docsUrl: string | null;
  /** Raw parsed JSON error body, when available. */
  readonly body: Record<string, unknown> | null;

  constructor(
    message: string,
    status = 0,
    code: string | null = null,
    details: Record<string, unknown> | null = null,
    meta: SynterErrorMeta = {}
  ) {
    super(message);
    this.name = 'SynterError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfterSeconds = meta.retryAfterSeconds ?? null;
    this.actionUrl = meta.actionUrl ?? null;
    this.errorStatus = meta.errorStatus ?? null;
    this.nextStep = meta.nextStep ?? null;
    this.nextStepType = meta.nextStepType ?? null;
    this.docsUrl = meta.docsUrl ?? null;
    this.body = meta.body ?? null;
    Object.setPrototypeOf(this, SynterError.prototype);
  }
}

/**
 * Raised when a required field is missing (or malformed) for a tool call,
 * caught client-side before any network request is made. Distinct from
 * {@link SynterError} so callers can tell a bad call apart from a rejected
 * or failed one.
 */
export class SynterValidationError extends Error {
  /** The input field that failed validation, when applicable. */
  readonly field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = 'SynterValidationError';
    this.field = field;
    Object.setPrototypeOf(this, SynterValidationError.prototype);
  }
}
