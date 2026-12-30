import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkImageViewer, { type HkImageViewerOverlaySlotProps } from "./HkImageViewer";

/**
 * Overlay slot contract: the wrapper rides the picture's exact transform
 * (one computed string), hands the slot the image-space frame, and leaves
 * opted-in content's gestures to the consumer while the camera's own
 * gestures (wheel, double-click, pinch) keep working from anywhere.
 *
 * Claims and the mutation each one pins (PR body, mutation table):
 *  - the wrapper's transform is the picture's own string, never a second
 *    one — MUT:overlay-transform (give overlayStyle its own template)
 *    reddens "rides the picture's exact transform";
 *  - a pointer on opted-in content never pans the camera — MUT:overlay-pan
 *    (drop the `!onOverlay` guard on `dragging`) reddens "a pointerdown on
 *    opted-in overlay content never pans";
 *  - a consumer-owned finger never resumes panning after a pinch —
 *    MUT:overlay-flag (replace the tracked entry on move instead of
 *    updating it in place) reddens "two fingers pinch even when one lands
 *    on overlay content".
 */

const mounts: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

afterEach(() => {
  for (const app of mounts.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  vi.unstubAllGlobals();
});

// Hand-pumped rAF queue (same model as the motion test): flushFrame() is
// one rendered frame; a callback scheduled during a flush waits for the next.
const frames: FrameRequestCallback[] = [];
function stubRaf(): void {
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback): number => {
    frames.push(cb);
    return frames.length;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {});
}
function flushFrame(): void {
  for (const cb of frames.splice(0)) cb(performance.now());
}

interface Setup {
  container: () => HTMLElement;
  img: () => HTMLImageElement;
  overlay: () => HTMLElement | null;
  probe: () => HTMLElement;
  panZone: () => HTMLElement;
  seen: () => HkImageViewerOverlaySlotProps | undefined;
  transform: (el: HTMLElement) => { tx: number; ty: number; scale: number };
  setSrc: (src: string) => void;
  markLoaded: (w: number, h: number) => Promise<void>;
}

async function mountViewer(withSlot: boolean | "pan" = true): Promise<Setup> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);

  const src = ref("/a.png");
  const seen: HkImageViewerOverlaySlotProps[] = [];
  const Wrapper = defineComponent({
    setup() {
      return () =>
        h(HkImageViewer, { src: src.value, alt: "pic" }, withSlot
          ? {
              // A shape that opted into pointers, the way annotator content will.
              overlay: (p: HkImageViewerOverlaySlotProps) => {
                seen.push({ ...p });
                return [
                  h("div", { class: "probe", style: "pointer-events: auto" }, "x"),
                  // A region that opts in but hands its drag back to the viewer.
                  ...(withSlot === "pan" ? [h("div", { class: "pan-zone", "data-hk-viewer-pan": "", style: "pointer-events: auto" }, "pan")] : []),
                ];
              },
            }
          : undefined);
    },
  });
  const app = createApp(Wrapper);
  mounts.push(app);
  app.mount(container);

  const container2 = () => {
    const el = container.querySelector<HTMLElement>(".hk-image-viewer");
    if (!el) throw new Error("viewer container not rendered");
    return el;
  };
  const img = () => {
    const el = container.querySelector<HTMLImageElement>(".hk-image-viewer-img");
    if (!el) throw new Error("viewer img not rendered");
    return el;
  };
  const overlay = () => container.querySelector<HTMLElement>(".hk-image-viewer-overlay");
  const probe = () => {
    const el = overlay()?.querySelector<HTMLElement>(".probe");
    if (!el) throw new Error("overlay probe not rendered");
    return el;
  };

  async function markLoaded(w: number, h: number) {
    Object.defineProperty(img(), "naturalWidth", { configurable: true, value: w });
    Object.defineProperty(img(), "naturalHeight", { configurable: true, value: h });
    img().dispatchEvent(new Event("load"));
    await nextTick();
  }

  const transform = (el: HTMLElement) => {
    const m = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)\s*scale\(([\d.]+)\)/.exec(el.style.transform);
    if (!m) throw new Error(`unexpected transform: ${el.style.transform}`);
    return { tx: parseFloat(m[1]), ty: parseFloat(m[2]), scale: parseFloat(m[3]) };
  };

  const panZone = () => {
    const el = overlay()?.querySelector<HTMLElement>(".pan-zone");
    if (!el) throw new Error("overlay pan zone not rendered");
    return el;
  };

  return { container: container2, img, overlay, probe, panZone, seen: () => seen.at(-1), transform, setSrc: (v) => { src.value = v; }, markLoaded };
}

