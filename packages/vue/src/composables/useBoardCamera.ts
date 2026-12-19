/**
 * useBoardCamera — reactive world camera + gesture primitives for HkBoard.
 *
 * Owns the camera state (`{x, y, k}`) and the motion rules:
 *  - every zoom lands on the 5% geometric ladder (quantizeBoardK / quantizeBoardStep);
 *  - zoom changes ANIMATE (~170ms ease-out, geometric k tween) instead of
 *    snapping — an active pinch stays raw/continuous while the fingers
 *    move and only animates to the nearest rung on release;
 *  - wheel steps one rung per notch, anchored at the pointer;
 *  - pan is clamped against the content bbox (half-viewport slack), and a
 *    board may let content smaller than the viewport float instead of
 *    re-centering (`smallContentPan: "keep"`);
 *  - reduced-motion (or `animated: false`) skips the tween and snaps.
 *
 * The component wires DOM events; this composable stays input-agnostic.
 */
import { computed, ref, toValue, type MaybeRefOrGetter, type Ref } from "vue";

import {
  BOARD_K_MAX,
  BOARD_K_MIN,
  BOARD_ZOOM_FACTOR,
  BOARD_FIT_PAD,
  type BoardCamera,
  type BoardFitOptions,
  type BoardPoint,
  type BoardRect,
  type BoardSmallContentPan,
  type BoardViewport,
  boardClampPan,
  boardFit,
  boardFitPercent,
  boardTweenCam,
  boardZoomAt,
  quantizeBoardK,
  quantizeBoardPercentK,
  type BoardZoomLadder,
  type BoardWritingDirection,
} from "../utils/boardCamera";

/** Animated transition duration, ms (wheel notch / minimap bar / pinch release). */
const BOARD_ANIM_MS = 170;

