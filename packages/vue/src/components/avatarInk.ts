// ------
// HkAvatarGlyph ink painter - canvas maths for the avatar initial.
//
// WHY A CANVAS: the CSS fallback centres the LINE box, but a glyph sits on
// the baseline - engines whose resolved font has asymmetric ascent/descent
// (Noto Sans CJK on font-stripped Chinese ROMs) render the initial
// ~0.8 CSS px low inside the disc, and CSS has no way to read cap height,
// so no stylesheet can re-centre it. Canvas CAN: measureText exposes the
// glyph's ink box (actualBoundingBoxAscent/Descent/Left/Right), so the
// initial is centred on ITS OWN measured ink on every engine and every
// resolved font (2026-12-18 user direction: canvas
// pre-render for cross-platform-identical avatar initials).
//
// ACCURACY (rv2004-adv S1-1): actualBoundingBox* values are QUANTIZED to
// whole device px of the measuring font size - at --text-xs (12px) that
// is a 1/12 em step, up to ~0.5 CSS px of error. The measurer therefore
// measures at MEASURE_SCALE x the target size and divides the integers
// back down, shrinking the quantization step by the same factor.
//
// The ctx.font assignment inside measureInkBox silently KEEPS ITS
// PREVIOUS VALUE when the shorthand fails to parse - the composition
// built below (optional style/weight, px size, family) parses on every
// engine, so the failure mode is unreachable here; there is no runtime
// assert because none is needed for a constant composition
// (rv2004-adv S3-1, comment-only resolution).
//
// The backing store is supersampled: ratio = max(devicePixelRatio, 2) -
// native device resolution on hi-dpi phones, a 2x floor on dpr-1 desktops
// so hinting/AA stay smooth after the CSS downscale.

export interface AvatarInkSpec {
  /** The initial to paint. */
  text: string;
  /** Disc box in CSS px. */
  cssWidth: number;
  cssHeight: number;
  /** Backing-store device px per CSS px (supersampled, >= 2). */
  ratio: number;
  fontStyle?: string;
  fontWeight?: string;
  fontSize?: string;
  fontFamily?: string;
  color?: string;
  letterSpacing?: string;
}

/** Measuring scale for quantization cancellation (4x -> ~0.02px steps). */
const MEASURE_SCALE = 4;

/**
 * The alphabetic baseline that puts the glyph's measured ink box exactly
 * on the vertical centre of a cssHeight-tall disc.
 */
export function avatarInkBaseline(cssHeight: number, ascent: number, descent: number): number {
  return cssHeight / 2 + (ascent - descent) / 2;
}

function parsePx(value: string | undefined): number {
  const n = Number.parseFloat(value ?? "");
  return Number.isFinite(n) ? n : 12;
}

/**
 * Measure the ink box at MEASURE_SCALE x the target font size and divide
 * back down, cancelling the whole-pixel quantization of actualBoundingBox*.
 * Returns values in TARGET-size CSS px (not yet ratio-scaled).
 *
 * actualBoundingBoxLeft/Right are ANCHOR-RELATIVE — they change meaning with
 * ctx.textAlign. The paint draws with textAlign "center", so the measurement
 * MUST run under the same alignment: measured under the canvas default
 * "start", (right − left) is the whole ink width (asymmetric), and feeding
 * it to the centre-anchored correction shoves every glyph roughly half an
 * ink-width LEFT of the disc centre — the 2026-12-19 device regression
 * (initial ~4.7 css px left on a 28 px disc, measured on the deployed
 * demo face). Alignment first, then measure, then divide.
 */
function measureInkBox(
  ctx: CanvasRenderingContext2D,
  spec: AvatarInkSpec,
): { asc: number; desc: number; left: number; right: number } {
  const fontPx = parsePx(spec.fontSize);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = [spec.fontStyle, spec.fontWeight, `${fontPx * MEASURE_SCALE}px`, spec.fontFamily]
    .filter((part) => Boolean(part))
    .join(" ");
  const m = ctx.measureText(spec.text);
  const fallbackAsc = fontPx * 0.73;
  const rawAsc = m.actualBoundingBoxAscent ?? fallbackAsc * MEASURE_SCALE;
  const rawDesc = m.actualBoundingBoxDescent ?? 0;
  const rawLeft = m.actualBoundingBoxLeft ?? 0;
  const rawRight = m.actualBoundingBoxRight ?? 0;
  return { asc: rawAsc / MEASURE_SCALE, desc: rawDesc / MEASURE_SCALE, left: rawLeft / MEASURE_SCALE, right: rawRight / MEASURE_SCALE };
}

/**
 * Paint spec.text centred on the disc box. Sizes the backing store at
 * spec.ratio device px per CSS px first (assigning canvas.width resets
 * all context state, so sizing happens before any state is set).
 * Zero-size discs (hidden hosts, happy-dom 0x0 rects) bail untouched.
 * (rv2004-adv S3-2: this library-level guard defends the LIBRARY contract
 *  for direct callers; the COMPONENT separately guards its disc rect -
 *  two objects, two guards, on purpose.)
 */
export function drawAvatarInk(canvas: HTMLCanvasElement, spec: AvatarInkSpec): void {
  if (spec.cssWidth < 2 || spec.cssHeight < 2) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ratio = Math.max(spec.ratio, 1);
  canvas.width = Math.max(1, Math.round(spec.cssWidth * ratio));
  canvas.height = Math.max(1, Math.round(spec.cssHeight * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, spec.cssWidth, spec.cssHeight);
  const ink = measureInkBox(ctx, spec);
  // measureInkBox left a MEASURE_SCALE x font on the context; RESTORE the
  // paint font or fillText paints at 4x size inside the css-sized disc
  // (an overflow bug the math test caught - rv2004-mut round).
  ctx.font = [spec.fontStyle, spec.fontWeight, spec.fontSize, spec.fontFamily]
    .filter((part) => Boolean(part))
    .join(" ");
  if (spec.letterSpacing && "letterSpacing" in ctx) {
    try {
      (ctx as { letterSpacing?: string }).letterSpacing = spec.letterSpacing;
    } catch {
      // Engines without the letterSpacing property keep their default.
    }
  }
  ctx.fillStyle = spec.color ?? "#000";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  // Ink centre = baseline - (asc - desc) / 2, so baseline = centre + (asc - desc) / 2.
  const baseline = avatarInkBaseline(spec.cssHeight, ink.asc, ink.desc);
  // Horizontal ink centre too: actualBoundingBoxLeft extends LEFT of the
  // alignment point, so the ink centre sits at (right - left) / 2 from it.
  const x = spec.cssWidth / 2 - (ink.right - ink.left) / 2;
  ctx.fillText(spec.text, x, baseline);
}

