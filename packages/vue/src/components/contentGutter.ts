import { readStorageItem, removeStorageItem, writeStorageItem } from "../theme/safeStorage";

/**
 * The face shell's responsive, drag-adjustable content gutters (2026-12-28
 * user direction).
 *
 * A page's side margins are the shell's own chrome, not the page's: by
 * default they follow the viewport (clamp(16px, 4vw, 128px) - small on a
 * phone, up to 128px on a wall screen), and the operator can drag either
 * edge to set a manual width for THIS device. The manual value is clamped
 * into [16px, min(128px, 10vw)] - the ceiling the user set - at drag time
 * AND again on every read, so a value saved on a wide screen shrinks (never
 * below the 16px floor) as the viewport narrows, and it is persisted per
 * side through the theme storage's safe wrapper (SSR and locked-down
 * webviews degrade to "no manual value" = the responsive formula).
 *
 * Everything here is PURE apart from the two storage ends: the geometry
 * helpers are unit-tested directly, the storage pair is exercised through a
 * fake localStorage (the theme storage re-resolves the global on every
 * call, so a test-installed object is what these functions see).
 */

/** The floor: a phone's minimum content gutter, in px. */
export const CONTENT_GUTTER_MIN_PX = 16;
/** The absolute ceiling, in px - min(128px, 10vw) caps it further on
 *  narrower viewports. */
export const CONTENT_GUTTER_MAX_PX = 128;
/** The viewport share of the ceiling (the 10vw of min(128px, 10vw)). */
export const CONTENT_GUTTER_VIEWPORT_SHARE = 0.1;
/** The default (no manual value) horizontal gutter, as CSS. */
export const CONTENT_GUTTER_FORMULA_CSS = "clamp(16px, 4vw, 128px)";
/** The drag ceiling, as CSS (host styles may reuse it; the JS drag clamps
 *  with maxGutterPx so the two can never disagree). */
export const CONTENT_GUTTER_MAX_CSS = "min(128px, 10vw)";
/** Storage key. Versioned: a shape change re-reads from scratch instead of
 *  mis-parsing an older payload. */
export const CONTENT_GUTTER_STORAGE_KEY = "hikari:face-shell.content-gutters:v1";

/** One manual gutter per physical side; an absent side rides the formula. */
export interface ContentGutters {
  left?: number;
  right?: number;
}

/** The widest a manual gutter may be on THIS viewport - always at least the
 *  floor, so a 200px window still clamps to a sane 16px rather than a
 *  negative band. */
export function maxGutterPx(viewportWidth: number): number {
  const share = viewportWidth * CONTENT_GUTTER_VIEWPORT_SHARE;
  return Math.max(CONTENT_GUTTER_MIN_PX, Math.min(CONTENT_GUTTER_MAX_PX, share));
}

/** Clamp a drag/sample value into the live [16px, min(128px, 10vw)] window
 *  and round to whole px (the CSS value and the a11y readout are integers).
 *  A non-finite sample clamps to the ceiling band's width - it can only
 *  come from a corrupted read, and the ceiling is the safe neutral. */
export function clampGutter(value: number, viewportWidth: number): number {
  if (!Number.isFinite(value)) return Math.round(maxGutterPx(viewportWidth));
  return Math.round(Math.min(maxGutterPx(viewportWidth), Math.max(CONTENT_GUTTER_MIN_PX, value)));
}

/** The formula's numeric answer on this viewport - the a11y value/step base
 *  for a side the operator has not overridden. */
export function formulaGutterPx(viewportWidth: number): number {
  return clampGutter(viewportWidth * 0.04, viewportWidth);
}

/** Parse a stored payload. Anything that is not a JSON object carrying
 *  finite numbers degrades side-by-side to "no manual value" - a corrupted
 *  or stale entry must never pin a broken width to a device (the same
 *  degrade-don't-crash posture as the theme storage). Values are validated
 *  loosely here (finite, inside a generous sanity band) and clamped
 *  live-by-viewport at read time by the shell, so a value saved on a 4K
 *  screen shrinks on a laptop without a rewrite. */
export function parseManualGutters(raw: string | null): ContentGutters {
  if (!raw) return {};
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) return {};
  const out: ContentGutters = {};
  for (const side of ["left", "right"] as const) {
    const value = (data as Record<string, unknown>)[side];
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    // 512 is a sanity ceiling well above any legal save; the live clamp
    // below does the real bounding per viewport.
    if (value < CONTENT_GUTTER_MIN_PX || value > 512) continue;
    out[side] = Math.round(value);
  }
  return out;
}

/** The default (unset contentPadding) shell's padding string — one vertical
 *  track and the two gutter variables, or the bleed form below the
 *  breakpoint (a canvas page loses the side gutters, manual values
 *  included). PURE on purpose: the value is authored CSS with var()/clamp()
 *  fallbacks that happy-dom's style parser drops whole, so the component
 *  suite pins this string HERE (the HkAdminShell.padding.test.ts precedent)
 *  and only asserts the DOM loosely. */
export function defaultContentPadding(bleed: boolean, isDesktop: boolean): string {
  if (!isDesktop && bleed) return "1.5rem 0px 1.5rem";
  const right = "var(--s-content-gutter-r, " + CONTENT_GUTTER_FORMULA_CSS + ")";
  const left = "var(--s-content-gutter-l, " + CONTENT_GUTTER_FORMULA_CSS + ")";
  return "1.5rem " + right + " 1.5rem " + left;
}

/** Read the device's manual gutters (absent payload = none). */
export function readManualGutters(): ContentGutters {
  return parseManualGutters(readStorageItem(CONTENT_GUTTER_STORAGE_KEY));
}

/** Persist the manual gutters. An empty pair REMOVES the key, so a device
 *  returned to the formula stops carrying a degenerate payload. */
export function writeManualGutters(gutters: ContentGutters): void {
  const left = gutters.left;
  const right = gutters.right;
  if (left === undefined && right === undefined) {
    removeStorageItem(CONTENT_GUTTER_STORAGE_KEY);
    return;
  }
  writeStorageItem(
    CONTENT_GUTTER_STORAGE_KEY,
    JSON.stringify({
      ...(left === undefined ? {} : { left }),
      ...(right === undefined ? {} : { right }),
    }),
  );
}
