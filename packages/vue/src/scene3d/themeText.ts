/**
 * themeText — the ONE font resolver every canvas / WebGL text surface uses.
 *
 * hikari has a single font truth: `initFontContext()` publishes the three
 * canonical stacks as inline CSS vars on `document.documentElement`
 * (`--font-sans` / `--font-mono` / `--font-reading`), and hosts may
 * override any slot. Canvas text (a THREE canvas texture, a 2D HUD strip,
 * a reveal mask, a minimap label) must therefore ASK the page, not restate
 * a literal stack: a hard-coded copy silently drifts the moment a host
 * re-skins the fonts, and the drift lands in exactly the surfaces nobody
 * eyeballs (offscreen raster tiles).
 *
 * Resolution order for a slot, most specific first:
 *
 *  1. the value the HOST element actually inherits (`getComputedStyle(host)`
 *     — a scoped `--font-*` on a panel wins over the document one);
 *  2. the reactive singleton from `useFontContext()`, so a canvas drawn
 *     before `initFontContext()` (or in a DOM without computed styles)
 *     still gets the live stack the setters write;
 *  3. the canonical `HIKARI_FONT_*` constant — the SSR / test-DOM floor.
 *
 * There is deliberately NO fourth source: this module never introduces a
 * font literal of its own, so `fontStacks.contract.test.ts` keeps owning
 * the only places a face may be named.
 */

import {
  HIKARI_FONT_MONO,
  HIKARI_FONT_READING,
  HIKARI_FONT_SANS,
  useFontContext,
} from "../theme/fontContext";

/** The three slots the font context publishes (sans = UI, mono = code /
 *  secrets, reading = long-form prose). */
export type Scene3DFontSlot = "sans" | "mono" | "reading";

/** The CSS custom property each slot publishes. */
export const SCENE3D_FONT_VAR: Readonly<Record<Scene3DFontSlot, string>> = {
  sans: "--font-sans",
  mono: "--font-mono",
  reading: "--font-reading",
};

/** The canonical stack per slot — the LAST fallback, never the first. */
export const SCENE3D_FONT_STACK: Readonly<Record<Scene3DFontSlot, string>> = {
  sans: HIKARI_FONT_SANS,
  mono: HIKARI_FONT_MONO,
  reading: HIKARI_FONT_READING,
};

/** A font-family list never needs these; a value carrying them is a
 *  CSS-injection shape (or a mangled custom property) and is rejected so
 *  the resolver falls through instead of poisoning the canvas state. */
const FORBIDDEN_CHARS = /[;{}]/;

/** `var(--x)` unresolved in a computed style (an unset custom property
 *  inherits as its literal declaration in some engines) — never a family. */
const UNRESOLVED_VAR = /var\(/i;

/** The largest canvas font size engines accept without silently clamping;
 *  10000px is already absurd for a texture and keeps the string bounded. */
const MAX_FONT_SIZE_PX = 10000;

/** CSS font-weight syntax: the four keywords `normal | bold | bolder |
 *  lighter` or a number 1–1000 (CSS Fonts 4; `100 … 900` remains the
 *  practical ladder). Anything else is rejected. */
const FONT_WEIGHT_RE = /^(?:normal|bold|bolder|lighter|[1-9][0-9]{0,2}|1000)$/;

function sanitizeFamily(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || FORBIDDEN_CHARS.test(trimmed) || UNRESOLVED_VAR.test(trimmed)) return null;
  return trimmed;
}

/** The host's own resolved value for `varName`, or null.
 *
 *  Deliberately reads the ELEMENT (not `documentElement`): a themed
 *  subtree that scopes `--font-mono` (a terminal panel, a secret field)
 *  paints its canvas in the scoped stack. A host without a measurable
 *  computed style (SSR, a detached node, an engine without the CSSOM)
 *  yields null and the caller falls through. */
function readHostVar(host: HTMLElement | null | undefined, varName: string): string | null {
  if (!host) return null;
  if (typeof getComputedStyle !== "function") return null;
  try {
    const declared = getComputedStyle(host).getPropertyValue(varName);
    return sanitizeFamily(declared);
  } catch {
    return null;
  }
}

/** The reactive singleton's live value for a slot. Reading the ref does not
 *  subscribe a component (this runs inside draw calls, not `setup`), and
 *  the module-level refs are the same the setters write, so a canvas drawn
 *  after `useFontContext().setMono(…)` sees the new stack immediately. */
function readContextStack(slot: Scene3DFontSlot): string | null {
  try {
    const ctx = useFontContext();
    const ref =
      slot === "sans" ? ctx.sans : slot === "mono" ? ctx.mono : ctx.reading;
    return sanitizeFamily(ref?.value);
  } catch {
    return null;
  }
}

/**
 * Resolve the font FAMILY LIST a scene-3D (or canvas) text surface must
 * paint in, for one slot.
 *
 * `host` is the element whose context the text belongs to (the canvas'
 * container, the panel the 3D node lives in). Pass `document.documentElement`
 * when the surface is document-wide.
 */
