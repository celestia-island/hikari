import { computed, defineComponent, onBeforeUnmount, onMounted, ref, watch, type SlotsType, type VNode } from "vue";

import HSpinner from "./HkSpinner";
import HMinimap from "./HkMinimap";
import { drawnScale } from "../composables/layoutGeometry";
import "./HkImageViewer.scss";

/**
 * Zoomable / pannable image viewer.
 *
 * The image is laid out at its natural pixel size and transformed with
 * `translate(panX, panY) scale(zoom)` (transform-origin 0 0). That keeps it
 * compatible with HMinimap's viewport-rect math, which assumes exactly this
 * transform model. Default state is fit-to-container + centred; wheel and
 * double-click zoom (cursor-anchored), drag pans, and a two-finger touch
 * pinch zooms (midpoint-anchored, clamped to fit..MAX_ZOOM). The minimap
 * reuses the generic HMinimap (rendered with the image as its background).
 *
 * The transform glide (CSS `transition` under `.is-animatable`) stays
 * DISARMED until each load-driven positioning has committed — see
 * `armMotion`.
 *
 * The `overlay` slot draws IN IMAGE SPACE above the picture: its wrapper
 * rides the very transform the <img> rides (one computed string), so a
 * consumer's shapes track the pixels they annotate through pan, zoom and
 * the armed glide. Pointer contract: the wrapper is pointer-transparent;
 * slot content opts in with `pointer-events: auto`, and a pointer landing
 * on opted-in content never pans the viewer nor is captured by it — the
 * two-finger pinch keep working from anywhere.
 * consumer owns that gesture — unless the content hands the region back
 * with `data-hk-viewer-pan` (see `handsPanBack`), in which case it pans
 * and is captured like the picture while the press still bubbles to the
 * consumer; wheel / double-click zoom and the two-finger pinch keep
 * working from anywhere.
 *
 * Opted-in pointers are tracked in the CAPTURE phase on the wrapper, so a
 * consumer may stop propagation on its own content without tearing the
 * pinch bookkeeping; and a capture the consumer takes and releases is its
 * own — the viewer never retires a pointer it did not capture.
 */

/** What the `overlay` scoped slot receives. */
export interface HkImageViewerOverlaySlotProps {
  /** The image's natural width in pixels — the overlay's x range. */
  width: number;
  /** The image's natural height in pixels — the overlay's y range. */
  height: number;
  /** The camera scale (1 = natural size). Pan is already applied by the
   *  shared transform, so only the scale matters — a consumer sizes its
   *  chrome (handles, strokes) at 1/zoom to keep it constant on screen. */
  zoom: number;
}

