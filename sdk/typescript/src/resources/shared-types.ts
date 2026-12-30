/**
 * Shared enums for the typed tool methods, matching catalog.json's
 * `platforms` list and the `date_range` enum used by `get_performance`.
 *
 * Kept distinct from the legacy `Platform` type in `../types` (which only
 * covers google/reddit/x for click-ID/UTM macro purposes and is used by
 * `../utils/*`) to avoid narrowing that unrelated, pre-existing surface.
 */
export type AdPlatform = 'google' | 'meta' | 'linkedin' | 'microsoft' | 'reddit' | 'tiktok' | 'x';

export type DateRange = 'TODAY' | 'YESTERDAY' | 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'THIS_MONTH' | 'LAST_MONTH';