function pointer(type: string, id: number, x: number, y: number): PointerEvent {
  return new PointerEvent(type, { bubbles: true, pointerId: id, pointerType: "touch", clientX: x, clientY: y });
}

function spyCapture(el: HTMLElement) {
  const fn = vi.fn();
  Object.defineProperty(el, "setPointerCapture", { configurable: true, value: fn });
  return fn;
}

describe("HkImageViewer overlay slot", () => {
  it("renders no overlay element without the slot (the element tree of existing consumers is unchanged)", async () => {
    const s = await mountViewer(false);
    await s.markLoaded(800, 600);
    expect(s.overlay()).toBeNull();
  });

  it("mounts only once loaded, sized to the natural pixels, and hands the slot the camera frame", async () => {
    const s = await mountViewer(true);
    expect(s.overlay(), "no coordinate frame before the load").toBeNull();

    // An asymmetric size, so a hard-coded 800×600 cannot pass this case.
    await s.markLoaded(640, 480);
    const o = s.overlay();
    expect(o, "overlay rendered after load").not.toBeNull();
    expect(o!.style.width).toBe("640px");
    expect(o!.style.height).toBe("480px");
    expect(o!.style.transformOrigin).toBe("0 0");
    expect(s.seen()).toEqual({ width: 640, height: 480, zoom: 1 });
    expect(s.probe().isConnected).toBe(true);
  });

  it("rides the picture's exact transform through load, pan and zoom, and arms the glide with it", async () => {
    stubRaf();
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const img = s.img();
    const o = s.overlay()!;

    expect(o.style.transform).toBe("translate(-400px, -300px) scale(1)");
    expect(o.style.transform).toBe(img.style.transform);
    expect(o.classList.contains("is-animatable")).toBe(img.classList.contains("is-animatable"));

    // Pan on the picture: the overlay follows to the pixel.
    const c = s.container();
    c.dispatchEvent(pointer("pointerdown", 1, 100, 100));
    c.dispatchEvent(pointer("pointermove", 1, 140, 160));
    await nextTick();
    expect(s.transform(o).tx).toBeCloseTo(-360, 5);
    expect(s.transform(o).ty).toBeCloseTo(-240, 5);
    expect(o.style.transform).toBe(img.style.transform);

    // Zoom about the cursor: still one string for both.
    const wheel = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: -1 });
    Object.defineProperty(wheel, "clientX", { value: 140 });
    Object.defineProperty(wheel, "clientY", { value: 160 });
    c.dispatchEvent(wheel);
    await nextTick();
    expect(s.transform(o).scale).toBeGreaterThan(1);
    expect(o.style.transform).toBe(img.style.transform);
    expect(s.seen()!.zoom).toBeCloseTo(s.transform(o).scale, 10);

    // The glide arms two frames later — on both.
    expect(o.classList.contains("is-animatable")).toBe(false);
    flushFrame();
    expect(o.classList.contains("is-animatable")).toBe(false);
    flushFrame();
    await nextTick();
    expect(o.classList.contains("is-animatable")).toBe(true);
    expect(img.classList.contains("is-animatable")).toBe(true);
  });

  it("a pointerdown on opted-in overlay content never pans and is never captured by the viewer", async () => {
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const c = s.container();
    const probeCapture = spyCapture(s.probe());
    const imgCapture = spyCapture(s.img());
    const before = s.transform(s.img());

    s.probe().dispatchEvent(pointer("pointerdown", 1, 100, 100));
    c.dispatchEvent(pointer("pointermove", 1, 180, 220));
    await nextTick();

    expect(s.transform(s.img()), "the consumer's gesture leaves the camera alone").toEqual(before);
    expect(probeCapture, "capture stays with the consumer").not.toHaveBeenCalled();
    expect(imgCapture).not.toHaveBeenCalled();
  });

  it("a pointerdown on the picture still pans and is captured (regression pin)", async () => {
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const c = s.container();
    const imgCapture = spyCapture(s.img());
    const before = s.transform(s.img());

    s.img().dispatchEvent(pointer("pointerdown", 1, 100, 100));
    c.dispatchEvent(pointer("pointermove", 1, 140, 160));
    await nextTick();

    const after = s.transform(s.img());
    expect(after.tx).toBeCloseTo(before.tx + 40, 5);
    expect(after.ty).toBeCloseTo(before.ty + 60, 5);
    expect(imgCapture).toHaveBeenCalledTimes(1);
    expect(imgCapture).toHaveBeenCalledWith(1);
  });

  it("wheel over overlay content still zooms the shared camera", async () => {
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const before = s.transform(s.img());

    const wheel = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: -1 });
    Object.defineProperty(wheel, "clientX", { value: 0 });
    Object.defineProperty(wheel, "clientY", { value: 0 });
    s.probe().dispatchEvent(wheel);
    await nextTick();

    const after = s.transform(s.img());
    expect(after.scale).toBeGreaterThan(before.scale);
    expect(s.overlay()!.style.transform).toBe(s.img().style.transform);
  });

  it("two fingers pinch even when one lands on overlay content; that finger never pans afterwards", async () => {
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const c = s.container();

    // Finger 1 on the shape, finger 2 on the picture: 40px → 120px = 3x.
    s.probe().dispatchEvent(pointer("pointerdown", 1, 100, 100));
    c.dispatchEvent(pointer("pointerdown", 2, 140, 100));
    c.dispatchEvent(pointer("pointermove", 1, 60, 100));
    c.dispatchEvent(pointer("pointermove", 2, 180, 100));
    await nextTick();
    expect(s.transform(s.img()).scale).toBeCloseTo(3, 5);

    // Finger 2 lifts: the surviving overlay finger must NOT take over panning.
    c.dispatchEvent(pointer("pointerup", 2, 180, 100));
    await nextTick();
    const before = s.transform(s.img());
    c.dispatchEvent(pointer("pointermove", 1, 90, 130));
    await nextTick();
    expect(s.transform(s.img())).toEqual(before);
  });

  // A consumer that captures its own stroke and releases it mid-gesture
  // (cancelling on a second pointerdown) gets lostpointercapture on ITS
  // element. That event never retires the viewer's pinch partner —
  // MUT:overlay-lost (drop the `tracked.overlay` early return in
  // onLostPointerCapture) reddens both cases below.
  it("a capture the consumer releases mid-pinch never retires the overlay finger", async () => {
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const c = s.container();
    s.probe().dispatchEvent(pointer("pointerdown", 1, 100, 100));
    c.dispatchEvent(pointer("pointerdown", 2, 140, 100));
    c.dispatchEvent(pointer("pointermove", 1, 60, 100));
    c.dispatchEvent(pointer("pointermove", 2, 180, 100));
    await nextTick();
    expect(s.transform(s.img()).scale).toBeCloseTo(3, 5);

    s.probe().dispatchEvent(new PointerEvent("lostpointercapture", { pointerId: 1 }));
    // Both fingers spread further (40px → 200px): still a pinch (5x),
    // never a one-finger pan (MUT:overlay-lost).
    c.dispatchEvent(pointer("pointermove", 1, 50, 100));
    c.dispatchEvent(pointer("pointermove", 2, 250, 100));
    await nextTick();
    expect(s.transform(s.img()).scale).toBeCloseTo(5, 5);
  });

  it("a stray lostpointercapture on a lone overlay finger leaves the next picture finger a pinch partner", async () => {
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const c = s.container();
    s.probe().dispatchEvent(pointer("pointerdown", 1, 100, 100));
    s.probe().dispatchEvent(new PointerEvent("lostpointercapture", { pointerId: 1 }));
    c.dispatchEvent(pointer("pointerdown", 2, 140, 100));
    c.dispatchEvent(pointer("pointermove", 1, 60, 100));
    c.dispatchEvent(pointer("pointermove", 2, 180, 100));
    await nextTick();
    // Two fingers on the glass: a pinch (3x), never a one-finger drag
    // (MUT:overlay-lost).
    expect(s.transform(s.img()).scale).toBeCloseTo(3, 5);
  });

  // The wrapper tracks opted-in pointers in the CAPTURE phase, above the
  // consumer's own handlers, so a consumer may stop propagation on its
  // content: a swallowed pointerup leaves no ghost finger behind and a
  // stopped pointerdown / move still pinch-tracks —
  // MUT:overlay-capture-phase (drop the wrapper's capture listeners)
  // reddens both cases below.
  it("a consumer may stop propagation: a swallowed pointerup leaves no ghost finger", async () => {
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const c = s.container();
    s.probe().dispatchEvent(pointer("pointerdown", 1, 100, 100));
    // Stopped below the wrapper — the container's bubble listener never
    // sees it (MUT:overlay-capture-phase).
    s.probe().dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, bubbles: false }));
    c.dispatchEvent(pointer("pointerdown", 2, 100, 100));
    c.dispatchEvent(pointer("pointermove", 2, 140, 160));
    await nextTick();
    const t = s.transform(s.img());
    expect(t.scale, "one finger on the glass pans, it never pinches with a ghost").toBe(1);
    expect(t.tx).toBeCloseTo(-360, 5);
    expect(t.ty).toBeCloseTo(-240, 5);
  });

  // The same pointerdown EVENT reaches the wrapper's capture listener and,
  // when it bubbles, the container: it is handled once. A consumer that
  // removes its own node synchronously on pointerdown keeps the pointer to
  // itself — the second pass would otherwise see a detached target and
  // re-record the finger as the viewer's. MUT:overlay-once (drop the
  // WeakSet guard) reddens this case.
  it("a consumer that removes its own node on pointerdown keeps the pointer to itself", async () => {
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const c = s.container();
    const imgCapture = spyCapture(s.img());
    const before = s.transform(s.img());
    s.probe().addEventListener("pointerdown", () => s.probe().remove());

    s.probe().dispatchEvent(pointer("pointerdown", 1, 100, 100));
    c.dispatchEvent(pointer("pointermove", 1, 140, 160));
    await nextTick();

    expect(s.transform(s.img())).toEqual(before);
    expect(imgCapture).not.toHaveBeenCalled();
  });

  // The once-guard is keyed by the EVENT, not by pointer id: a lifted finger
  // presses again with the same id and must be tracked afresh —
  // MUT:overlay-once-key (key the guard by pointerId) reddens this case.
  it("a lifted overlay finger presses again with the same pointer id", async () => {
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const c = s.container();
    s.probe().dispatchEvent(pointer("pointerdown", 1, 100, 100));
    s.probe().dispatchEvent(pointer("pointerup", 1, 100, 100));
    // Second press of id 1 on the shape, then a picture finger: a pinch.
    s.probe().dispatchEvent(pointer("pointerdown", 1, 100, 100));
    c.dispatchEvent(pointer("pointerdown", 2, 140, 100));
    c.dispatchEvent(pointer("pointermove", 1, 60, 100));
    c.dispatchEvent(pointer("pointermove", 2, 180, 100));
    await nextTick();
    expect(s.transform(s.img()).scale).toBeCloseTo(3, 5);
  });

  it("a consumer that stops pointerdown and move on its content still pinch-tracks", async () => {
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const c = s.container();
    s.probe().dispatchEvent(new PointerEvent("pointerdown", { pointerId: 1, bubbles: false, clientX: 100, clientY: 100 }));
    c.dispatchEvent(pointer("pointerdown", 2, 140, 100));
    s.probe().dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, bubbles: false, clientX: 60, clientY: 100 }));
    c.dispatchEvent(pointer("pointermove", 2, 180, 100));
    await nextTick();
    expect(s.transform(s.img()).scale).toBeCloseTo(3, 5);
  });

  it("a src change drops the overlay until the new image loads", async () => {
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    expect(s.overlay()).not.toBeNull();

    s.setSrc("/b.png");
    await nextTick();
    expect(s.overlay(), "no coordinate frame while the new picture is unresolved").toBeNull();

    await s.markLoaded(400, 300);
    expect(s.overlay()!.style.width).toBe("400px");
    expect(s.overlay()!.style.height).toBe("300px");
    expect(s.seen()).toEqual({ width: 400, height: 300, zoom: 1 });
  });

  // Pass-through (2026-12-28 user direction: the select tool's hand must
  // really grab the picture): opted-in content marked data-hk-viewer-pan
  // is treated as the picture — the viewer pans and captures the pointer,
  // while the consumer still sees the bubbling press.
  it("a pointer on content marked data-hk-viewer-pan pans the camera and is captured by the viewer", async () => {
    const s = await mountViewer("pan");
    await s.markLoaded(800, 600);
    const c = s.container();
    const zone = s.panZone();
    const zoneCapture = spyCapture(zone);
    const imgCapture = spyCapture(s.img());
    let presses = 0;
    zone.addEventListener("pointerdown", () => { presses += 1; });
    const before = s.transform(s.img());

    zone.dispatchEvent(pointer("pointerdown", 1, 100, 100));
    c.dispatchEvent(pointer("pointermove", 1, 140, 160));
    await nextTick();

    // MUT:passthrough-pan (drop the handsPanBack exemption) reddens the
    // transform line: the hand would slide over a still picture.
    const after = s.transform(s.img());
    expect(after.tx).toBeCloseTo(before.tx + 40, 5);
    expect(after.ty).toBeCloseTo(before.ty + 60, 5);
    expect(zoneCapture, "the viewer captures on the handed region").toHaveBeenCalledTimes(1);
    expect(zoneCapture).toHaveBeenCalledWith(1);
    expect(imgCapture).not.toHaveBeenCalled();
    expect(presses, "the consumer still sees the press bubble").toBe(1);
  });

  it("a handed region outside the overlay is not a pass-through", async () => {
    // The mark is only honoured INSIDE the overlay wrapper: an ancestor
    // of the whole viewer carrying it must not turn opted-in content into
    // a pan surface (MUT:passthrough-scope — drop the overlay.contains
    // check — reddens this case).
    const s = await mountViewer(true);
    await s.markLoaded(800, 600);
    const c = s.container();
    c.setAttribute("data-hk-viewer-pan", "");
    const probeCapture = spyCapture(s.probe());
    const before = s.transform(s.img());
    s.probe().dispatchEvent(pointer("pointerdown", 1, 100, 100));
    c.dispatchEvent(pointer("pointermove", 1, 140, 160));
    await nextTick();
    expect(s.transform(s.img())).toEqual(before);
    expect(probeCapture).not.toHaveBeenCalled();
  });

  it("the overlay wrapper wears the picture's cursor (zoom-in at fit, grab zoomed, grabbing while panning)", async () => {
    // MUT:overlay-cursor (drop the cursor from the wrapper's style)
    // reddens all three lines: the handed region would show the
    // annotator's old flat default instead of the hand.
    const s = await mountViewer("pan");
    await s.markLoaded(800, 600);
    const c = s.container();
    const o = s.overlay()!;
    expect(o.style.cursor).toBe("zoom-in");
    expect(o.style.cursor).toBe(s.img().style.cursor);

    const wheel = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: -1 });
    Object.defineProperty(wheel, "clientX", { value: 0 });
    Object.defineProperty(wheel, "clientY", { value: 0 });
    s.panZone().dispatchEvent(wheel);
    await nextTick();
    expect(o.style.cursor).toBe("grab");

    s.panZone().dispatchEvent(pointer("pointerdown", 1, 100, 100));
    await nextTick();
    expect(o.style.cursor).toBe("grabbing");
    c.dispatchEvent(pointer("pointerup", 1, 100, 100));
    await nextTick();
    expect(o.style.cursor).toBe("grab");
  });

  it("the minimap draws the picture across the card (no overpan for an image navigator)", async () => {
    // 800×600 into the 200×110 card: height-limited, scale 110/600 — the
    // picture spans 146.7 of the 200 units. The historical 50% overpan
    // drew a 1600×1200 map and a 73-unit thumbnail (a quarter of the
    // card, 2026-12-28 user report). MUT:viewer-minimap-overpan (drop the
    // `overpan={0}`) reddens the width line.
    const s = await mountViewer(false);
    await s.markLoaded(800, 600);
    const wheel = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: -1 });
    Object.defineProperty(wheel, "clientX", { value: 0 });
    Object.defineProperty(wheel, "clientY", { value: 0 });
    s.container().dispatchEvent(wheel);
    await nextTick();
    const image = s.container().querySelector(".hk-minimap-svg image");
    expect(image).not.toBeNull();
    expect(parseFloat(image!.getAttribute("width")!)).toBeCloseTo((800 * 110) / 600, 3);
  });

  it("keeps the overview map resident at fit and offers the hide button (user direction 2026-12-30)", async () => {
    // At fit the card used to drop the map and keep the zoom bar alone
    // (the 2026-09-11 toolbar-only form). MUT:viewer-minimap-resident
    // (restore `toolbarOnly={!isZoomed.value}`) reddens the first two
    // lines; MUT:viewer-minimap-collapsible (drop `collapsible`) reddens
    // the last two.
    const s = await mountViewer(false);
    await s.markLoaded(800, 600);
    const card = s.container().querySelector<HTMLElement>(".hk-minimap");
    expect(card).not.toBeNull();
    expect(card!.hasAttribute("data-toolbar-only")).toBe(false);
    expect(s.container().querySelector(".hk-minimap-svg")).not.toBeNull();
    expect(card!.hasAttribute("data-collapsible")).toBe(true);
    expect(card!.querySelector(".hk-mm-collapse-btn")).not.toBeNull();
  });
});
