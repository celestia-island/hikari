import { readStorageItem, removeStorageItem, writeStorageItem } from "../theme/safeStorage";

/**
 * The face shell's responsive, drag-adjustable content gutters (2026-12-28
 * user direction; one shared width since 2026-12-30; a mirrored lit state
 * since 2026-12-31).
 *
 * A page's side margins are the shell's own chrome, not the page's: by
 * default they follow the viewport (clamp(16px, 4vw, 128px) - small on a
 * phone, up to 128px on a wall screen), and the operator can drag either
 * edge to set ONE manual width for THIS device. That width drives BOTH
 * sides: dragging either rail widens or narrows the left and right gutters
 * together, so the content stays symmetric instead of shifting to one side.
 * The manual value is clamped into [16px, min(128px, 10vw)] - the ceiling
 * the user set - at drag time AND again on every read, so a value saved on
 * a wide screen shrinks (never below the 16px floor) as the viewport
 * narrows, and it is persisted as a single value through the theme storage's
 * safe wrapper (SSR and locked-down webviews degrade to "no manual value" =
 * the responsive formula). The shell lights the two rails and their glow
 * strips as a mirrored pair whenever either side is hovered, keyboard
 * focus-visible or dragged. The pre-symmetry per-side payload is migrated
 * once and removed, so an old side value can never resurrect after a reset.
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
/** Storage key. Versioned: a shape change re-reads from scratch instead of
 *  mis-parsing an older payload. */
export const CONTENT_GUTTER_STORAGE_KEY = "hikari:face-shell.content-gutters:v2";
/** The pre-symmetry per-side payload, read once for migration and removed
 *  on every write so a reset can never resurrect an old side value. */
export const CONTENT_GUTTER_LEGACY_STORAGE_KEY = "hikari:face-shell.content-gutters:v1";

/** One manual width shared by both physical sides; an absent width rides the
 *  formula. */
export interface ContentGutters {
  width?: number;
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
 *  for a device the operator has not overridden. */
export function formulaGutterPx(viewportWidth: number): number {
  return clampGutter(viewportWidth * 0.04, viewportWidth);
}

/** Whether a stored sample is a finite number inside the generous sanity
 *  band (512 is well above any legal save; the live clamp in the shell does
 *  the real bounding per viewport). */
function inSanityBand(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= CONTENT_GUTTER_MIN_PX &&
    value <= 512
  );
}

/** Parse a stored shared-width payload. Anything that is not a JSON object
 *  carrying a finite width inside the sanity band degrades to "no manual
 *  value" - a corrupted or stale entry must never pin a broken width to a
 *  device (the same degrade-don't-crash posture as the theme storage).
 *  Values are clamped live-by-viewport at read time by the shell, so a
 *  value saved on a 4K screen shrinks on a laptop without a rewrite. */
export function parseManualGutters(raw: string | null): ContentGutters {
  if (!raw) return {};
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) return {};
  const width = (data as Record<string, unknown>).width;
  if (!inSanityBand(width)) return {};
  return { width: Math.round(width) };
}

/** Parse the pre-symmetry per-side payload into the shared width. The
 *  first side carrying an in-band value wins — normally the left when both
 *  were stored (a deterministic migration; the common case is one stored
 *  side), and an absent/invalid pair degrades to the responsive formula. */
export function parseLegacyManualGutters(raw: string | null): ContentGutters {
  if (!raw) return {};
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (data === null || typeof data !== "object" || Array.isArray(data)) return {};
  const record = data as Record<string, unknown>;
  for (const side of ["left", "right"] as const) {
    const value = record[side];
    if (inSanityBand(value)) return { width: Math.round(value) };
  }
  return {};
}

/** The default (unset contentPadding) shell's padding string — one vertical
 *  track and the two gutter variables, or the bleed form below the
 *  breakpoint (a canvas page loses the side gutters, the manual width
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

/** Read the device's shared manual width, migrating the pre-symmetry
 *  per-side payload once. A valid v2 payload wins and clears any stale v1
 *  entry; an invalid/absent pair degrades to the responsive formula. */
export function readManualGutters(): ContentGutters {
  const current = parseManualGutters(readStorageItem(CONTENT_GUTTER_STORAGE_KEY));
  if (current.width !== undefined) {
    removeStorageItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY);
    return current;
  }
  const legacyRaw = readStorageItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY);
  if (legacyRaw === null) return {};
  const legacy = parseLegacyManualGutters(legacyRaw);
  if (legacy.width !== undefined) writeManualGutters(legacy);
  else removeStorageItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY);
  return legacy;
}

/** Persist the shared manual width. An absent width REMOVES both keys, so a
 *  device returned to the formula stops carrying a degenerate or legacy
 *  payload. Every write also clears the legacy key. */
export function writeManualGutters(gutters: ContentGutters): void {
  removeStorageItem(CONTENT_GUTTER_LEGACY_STORAGE_KEY);
  const width = gutters.width;
  if (width === undefined) {
    removeStorageItem(CONTENT_GUTTER_STORAGE_KEY);
    return;
  }
  writeStorageItem(CONTENT_GUTTER_STORAGE_KEY, JSON.stringify({ width }));
}