/** System reduced-motion preference — animations snap instead of tweening. */
function prefersReducedMotion(): boolean {
  return typeof window !== "undefined"
    && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

export interface UseBoardCameraOptions {
  /** The viewport element (screen space) — used for anchor math. */
  viewportSize: MaybeRefOrGetter<BoardViewport>;
  /** World bbox of the board content (nodes + padding). */
  content: MaybeRefOrGetter<BoardRect>;
  minK?: number;
  maxK?: number;
  /** Master animation switch; reduced-motion forces snapping regardless. */
  animated?: boolean;
  /** Optional ceiling for fit()'s scale: boards whose content is smaller
   *  than the viewport may want to fill it instead of parking at the
   *  library's default cap (BOARD_FIT_CAP). Unset keeps the default; the
   *  camera clamp still honours maxK. */
  fitCap?: number;
  /** Logical-pixel reserve at the viewport's end edge (a minimap dock). The
   * fit/reset camera centers content in the remaining safe area. */
  fitEndReserve?: number;
  /** Live writing direction used to place that logical end reserve. */
  fitWritingDirection?: MaybeRefOrGetter<BoardWritingDirection>;
  /** Existing boards keep the geometric 1.05ⁿ ladder. Document diagrams opt
   * into exact linear percent rungs (50%, 55%, 60%…). */
  zoomLadder?: BoardZoomLadder;
  /** Linear rung size; ignored by the geometric ladder. */
  zoomStepPercent?: number;
  /** What a drag does with content smaller than the viewport: `"center"`
   *  (default) pins a fitted board, `"keep"` lets it be dragged while half
   *  of it stays in view (see BoardSmallContentPan). */
  smallContentPan?: BoardSmallContentPan;
}

export interface UseBoardCameraReturn {
  camera: Ref<BoardCamera>;
  isAnimating: Ref<boolean>;
  /** Screen↔world conversion at the CURRENT camera. */
  screenToWorld: (p: BoardPoint) => BoardPoint;
  worldToScreen: (p: BoardPoint) => BoardPoint;
  /** Animated, ladder-quantized zoom keeping `anchor` (screen px) fixed. */
  zoomByFactor: (factor: number, anchor?: BoardPoint) => void;
  zoomToK: (targetK: number, anchor?: BoardPoint) => void;
  zoomToPercent: (percent: number, anchor?: BoardPoint) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  /** Raw (unquantized, unanimated) pinch zoom — call per pointermove. */
  pinchZoom: (base: BoardCamera, ratio: number, anchor: BoardPoint) => void;
  /** Snap the post-pinch camera onto the nearest rung (animated), keeping
   *  the world point under `anchor` (the pinch midpoint) fixed. */
  settlePinch: (anchor?: BoardPoint) => void;
  panBy: (dx: number, dy: number) => void;
  setCamera: (cam: BoardCamera, opts?: BoardSetCameraOptions) => void;
  fit: () => void;
  reset: () => void;
  /** Fly to a world rect: centred in the (end-reserved) viewport at the
  *  scale that fits it plus `padding` — the camera half of `flyToNode`. A
  *  rect larger than the viewport frames whole below `minK` on the
  *  geometric ladder; the percent ladder keeps its readable floor and
  *  crops. An unplaced viewport (no room to frame into) is a no-op. */
  flyToRect: (rect: BoardRect, opts?: BoardFlyOptions) => void;
  /** Cancel any in-flight tween and its pending rAF (call on unmount). */
  stop: () => void;
}

/** `setCamera`'s options: `animate` tweens (default: snap); `durationMs`
 *  is the tween's length and defaults to the board's own settle. */
export interface BoardSetCameraOptions {
  animate?: boolean;
  durationMs?: number;
}

/** `flyToRect`'s options. `padding` is screen px around the rect (the
 *  fit's own padding by default); the flight itself is animated unless
 *  reduced motion (or `animated: false`) snaps it. */
export interface BoardFlyOptions {
  durationMs?: number;
  padding?: number;
}

export function useBoardCamera(options: UseBoardCameraOptions): UseBoardCameraReturn {
  const {
    viewportSize,
    content,
    minK = BOARD_K_MIN,
    maxK = BOARD_K_MAX,
    animated = true,
    /** Ceiling for fit()'s scale: boards whose content is smaller than the
     *  viewport may want to fill it instead of parking at the library's
     *  default cap (BOARD_FIT_CAP). Unset keeps the default. */
    fitCap = undefined,
    fitEndReserve = 0,
    fitWritingDirection = "ltr",
    zoomLadder = "geometric",
    zoomStepPercent = 5,
    smallContentPan = "center",
  } = options;

  const camera = ref<BoardCamera>({ x: 0, y: 0, k: 1 });
  const isAnimating = ref(false);

  // fit() may park the camera BELOW the interaction minimum (show the
  // whole board wins over the zoom ladder, as in HkImageViewer) — the
  // clamp floor follows it down so the fitted framing survives; any
  // quantized gesture lands back on the ladder at ≥ minK.
  let kFloor = minK;

  let raf = 0;
  let tweenFrom: BoardCamera = { x: 0, y: 0, k: 1 };
  let tweenTo: BoardCamera = { x: 0, y: 0, k: 1 };
  let tweenStart = 0;

  const stopTween = (): void => {
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
    isAnimating.value = false;
  };

  const viewport = (): BoardViewport => toValue(viewportSize);
  const contentRect = (): BoardRect => toValue(content);
  const quantize = (k: number): number => zoomLadder === "percent"
    ? quantizeBoardPercentK(k, { stepPercent: zoomStepPercent, minK, maxK })
    : quantizeBoardK(k);

  const clampCam = (cam: BoardCamera): BoardCamera => {
    const k = Math.min(maxK, Math.max(kFloor, cam.k));
    return boardClampPan({ ...cam, k }, contentRect(), viewport(), 0.5, smallContentPan);
  };

  function animateTo(target: BoardCamera, durationMs = BOARD_ANIM_MS): void {
    // A non-positive or non-finite duration has no tween to run: zero
    // would divide by zero below, and Infinity never advances t past 0,
    // so the frames would spin at the start forever — it snaps, like
    // HkNodeCanvas's `tweenCamera`.
    const doSnap = !animated || prefersReducedMotion() || !(Number.isFinite(durationMs) && durationMs > 0);
    if (doSnap) {
      stopTween();
      camera.value = clampCam(target);
      return;
    }
    tweenFrom = { ...camera.value };
    tweenTo = target;
    tweenStart = performance.now();
    isAnimating.value = true;
    if (raf) window.cancelAnimationFrame(raf);
    const step = (now: number): void => {
      const t = Math.min(1, (now - tweenStart) / durationMs);
      camera.value = clampCam(boardTweenCam(tweenFrom, tweenTo, t));
      if (t < 1) {
        raf = window.requestAnimationFrame(step);
      } else {
        raf = 0;
        isAnimating.value = false;
      }
    };
    raf = window.requestAnimationFrame(step);
  }

  const anchorPoint = (anchor?: BoardPoint): BoardPoint => {
    const vp = viewport();
    return anchor ?? { x: vp.w / 2, y: vp.h / 2 };
  };

  function zoomByFactor(factor: number, anchor?: BoardPoint): void {
    // Quantize FIRST, then solve the anchored pan for the QUANTIZED k —
    // anchoring on the raw k and swapping in the quantized one afterwards
    // lets the anchored world point jump by the raw/quantized ratio.
    const k = quantize(camera.value.k * factor);
    animateTo(boardZoomAt(camera.value, k, anchorPoint(anchor)));
  }

  function zoomToK(targetK: number, anchor?: BoardPoint): void {
    const k = quantize(targetK);
    animateTo(boardZoomAt(camera.value, k, anchorPoint(anchor)));
  }

  function zoomToPercent(percent: number, anchor?: BoardPoint): void {
    zoomToK(Math.min(maxK, Math.max(minK, percent / 100)), anchor);
  }

  function zoomIn(): void {
    zoomByFactor(BOARD_ZOOM_FACTOR);
  }

  function zoomOut(): void {
    zoomByFactor(1 / BOARD_ZOOM_FACTOR);
  }

  function pinchZoom(base: BoardCamera, ratio: number, anchor: BoardPoint): void {
    // Raw and continuous while the fingers move; quantized on release.
    stopTween();
    camera.value = clampCam(boardZoomAt(base, base.k * ratio, anchor));
  }

  function settlePinch(anchor?: BoardPoint): void {
    // Same quantize-then-anchor discipline as the wheel path: the pinch
    // midpoint stays pinned to its world point while k snaps onto the rung.
    const k = quantize(camera.value.k);
    animateTo(boardZoomAt(camera.value, k, anchorPoint(anchor)));
  }

  function panBy(dx: number, dy: number): void {
    stopTween();
    camera.value = clampCam({ ...camera.value, x: camera.value.x + dx, y: camera.value.y + dy });
  }

  function setCamera(cam: BoardCamera, opts: BoardSetCameraOptions = {}): void {
    if (opts.animate) animateTo(cam, opts.durationMs);
    else {
      stopTween();
      camera.value = clampCam(cam);
    }
  }

  /** The camera that frames `rect` — centred, padded — on the board's own
   *  zoom ladder (fit() and flyToRect() share it). */
  const frameOf = (rect: BoardRect, opts: BoardFitOptions): BoardCamera => zoomLadder === "percent"
    ? boardFitPercent(rect, viewport(), { ...opts, stepPercent: zoomStepPercent, minK, maxK })
    : boardFit(rect, viewport(), opts);

  function fit(): void {
    const target = frameOf(contentRect(), {
      endReserve: fitEndReserve,
      writingDirection: toValue(fitWritingDirection),
      ...(fitCap !== undefined ? { cap: fitCap } : {}),
    });
    // Percent mode has a real readability floor: a long diagram pans at 50%
    // rather than silently fitting at 37%. Geometric boards retain their old
    // dynamic floor, which lets an extreme aspect ratio fit below minK.
    kFloor = target.k <= 0 ? 0 : zoomLadder === "percent" ? minK : Math.min(minK, target.k);
    animateTo(target);
  }

  function reset(): void {
    fit();
  }

  function flyToRect(rect: BoardRect, opts: BoardFlyOptions = {}): void {
    // Unlike fit(), a flight may zoom IN as far as the board's ceiling —
    // that is the point of flying to a node — so the cap is maxK, not the
    // fit cap. The end reserve (a minimap dock) still applies: the rect is
    // centred in the area the reader can actually see, as a fit is.
    const target = frameOf(rect, {
      pad: opts.padding ?? BOARD_FIT_PAD,
      cap: maxK,
      endReserve: fitEndReserve,
      writingDirection: toValue(fitWritingDirection),
    });
    // No box to frame into: the fit's k = 0 sentinel (an unplaced board —
    // a hidden tab, a collapsed panel). Committing it would park the camera
    // at k 0, or with the floor still at minK at a pan solved for a 0×0
    // box; nothing moves. The board holds the request instead (HkBoard's
    // `flyToNode` replays it on the first real size).
    if (target.k <= 0) return;
    // Show-the-whole-rect wins over the interaction floor, the same way
    // fit() lets an extreme aspect ratio park below minK: without this the
    // clamp would raise k and leave the rect's centre off the viewport's
    // (k changed, the pan solved for the smaller k did not). On the PERCENT
    // ladder that floor is a readability promise and it holds: a rect too
    // large for the viewport at minK is cropped there, not shrunk (a
    // 4000×4000 node on an 800×600 board lands at 0.2, 800 px drawn into
    // 600).
    if (zoomLadder !== "percent") kFloor = Math.min(kFloor, target.k);
    animateTo(target, opts.durationMs);
  }

  function screenToWorld(p: BoardPoint): BoardPoint {
    const c = camera.value;
    return { x: (p.x - c.x) / c.k, y: (p.y - c.y) / c.k };
  }

  function worldToScreen(p: BoardPoint): BoardPoint {
    const c = camera.value;
    return { x: p.x * c.k + c.x, y: p.y * c.k + c.y };
  }

  return {
    camera,
    isAnimating,
    screenToWorld,
    worldToScreen,
    zoomByFactor,
    zoomToK,
    zoomToPercent,
    zoomIn,
    zoomOut,
    pinchZoom,
    settlePinch,
    panBy,
    setCamera,
    fit,
    reset,
    flyToRect,
    stop: stopTween,
  };
}