export function resolveScene3DFontFamily(
  host: HTMLElement | null | undefined,
  slot: Scene3DFontSlot,
): string {
  const varName = SCENE3D_FONT_VAR[slot];
  const canonical = SCENE3D_FONT_STACK[slot];
  // A hostile/unknown slot must not dereference undefined and paint
  // "undefined" into a font string: fall back to the canonical sans.
  if (!varName) return HIKARI_FONT_SANS;
  return readHostVar(host, varName) ?? readContextStack(slot) ?? canonical;
}

/** Options shared by every formatter in this module. */
export interface Scene3DFontSpec {
  /** CSS font-weight — a keyword or a number 1–1000. Omitted /
   *  `"normal"` emits NO weight token (canvas' own default stays). */
  weight?: string | number;
  /** Glyph height in CSS pixels — MUST be a finite positive number. */
  sizePx: number;
}

/** Options for {@link scene3DCanvasFont}. */
export interface Scene3DCanvasFontOptions extends Scene3DFontSpec {
  /** Which font context slot the text belongs to (default `"sans"`). */
  slot?: Scene3DFontSlot;
}

/** Normalise the weight to a legal canvas token, or null for "leave it
 *  to canvas' default". Throws on a value that could not be a weight —
 *  a silent fallback there would hide a caller bug behind "the text
 *  looks a bit different". */
function normalizeWeight(weight: string | number | undefined): string | null {
  if (weight === undefined) return null;
  if (typeof weight === "number") {
    if (!Number.isFinite(weight)) {
      throw new TypeError(`scene3DCanvasFont: weight must be finite (got ${weight})`);
    }
    if (weight < 1 || weight > 1000) {
      throw new RangeError(`scene3DCanvasFont: weight must be within 1…1000 (got ${weight})`);
    }
    // Canvas takes integral weights; a fractional one is a caller bug.
    if (!Number.isInteger(weight)) {
      throw new RangeError(`scene3DCanvasFont: weight must be an integer (got ${weight})`);
    }
    return String(weight);
  }
  const token = weight.trim().toLowerCase();
  if (!token) return null;
  if (!FONT_WEIGHT_RE.test(token)) {
    throw new RangeError(
      `scene3DCanvasFont: weight must be a CSS keyword or 1…1000 (got ${JSON.stringify(weight)})`,
    );
  }
  // `normal` is canvas' own initial value; emitting it adds noise.
  return token === "normal" ? null : token;
}

/** Validate the size the two formatters build a string from. Exported so a
 *  caller that formats from a cached family can fail at the same boundary. */
function checkedSize(sizePx: number): string {
  if (typeof sizePx !== "number" || !Number.isFinite(sizePx) || sizePx <= 0) {
    throw new RangeError(
      `scene3DCanvasFont: sizePx must be a finite positive number (got ${String(sizePx)})`,
    );
  }
  if (sizePx > MAX_FONT_SIZE_PX) {
    throw new RangeError(
      `scene3DCanvasFont: sizePx must be ≤ ${MAX_FONT_SIZE_PX} (got ${sizePx})`,
    );
  }
  return `${sizePx}px`;
}

/**
 * The low-level formatter: `<weight> <sizePx>px <family>` from a family
 * list the caller has ALREADY resolved (and may have cached — the fleet
 * HUD resolves once per texture instead of once per size step, so the
 * canonical shape must be buildable without a second computed-style
 * read).
 *
 * Throws on an empty / injection-shaped family or an illegal size, so a
 * cached string can never silently turn into `"600 NaNpx undefined"`.
 */
export function scene3DFontString(family: string, spec: Scene3DFontSpec): string {
  const clean = sanitizeFamily(family);
  if (!clean) {
    throw new TypeError(
      `scene3DFontString: family must be a non-empty font list (got ${JSON.stringify(family)})`,
    );
  }
  const weightToken = normalizeWeight(spec.weight);
  const size = checkedSize(spec.sizePx);
  return weightToken ? `${weightToken} ${size} ${clean}` : `${size} ${clean}`;
}

/**
 * Build the `ctx.font` string for a scene-3D / canvas text surface:
 *
 * ```
 * <weight> <sizePx>px <family list>
 * ```
 *
 * The family ALWAYS comes from {@link resolveScene3DFontFamily}, so canvas
 * text and the DOM around it can never disagree about the typeface.
 *
 * Throws (rather than silently painting at a wrong size) when `sizePx` is
 * not a finite positive number, or when `weight` is not a legal CSS
 * weight.
 */
export function scene3DCanvasFont(
  host: HTMLElement | null | undefined,
  options: Scene3DCanvasFontOptions,
): string {
  const { slot = "sans", weight, sizePx } = options;
  return scene3DFontString(resolveScene3DFontFamily(host, slot), { weight, sizePx });
}
