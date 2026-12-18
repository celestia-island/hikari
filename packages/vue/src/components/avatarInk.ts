// ------
// HkAvatarGlyph ink painter - canvas maths for the avatar initial.
//
// WHY A CANVAS: the CSS fallback centres the LINE box, but a glyph sits on
// the baseline - engines whose resolved font has asymmetric ascent/descent
// (Noto Sans CJK on font-stripped Chinese ROMs) render the initial
// ~0.8 CSS px low inside the disc, and CSS has no way to read cap height,
// so no stylesheet can re-centre it. Canvas CAN: measureText exposes the
// actual ink box (actualBoundingBoxAscent/Descent/Left/Right), so the
// initial is centred on ITS OWN measured ink - deterministic on every
// engine and every resolved font (2026-12-18 user direction: canvas
// pre-render for cross-platform-identical avatar initials).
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

/**
 * The alphabetic baseline that puts the glyph's measured ink box exactly
 * on the vertical centre of a cssHeight-tall disc.
 */
export function avatarInkBaseline(cssHeight: number, ascent: number, descent: number): number {
  return cssHeight / 2 + (ascent - descent) / 2;
}

/**
 * Paint spec.text centred on the disc box. Sizes the backing store at
 * spec.ratio device px per CSS px first (assigning canvas.width resets
 * all context state, so sizing happens before any state is set).
 */
export function drawAvatarInk(canvas: HTMLCanvasElement, spec: AvatarInkSpec): void {
  // Zero-size discs (hidden hosts, happy-dom 0x0 rects) must not touch the
  // backing store: sizing it to max(1, ...) would still be a painted lie.
  if (spec.cssWidth < 2 || spec.cssHeight < 2) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const ratio = Math.max(spec.ratio, 1);
  canvas.width = Math.max(1, Math.round(spec.cssWidth * ratio));
  canvas.height = Math.max(1, Math.round(spec.cssHeight * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, spec.cssWidth, spec.cssHeight);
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
  const m = ctx.measureText(spec.text);
  const asc = m.actualBoundingBoxAscent ?? m.fontBoundingBoxAscent ?? 0;
  const desc = m.actualBoundingBoxDescent ?? 0;
  // Ink centre = baseline - (asc - desc) / 2, so baseline = centre + (asc - desc) / 2.
  const baseline = avatarInkBaseline(spec.cssHeight, asc, desc);
  // Horizontal ink centre too: actualBoundingBoxLeft extends LEFT of the
  // alignment point, so the ink centre sits at (right - left) / 2 from it.
  const inkLeft = m.actualBoundingBoxLeft ?? 0;
  const inkRight = m.actualBoundingBoxRight ?? 0;
  const x = spec.cssWidth / 2 - (inkRight - inkLeft) / 2;
  ctx.fillText(spec.text, x, baseline);
}