export default defineComponent({
  name: "HkImageViewer",
  props: {
    src: { type: String, required: true },
    alt: { type: String, default: "" },
  },
  slots: Object as SlotsType<{
    /** Content drawn in image space above the picture; rendered only once
     *  the image has loaded (a sizeless overlay has no coordinate frame).
     *  Re-invoked on EVERY camera render (each pan / zoom frame hands it
     *  fresh props) — keep drawing state in child components or outside
     *  the slot, never in the slot closure. */
    overlay?: (props: HkImageViewerOverlaySlotProps) => VNode[];
  }>,
  setup(props, { slots }) {
    const containerRef = ref<HTMLElement | null>(null);
    const imgRef = ref<HTMLImageElement | null>(null);
    /** The overlay wrapper while the slot is rendered — hit-tested to
     *  decide whether a pointerdown belongs to the consumer's content. */
    const overlayRef = ref<HTMLElement | null>(null);

    const zoom = ref(1);
    const panX = ref(0);
    const panY = ref(0);
    const fit = ref(1);
    const imgW = ref(0);
    const imgH = ref(0);
    const loaded = ref(false);
    /** Whether the `.is-animatable` transform glide is armed. False until
     *  each load-driven reposition has committed (see armMotion), so the
     *  initial fit/center placement never animates. */
    const animatable = ref(false);

    const dragging = ref(false);
    const lastPt = ref({ x: 0, y: 0 });

    // Active pointers by pointerId (touch pinch support): one tracked
    // pointer pans exactly as before; two or more enter a pinch — zoom
    // follows the distance ratio between the first two pointers, anchored
    // at their midpoint, and single-finger panning is suppressed until
    // the gesture drops back to one pointer (which keeps panning).
    // Each tracked pointer remembers whether it landed on opted-in overlay
    // content (`overlay`): such a pointer never pans the picture and the
    // viewer never captures it — the consumer owns that gesture — but it
    // still counts toward a pinch.
    type TrackedPointer = { x: number; y: number; overlay: boolean };
    const activePointers = new Map<number, TrackedPointer>();
    const pinching = ref(false);
    let pinchStartDist = 0;
    let pinchStartZoom = 1;

    const MAX_ZOOM = 8;

    const isZoomed = computed(() => loaded.value && zoom.value > fit.value + 0.001);
    const canZoomIn = computed(() => zoom.value < MAX_ZOOM);
    const canZoomOut = computed(() => zoom.value > fit.value + 0.001);

    function dims() {
      const c = containerRef.value;
      return c ? { cw: c.clientWidth, ch: c.clientHeight } : { cw: 0, ch: 0 };
    }

    /** How many of the container's own pixels one DRAWN pixel is worth.
     *  The camera (`panX`/`panY`/`zoom`) lives in the container's local CSS
     *  pixels while the pointer arrives in drawn ones, and a scaled or zoomed
     *  root makes the two differ — feeding a drawn delta straight into the
     *  camera moves the image `k` times as far as the finger went. */
    function pxScale() {
      const el = containerRef.value;
      if (!el) return 1;
      const scale = drawnScale(el);
      const factor = el.offsetWidth > 0 ? scale.x : el.offsetHeight > 0 ? scale.y : 1;
      return factor > 0 ? factor : 1;
    }

    /** A pointer position inside the container, in the container's own
     *  pixels (the space every anchor and the camera are written in). */
    function localPoint(e: { clientX: number; clientY: number }) {
      const el = containerRef.value;
      if (!el) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      const factor = pxScale();
      return { x: (e.clientX - rect.left) / factor, y: (e.clientY - rect.top) / factor };
    }

    function recomputeFit() {
      const { cw, ch } = dims();
      if (!imgW.value || !imgH.value || !cw || !ch) return;
      fit.value = Math.min(1, cw / imgW.value, ch / imgH.value);
    }

    function center() {
      const { cw, ch } = dims();
      const dw = imgW.value * zoom.value;
      const dh = imgH.value * zoom.value;
      panX.value = (cw - dw) / 2;
      panY.value = (ch - dh) / 2;
    }

    function clampPan() {
      const { cw, ch } = dims();
      const dw = imgW.value * zoom.value;
      const dh = imgH.value * zoom.value;
      if (dw <= cw) panX.value = (cw - dw) / 2;
      else panX.value = Math.max(cw - dw, Math.min(0, panX.value));
      if (dh <= ch) panY.value = (ch - dh) / 2;
      else panY.value = Math.max(ch - dh, Math.min(0, panY.value));
    }

    function setZoom(next: number, cx?: number, cy?: number) {
      const { cw, ch } = dims();
      const target = Math.max(fit.value, Math.min(MAX_ZOOM, next));
      if (target === zoom.value) return;
      const anchorX = cx ?? cw / 2;
      const anchorY = cy ?? ch / 2;
      const wx = (anchorX - panX.value) / zoom.value;
      const wy = (anchorY - panY.value) / zoom.value;
      zoom.value = target;
      panX.value = anchorX - wx * target;
      panY.value = anchorY - wy * target;
      clampPan();
    }

    function resetView() {
      recomputeFit();
      zoom.value = fit.value;
      center();
    }

    /** Pending armMotion chain (outer frame, then inner); 0 when idle.
     *  Tracked so a src change or unmount can retract the arming. */
    let armFrame = 0;

    /** Arm the transform glide two committed frames after a load-driven
     *  reposition. The <img> mounts parked at translate(0, 0) scale(1) —
     *  natural size, anchored top-left — and only the load handler knows
     *  the centered fit layout; with the transition armed from the first
     *  paint, that reposition animated and the freshly-visible image flew
     *  in from the top-left corner (the lightbox fly-in report). ONE
     *  frame is not enough: rAF callbacks run before that frame's style
     *  recalc, so a single hop would commit the new transform and the
     *  .is-animatable class in the same recalc and the move would still
     *  transition. Frame 1 commits the transform unarmed; frame 2 arms
     *  the glide for wheel / pinch / minimap moves. */
    function armMotion() {
      cancelAnimationFrame(armFrame);
      armFrame = requestAnimationFrame(() => {
        armFrame = requestAnimationFrame(() => {
          animatable.value = true;
        });
      });
    }

    function onImgLoad() {
      const img = imgRef.value;
      if (!img) return;
      imgW.value = img.naturalWidth;
      imgH.value = img.naturalHeight;
      loaded.value = true;
      resetView();
      armMotion();
    }

    function onWheel(e: WheelEvent) {
      if (!loaded.value) return;
      e.preventDefault();
      const el = containerRef.value;
      if (!el) return;
      const at = localPoint(e);
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      setZoom(zoom.value * factor, at.x, at.y);
    }

    /** Euclidean distance between two pointer positions. */
    function pointerDist(a: { x: number; y: number }, b: { x: number; y: number }) {
      return Math.hypot(a.x - b.x, a.y - b.y);
    }

    /** The first two tracked pointers, in pointerdown order — the
     *  pinch pair (extra fingers are ignored until one of these lifts). */
    function pinchPair(): [TrackedPointer, TrackedPointer] | null {
      const it = activePointers.values();
      const a = it.next().value as TrackedPointer | undefined;
      const b = it.next().value as TrackedPointer | undefined;
      return a && b ? [a, b] : null;
    }

    /** Whether a pointerdown landed on overlay content that opted into
     *  pointers. The wrapper itself is pointer-transparent, so a hit
     *  inside it can only be opted-in slot content; the picture under an
     *  un-drawn region still receives the event and pans as before. */
    function isOverlayTarget(target: EventTarget | null): boolean {
      const overlay = overlayRef.value;
      return !!overlay && target instanceof Element && overlay.contains(target);
    }

    /** Opted-in content may hand a region BACK to the viewer: an element
     *  (or an ancestor up to the wrapper) carrying `data-hk-viewer-pan`. A
     *  pointer landing there pans and is captured by the viewer exactly as
     *  if it had landed on the picture, while the consumer still sees the
     *  bubbling events (it may deselect on the press). The annotator's
     *  select tool marks its empty space this way: the hand grabs the
     *  picture, shapes still move (2026-12-28 user direction). */
    function handsPanBack(target: EventTarget | null): boolean {
      const overlay = overlayRef.value;
      if (!overlay || !(target instanceof Element)) return false;
      const handed = target.closest("[data-hk-viewer-pan]");
      return handed !== null && handed !== overlay && overlay.contains(handed);
    }

    /** Each pointerdown EVENT is handled once, whichever path brought it.
     *  An opted-in pointer reaches the wrapper's capture listener and, when
     *  the consumer lets it bubble, the container again. Re-recording it
     *  there is harmless while the target is stable — but a consumer that
     *  removes its own node synchronously leaves the second pass a detached
     *  target, which would re-record the pointer as the viewer's and pan. */
    const handledPointerdowns = new WeakSet<PointerEvent>();

    function onPointerDown(e: PointerEvent) {
      if (!loaded.value) return;
      if (handledPointerdowns.has(e)) return;
      handledPointerdowns.add(e);
      const onOverlay = isOverlayTarget(e.target) && !handsPanBack(e.target);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, overlay: onOverlay });
      // Capture is the viewer's own gesture plumbing: a pointer the
      // consumer owns keeps its capture to itself.
      if (!onOverlay) (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      if (activePointers.size === 1) {
        dragging.value = !onOverlay;
        lastPt.value = { x: e.clientX, y: e.clientY };
      } else if (activePointers.size === 2) {
        // Second finger lands: pinch from the current distance and zoom,
        // suppressing panning while it is live.
        pinching.value = true;
        dragging.value = false;
        armPinch();
      }
    }

    /** Re-baseline the pinch onto its current pair (composition change
     *  or gesture start) so the scale keeps following the fingers 1:1
     *  without a jump. */
    function armPinch() {
      const pair = pinchPair();
      if (!pair) return;
      pinchStartDist = Math.max(pointerDist(pair[0], pair[1]), 1);
      pinchStartZoom = zoom.value;
    }

    function onPointerMove(e: PointerEvent) {
      // Update the tracked entry IN PLACE: replacing it would drop the
      // pointer's `overlay` flag mid-gesture, and a consumer-owned finger
      // would turn into a panning one the moment the pinch ended.
      const tracked = activePointers.get(e.pointerId);
      if (!tracked) return;
      tracked.x = e.clientX;
      tracked.y = e.clientY;

      if (pinching.value) {
        const pair = pinchPair();
        const el = containerRef.value;
        if (!pair || !el) return;
        // Anchor the zoom at the fingers' midpoint (container-local
        // coordinates, same space as the wheel/dblclick anchors).
        const dist = Math.max(pointerDist(pair[0], pair[1]), 1);
        const mid = localPoint({
          clientX: (pair[0].x + pair[1].x) / 2,
          clientY: (pair[0].y + pair[1].y) / 2,
        });
        setZoom(pinchStartZoom * (dist / pinchStartDist), mid.x, mid.y);
        return;
      }

      if (!dragging.value) return;
      const factor = pxScale();
      const dx = (e.clientX - lastPt.value.x) / factor;
      const dy = (e.clientY - lastPt.value.y) / factor;
      lastPt.value = { x: e.clientX, y: e.clientY };
      panX.value += dx;
      panY.value += dy;
      clampPan();
    }

    function onPointerUp(e: PointerEvent) {
      retirePointer(e.pointerId);
    }

    /** A pointer left the gesture (up, cancel, or capture loss): prune
     *  it, re-baseline or end the pinch, and hand panning over to any
     *  surviving pointer. */
    function retirePointer(pointerId: number) {
      if (!activePointers.delete(pointerId)) return;
      if (pinching.value && activePointers.size >= 2) {
        // The pinch pair composition changed (a finger lifted while two
        // or more remain): re-baseline onto the surviving pair so the
        // zoom keeps following it 1:1 without a jump.
        armPinch();
      } else {
        pinching.value = false;
      }
      // A surviving pointer takes over panning (pinch → drag continues
      // without a jump); the last one leaving ends the gesture.
      const rest = activePointers.values().next().value as TrackedPointer | undefined;
      if (rest) {
        // Only a pointer the viewer owns resumes panning; one that landed
        // on overlay content stays the consumer's.
        dragging.value = !rest.overlay;
        lastPt.value = { x: rest.x, y: rest.y };
      } else {
        dragging.value = false;
      }
    }

    /** Capture-loss backstop: up/cancel are only guaranteed while
     *  pointer capture holds; a pointer that was released without an
     *  up is pruned here — otherwise the next single-finger drag would
     *  silently become a phantom pinch. The event fires on the capture
     *  target (often the img) and does not bubble, hence the
     *  capture-phase listener.
     *
     *  Only a pointer THIS viewer captured is ours to retire here. An
     *  overlay pointer is the consumer's: a consumer that captures its
     *  own stroke and releases it mid-gesture (cancelling on a second
     *  pointerdown) gets its lostpointercapture on ITS element, and this
     *  listener sees that event too — retiring the pointer from it would
     *  tear a live pinch apart. It still leaves through its own up/cancel,
     *  which the wrapper's capture-phase listeners see first. */
    function onLostPointerCapture(e: PointerEvent) {
      const tracked = activePointers.get(e.pointerId);
      if (!tracked || tracked.overlay) return;
      retirePointer(e.pointerId);
    }

    function onDblClick(e: MouseEvent) {
      if (!loaded.value) return;
      const el = containerRef.value;
      if (!el) return;
      const at = localPoint(e);
      setZoom(isZoomed.value ? fit.value : Math.min(MAX_ZOOM, fit.value * 3), at.x, at.y);
    }

    /** Panned by another surface (the minimap), in this camera's own units. */
    function onPanDelta(dx: number, dy: number) {
      panX.value += dx;
      panY.value += dy;
      clampPan();
    }

    /** The wrapper mounts only once the image loads and remounts on every
     *  src change, so its capture-phase listeners follow the element. */
    function attachOverlayTracking(el: HTMLElement) {
      el.addEventListener("pointerdown", onPointerDown, true);
      el.addEventListener("pointermove", onPointerMove, true);
      el.addEventListener("pointerup", onPointerUp, true);
      el.addEventListener("pointercancel", onPointerUp, true);
    }

    function detachOverlayTracking(el: HTMLElement) {
      el.removeEventListener("pointerdown", onPointerDown, true);
      el.removeEventListener("pointermove", onPointerMove, true);
      el.removeEventListener("pointerup", onPointerUp, true);
      el.removeEventListener("pointercancel", onPointerUp, true);
    }

    watch(overlayRef, (el, prev) => {
      if (prev) detachOverlayTracking(prev);
      if (el) attachOverlayTracking(el);
    }, { flush: "post" });

    let ro: ResizeObserver | null = null;

    onMounted(() => {
      const c = containerRef.value;
      if (!c) return;
      ro = new ResizeObserver(() => {
        const wasFit = !isZoomed.value;
        recomputeFit();
        if (wasFit) {
          zoom.value = fit.value;
          center();
        } else {
          clampPan();
        }
      });
      ro.observe(c);
      c.addEventListener("wheel", onWheel, { passive: false });
      c.addEventListener("pointerdown", onPointerDown);
      c.addEventListener("pointermove", onPointerMove);
      c.addEventListener("pointerup", onPointerUp);
      c.addEventListener("pointercancel", onPointerUp);
      // Capture phase: lostpointercapture does not bubble and fires on
      // the element that held capture (often the img, not this container).
      c.addEventListener("lostpointercapture", onLostPointerCapture, true);
      c.addEventListener("dblclick", onDblClick);
    });

    onBeforeUnmount(() => {
      const c = containerRef.value;
      cancelAnimationFrame(armFrame);
      if (overlayRef.value) detachOverlayTracking(overlayRef.value);
      if (!c) return;
      ro?.disconnect();
      ro = null;
      c.removeEventListener("wheel", onWheel);
      c.removeEventListener("pointerdown", onPointerDown);
      c.removeEventListener("pointermove", onPointerMove);
      c.removeEventListener("pointerup", onPointerUp);
      c.removeEventListener("pointercancel", onPointerUp);
      c.removeEventListener("lostpointercapture", onLostPointerCapture, true);
      c.removeEventListener("dblclick", onDblClick);
    });

    watch(
      () => props.src,
      () => {
        loaded.value = false;
        imgW.value = 0;
        imgH.value = 0;
        zoom.value = 1;
        fit.value = 1;
        panX.value = 0;
        panY.value = 0;
        // Retract any in-flight arming: the swap's own reposition must
        // land unarmed too, and the next load re-arms on its own.
        cancelAnimationFrame(armFrame);
        animatable.value = false;
      },
    );

    /** ONE transform string for the picture and the overlay wrapper, so
     *  the two can never drift apart: same pan, same zoom, same glide. */
    const cameraTransform = computed(
      () => `translate(${panX.value}px, ${panY.value}px) scale(${zoom.value})`,
    );

    const imgStyle = computed(() => ({
      transform: cameraTransform.value,
      transformOrigin: "0 0",
      cursor: isZoomed.value ? (dragging.value ? "grabbing" : "grab") : "zoom-in",
    }));

    const overlayStyleBase = computed(() => ({
      width: `${imgW.value}px`,
      height: `${imgH.value}px`,
      transform: cameraTransform.value,
      transformOrigin: "0 0",
    }));

    // The wrapper takes the picture's own cursor too: a region handed back
    // with `data-hk-viewer-pan` (or any slot content that lets the cursor
    // inherit) then reads as the same grab / zoom-in surface as the picture
    // under it, and flips to grabbing while the pan is live.
    const overlayStyle = computed(() => ({
      ...overlayStyleBase.value,
      cursor: imgStyle.value.cursor,
    }));

    const contentBounds = computed(() => ({ x: 0, y: 0, w: imgW.value, h: imgH.value }));
    const zoomPercent = computed(() => Math.round(zoom.value * 100));

    return () => (
      <div ref={containerRef} class="hk-image-viewer">
        <img
          ref={imgRef}
          src={props.src}
          alt={props.alt}
          class={[
            "hk-image-viewer-img",
            !loaded.value && "is-loading",
            animatable.value && "is-animatable",
          ]
            .filter(Boolean)
            .join(" ")}
          style={imgStyle.value}
          draggable={false}
          onLoad={onImgLoad}
        />
        {loaded.value && slots.overlay && (
          <div
            ref={overlayRef}
            class={["hk-image-viewer-overlay", animatable.value && "is-animatable"].filter(Boolean).join(" ")}
            style={overlayStyle.value}
          >
            {slots.overlay({ width: imgW.value, height: imgH.value, zoom: zoom.value })}
          </div>
        )}
        {!loaded.value && (
          <div class="hk-image-viewer-loading">
            <HSpinner size="md" />
          </div>
        )}

        {/* The navigator card is visible for the WHOLE session, overview
            map included (user direction 2026-12-30, superseding the
            2026-09-11 toolbar-only-at-fit form: the card "collapsed by
            default" and the user wanted it resident). At fit the dashed
            viewport rectangle covers the whole thumbnail — an honest
            "you are seeing all of it". The card is `collapsible`: its
            zoom bar grows the hide button at the inline-end seat, and the
            collapsed state is the small map-icon button that brings the
            card back. */}
        {loaded.value && (
          <HMinimap
            imageSrc={props.src}
            imageBounds={contentBounds.value}
            zoom={zoom.value}
            panX={panX.value}
            panY={panY.value}
            viewportWidth={dims().cw}
            viewportHeight={dims().ch}
            contentBounds={contentBounds.value}
            zoomPercent={zoomPercent.value}
            canZoomIn={canZoomIn.value}
            canZoomOut={canZoomOut.value}
            zoomStepPercent={5}
            minZoomPercent={Math.max(1, Math.round(fit.value * 100))}
            maxZoomPercent={Math.round(MAX_ZOOM * 100)}
            showReset
            collapsible
            // No overpan for a picture navigator: the pan is clamped to
            // the picture, so the map needs no room beyond its bounds.
            overpan={0}
            onZoomTo={(percent: number) => setZoom(percent / 100)}
            onReset={resetView}
            onPanDelta={onPanDelta}
          />
        )}
      </div>
    );
  },
});
