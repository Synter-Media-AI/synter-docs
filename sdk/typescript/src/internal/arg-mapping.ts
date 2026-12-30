/**
 * Shared arg-mapping engine driven by the same rules described in
 * SPEC.md ("Turning named parameters into wire args") and transcribed
 * from catalog.json's `argMappingPrimitives`. Every "generic" tool method
 * (i.e. every tool except the custom-dispatch ones enumerated in
 * SPEC.md's testing bar: list_campaigns, get_performance, get_daily_spend,
 * sync_audience, stage_audience_artifact, list_landing_pages, run_tool)
 * builds its wire `args: string[]` through {@link buildArgsFromMapping}
 * rather than a hand-rolled one-off function.
 */

import { SynterValidationError } from '../errors';

export type ArgFieldType = 'string' | 'number' | 'array';

export interface ArgMappingEntry {
  /** Field name on the idiomatic input object. */
  field: string;
  /** CLI flag emitted onto the wire `args` array. */
  flag: string;
  type: ArgFieldType;
  /** Client-side validated before any network call, per SPEC.md. */
  required?: boolean;
  /** Value substituted when the field is absent (catalog.json's `default`). */
  default?: string;
  transform?: 'uppercase' | 'dateRangeToDays';
  /** Flag only emitted when the resolved platform equals this value. */
  onlyForPlatform?: string;
}

/** catalog.json's `argMappingPrimitives.dateRangeToDays` table, verbatim. */
export const DATE_RANGE_TO_DAYS: Record<string, number> = {
  TODAY: 1,
  YESTERDAY: 1,
  LAST_7_DAYS: 7,
  LAST_30_DAYS: 30,
  THIS_MONTH: 31,
  LAST_MONTH: 31,
};

/**
 * Builds the CLI-flag `args: string[]` wire payload from an idiomatic input
 * object, per SPEC.md's arg-mapping rules. Throws {@link SynterValidationError}
 * for any missing `required` field *before* returning — callers must invoke
 * this ahead of any network call, never after.
 *
 * @param resolvedPlatform The platform this call will be dispatched against,
 *   used only to evaluate `onlyForPlatform` entries (e.g. get_performance's
 *   `campaign_id`, which the Google script alone is confirmed to support).
 */
export function buildArgsFromMapping(
  mapping: readonly ArgMappingEntry[],
  input: object,
  resolvedPlatform?: string
): string[] {
  const args: string[] = [];
  const record = input as Record<string, unknown>;

  for (const entry of mapping) {
    let value = record[entry.field];

    if ((value === undefined || value === null) && entry.default !== undefined) {
      value = entry.default;
    }

    if (value === undefined || value === null) {
      if (entry.required) {
        throw new SynterValidationError(
          `Missing required field \`${entry.field}\` (maps to \`${entry.flag}\`).`,
          entry.field
        );
      }
      continue;
    }

    if (entry.onlyForPlatform && entry.onlyForPlatform !== resolvedPlatform) {
      continue;
    }

    if (entry.transform === 'dateRangeToDays') {
      const days = DATE_RANGE_TO_DAYS[String(value)];
      if (days === undefined) {
        // "unmapped/absent values emit nothing" — SPEC.md
        continue;
      }
      args.push(entry.flag, String(days));
      continue;
    }

    if (entry.transform === 'uppercase') {
      value = String(value).toUpperCase();
    }

    if (entry.type === 'array') {
      if (!Array.isArray(value)) {
        throw new SynterValidationError(`Field \`${entry.field}\` must be an array.`, entry.field);
      }
      for (const item of value) {
        args.push(entry.flag, String(item));
      }
      continue;
    }

    args.push(entry.flag, String(value));
  }

  return args;
}

/**
 * Warns (dev builds only) about input keys that aren't recognized by a
 * tool's argMapping and aren't the reserved `platform` field. Per SPEC.md:
 * "Fields not listed in a tool's argMapping ... should be treated as
 * unknown-and-ignored, never silently dropped without a lint/warning in
 * dev builds."
 */
export function warnUnknownFields(mapping: readonly ArgMappingEntry[], input: object, toolName: string): void {
  if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production') {
    return;
  }
  const known = new Set(mapping.map((m) => m.field));
  known.add('platform');
  for (const key of Object.keys(input)) {
    if (!known.has(key)) {
      // eslint-disable-next-line no-console
      console.warn(
        `[@synterai/sdk-js] ${toolName}: field \`${key}\` is not recognized by this tool's argument mapping and will be ignored.`
      );
    }
  }
}

/**
 * Resolves platform-routed tools (SPEC.md's "Platform resolution" rule 2):
 * `script_name` is looked up from `scriptNameByPlatform` using the
 * requested platform (or `defaultPlatform` when absent), and that same
 * resolved platform is sent as the request's `platform` field.
 */
export function resolvePlatformScriptName(
  scriptNameByPlatform: Record<string, string>,
  defaultPlatform: string,
  requestedPlatform?: string
): { platform: string; scriptName: string } {
  const platform = requestedPlatform ?? defaultPlatform;
  const scriptName = scriptNameByPlatform[platform];
  if (!scriptName) {
    throw new SynterValidationError(
      `Unsupported platform \`${platform}\`. Expected one of: ${Object.keys(scriptNameByPlatform).join(', ')}.`,
      'platform'
    );
  }
  return { platform, scriptName };
}

/**
 * Converts an idiomatic flag-name/value map into the CLI-flag-array wire
 * format used by the generic `execute()` escape hatch, mirroring the
 * `run_tool` MCP tool: flattens to `--key value` pairs (snake_case keys
 * become hyphenated flags, matching every other tool's flag naming),
 * booleans become bare flags when `true` and are omitted when `false`.
 */
export function flattenArgsToFlags(
  args: Record<string, string | number | boolean | undefined | null>
): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(args)) {
    if (value === undefined || value === null) continue;
    const flag = `--${key.replace(/_/g, '-')}`;
    if (typeof value === 'boolean') {
      if (value) out.push(flag);
      continue;
    }
    out.push(flag, String(value));
  }
  return out;
}
