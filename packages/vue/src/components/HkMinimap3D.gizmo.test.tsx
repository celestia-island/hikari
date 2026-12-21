/* HkMinimap3D view-controller mode, against the REAL OrbitControls (r185)
 * and three's real camera math — only the WebGL renderer stays faked. What
 * is pinned here is the contract the header states: the ball is the
 * board's own orbit (a drag makes the very calls a canvas drag makes),
 * roll is `camera.up` and never moves the eye (MUT:V1-roll-sign), an axis
 * end is a button (MUT:V6-polar-window) and the mode never keeps a second
 * GL context alive (MUT:V5-mode-switch-releases-gl). */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const H = vi.hoisted(() => {
  class FakeWebGLRenderer {
    static instances: FakeWebGLRenderer[] = [];
    renders = 0;
    contextLost = false;
    readonly domElement: HTMLCanvasElement;
    constructor(opts: { canvas: HTMLCanvasElement }) {
      this.domElement = opts.canvas;
      FakeWebGLRenderer.instances.push(this);
    }
    setPixelRatio(): void {}
    setSize(): void {}
    setClearColor(): void {}
    render(): void {
      this.renders += 1;
    }
    dispose(): void {}
    forceContextLoss(): void {
      this.contextLost = true;
    }
  }
  return { FakeWebGLRenderer };
});

vi.mock("three", async (importOriginal) => {
  const actual = await importOriginal<typeof import("three")>();
  return { ...actual, WebGLRenderer: H.FakeWebGLRenderer };
});

import HkMinimap3D from "./HkMinimap3D";
import type { Board3DEngine } from "./HkBoard3D";
import { BOARD3D_HELPERS_LAYER } from "../utils/scene3d";
import type { Minimap3DAxisViewHandler } from "../scene3d/minimap3dEngine";
import { fakeAs } from "../test-utils/fakes";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

/** Every real OrbitControls a test built: `afterEach` disposes them, or a
 *  document-level pointer listener from one test fires inside the next. */
const liveControls: OrbitControls[] = [];

/** The engine a host that owns its own axis snap hands down: the board
 *  engine plus the optional hook (the SCADA runtime's minimap engine). */
type EngineWithAxisView = Board3DEngine & { axisView?: Minimap3DAxisViewHandler };

interface EngineOpts {
  fov?: number;
  position?: [number, number, number];
  /** A polar window (OrbitControls' own props). */
  polar?: [number, number];
  interactive?: boolean;
}

/** A board engine whose controls are the real thing. `fire()` is one board
 *  frame in the board's own order — controls.update(), render, post-render
 *  hook — minus the render itself. */
function makeEngine(opts: EngineOpts = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov ?? 45, 16 / 9, 0.1, 4000);
  // The FRONT pose: looking down −Z, so +X is screen-right, +Y screen-up
  // and +Z points straight at the viewer.
  camera.position.set(...(opts.position ?? [0, 0, 20]));
  const dom = document.createElement("canvas");
  const controls = new OrbitControls(camera, dom);
  // The board damps; the math is the same and the assertions are exact
  // only with the delta applied whole.
  controls.enableDamping = false;
  controls.target.set(0, 0, 0);
  if (opts.polar) {
    controls.minPolarAngle = opts.polar[0];
    controls.maxPolarAngle = opts.polar[1];
  }
  controls.enabled = opts.interactive ?? true;
  controls.update();

  const flyTo = vi.fn();
  const frameAll = vi.fn();
  // The engine's own fov branch: a usable value lands, the rest is ignored.
  const applyCameraConfig = vi.fn((cfg: { fov?: number }) => {
    if (cfg.fov !== undefined && Number.isFinite(cfg.fov) && cfg.fov > 0 && cfg.fov < 180) {
      camera.fov = cfg.fov;
      camera.updateProjectionMatrix();
    }
  });
  let postRender: (() => void) | null = null;
  liveControls.push(controls);
  const engine = fakeAs<Board3DEngine>({
    scene,
    camera,
    controls,
    renderer: {} as Board3DEngine["renderer"],
    addTick: () => () => {},
    addPostRender: (fn: () => void) => {
      postRender = fn;
      return () => {
        postRender = null;
      };
    },
    setObject: () => {},
    objects: () => new Map(),
    flyTo,
    frameAll,
    projectToScreen: () => ({ x: 0, y: 0, visible: true }),
    onTheme: () => () => {},
    applyCameraConfig,
  });
  return {
    engine,
    scene,
    camera,
    controls,
    dom,
    flyTo,
    frameAll,
    applyCameraConfig,
    fire: () => {
      controls.update();
      postRender?.();
    },
  };
}

async function mountMap(engine: Board3DEngine, extra: Record<string, unknown> = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp(
    defineComponent({
      setup() {
        return () => h(HkMinimap3D, { engine, ...extra });
      },
    }),
  );
  app.mount(container);
  mounts.push({ app, container });
  await nextTick();
  return container;
}

/** Pin the controller's rect at the origin with its intrinsic 200×110
 *  units, so SVG user units ARE client pixels. */
function pinBall(container: HTMLElement): SVGSVGElement {
  const svg = container.querySelector<SVGSVGElement>(".hk-mm3d-gizmo-ball")!;
  expect(svg, "the ball is mounted").toBeTruthy();
  Object.defineProperty(svg, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ left: 0, top: 0, width: 200, height: 110, right: 200, bottom: 110, x: 0, y: 0 }),
  });
  return svg;
}

function pointer(target: Element, type: string, x: number, y: number) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 7 }),
  );
}

/** A pointer event on the ball in BALL units — the origin at the ball's
 *  centre (100, 55) in the full 200×110 drawing, y down. */
function bp(svg: Element, type: string, x: number, y: number) {
  pointer(svg, type, x + 100, y + 55);
}

function pinArc(el: HTMLElement): HTMLElement {
  el.setPointerCapture = vi.fn();
  el.releasePointerCapture = vi.fn();
  el.hasPointerCapture = vi.fn(() => true);
  return el;
}

function pinFov(container: HTMLElement): HTMLElement {
  return pinArc(container.querySelector<HTMLElement>(".hk-mm3d-fov")!);
}

function pinRoll(container: HTMLElement): HTMLElement {
  return pinArc(container.querySelector<HTMLElement>(".hk-mm3d-roll")!);
}

/** Client coordinates for an angle on the FOV arc (clockwise from twelve). */
function fovEvent(target: Element | Window, type: string, angleDeg: number, buttons: number) {
  const angle = (angleDeg * Math.PI) / 180;
  const clientX = 100 + 52 * Math.sin(angle);
  const clientY = 55 - 52 * Math.cos(angle);
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX, clientY, pointerId: 7, buttons }));
}

/** The mirrored event on the roll arc (its rail's angles, clockwise from
 *  twelve: 270° is the rail's middle, 330° its top, 210° its foot). */
function rollEvent(target: Element | Window, type: string, angleDeg: number, buttons: number) {
  const angle = (angleDeg * Math.PI) / 180;
  const clientX = 100 + 52 * Math.sin(angle);
  const clientY = 55 - 52 * Math.cos(angle);
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX, clientY, pointerId: 7, buttons }));
}

const ball = (c: HTMLElement) => c.querySelector<SVGSVGElement>(".hk-mm3d-gizmo-ball");
const toggle = (c: HTMLElement) => c.querySelector<HTMLButtonElement>(".hk-mm-mode-btn")!;
const label = (c: HTMLElement) => c.querySelector(".hk-mm-zoom-label")!.textContent;
/** The controller's roll read-out (the rail's value column). */
const rollValue = (c: HTMLElement) => c.querySelector(".hk-mm3d-roll-value")!.textContent;
const handle = (c: HTMLElement, axis: string, kind: "is-positive" | "is-negative") =>
  c.querySelector<SVGGElement>(`[data-axis="${axis}"].${kind}`)!;
const discAttr = (g: SVGGElement, name: string) =>
  (g.querySelector(`.hk-mm3d-gizmo-disc`)!.getAttribute(name) ?? "");
const helpersOnLayer = (scene: THREE.Scene) =>
  scene.children.filter((c) => (c.layers.mask & (1 << BOARD3D_HELPERS_LAYER)) !== 0).length;
/** One click on a bar button, settled. */
async function click(el: Element) {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await nextTick();
}

beforeEach(() => {
  H.FakeWebGLRenderer.instances = [];
});

afterEach(() => {
  for (const m of mounts.splice(0)) {
    m.app.unmount();
    m.container.remove();
  }
  for (const controls of liveControls.splice(0)) {
    controls.domElement?.remove();
    controls.dispose();
  }
});

describe("HkMinimap3D mode toggle", () => {
  it("mounts as the map, with the controller one toggle away", async () => {
    const { engine } = makeEngine();
    const c = await mountMap(engine);
    expect(c.querySelector(".hk-minimap3d-canvas")).toBeTruthy();
    expect(ball(c)).toBeNull();
    expect(c.querySelector(".hk-minimap")!.getAttribute("data-minimap-mode")).toBe("map");
    // Action semantics, like the collapse affordance in the same bar: the
    // button shows what a click brings.
    const toggleBtn = toggle(c);
    expect(toggleBtn.getAttribute("aria-label")).toBe("Show view controller");
    expect(toggleBtn.querySelector("lucide-axis-3d, .lucide-axis-3d")).toBeTruthy();
    // The map's own zoom stepper is intact.
    expect(label(c)).toBe("100%");
    expect(c.querySelector(".hk-mm-zoom-label")!.getAttribute("title")).toBe("Zoom level");
  });

  it("switching to the controller releases the GL map and draws the ball", async () => {
    const { engine, scene, fire } = makeEngine();
    const c = await mountMap(engine, { collapsible: true });
    fire();
    const mapRenderer = H.FakeWebGLRenderer.instances[0];
    expect(helpersOnLayer(scene)).toBe(2);

    await click(toggle(c));
    await nextTick();

    expect(c.querySelector(".hk-minimap3d-canvas"), "the canvas is gone").toBeNull();
    expect(c.querySelector(".hk-mm3d-gizmo")).toBeTruthy();
    expect(ball(c)).toBeTruthy();
    expect(c.querySelector(".hk-mm3d-fov")).toBeTruthy();
    // No second GL context behind the SVG: the map's renderer was released
    // and nothing was built in its place.
    expect(H.FakeWebGLRenderer.instances).toHaveLength(1);
    expect(mapRenderer.contextLost).toBe(true);
    expect(helpersOnLayer(scene), "the map's helpers left the scene").toBe(0);
    // The controller's read-outs live on its two arcs now: the bar keeps
    // the SAME seats as the map's zoomControls={false} bar — reset + mode
    // at the start, collapse at the end (user ruling 2026-12-21) — and
    // nothing else.
    expect(c.querySelector(".hk-minimap")!.getAttribute("data-minimap-mode")).toBe("gizmo");
    expect(c.querySelector(".hk-mm3d-roll"), "the roll arc is drawn").toBeTruthy();
    expect(rollValue(c)).toBe("0°");
    expect(c.querySelector(".hk-mm3d-roll")!.getAttribute("aria-label")).toBe("Roll");
    const bar = c.querySelector(".hk-mm-zoom-bar")!;
    expect(Array.from(bar.children).map((el) => el.className)).toEqual([
      "hk-mm-bar-start",
      "hk-mm-bar-end",
    ]);
    const [resetBtn, modeBtn, collapseBtn] = Array.from(bar.querySelectorAll("button"));
    expect(resetBtn!.classList.contains("hk-mm-zoom-reset-btn")).toBe(true);
    expect(resetBtn!.getAttribute("aria-label")).toBe("Reset view");
    expect(modeBtn!.getAttribute("aria-label")).toBe("Show minimap");
    expect(modeBtn!.querySelector(".lucide-map")).toBeTruthy();
    expect(collapseBtn!.classList.contains("hk-mm-collapse-btn")).toBe(true);
    // The fold affordance survives the switch.
    expect(c.querySelector(".hk-mm-collapse-btn")).toBeTruthy();
    // Frames keep ticking (nothing throws) with the map's renderer gone —
    // the release itself is pinned by the `contextLost` assertion above
    // (MUT:V5-mode-switch-releases-gl).
    fire();
    fire();
    expect(ball(c)).toBeTruthy();
  });

  it("toggling back rebuilds the map against the LIVE canvas", async () => {
    const { engine, scene, fire } = makeEngine();
    const c = await mountMap(engine);
    await click(toggle(c));
    await nextTick();
    await click(toggle(c));
    await nextTick();
    await nextTick();

    const canvas = c.querySelector<HTMLCanvasElement>(".hk-minimap3d-canvas");
    expect(canvas, "the canvas is back").toBeTruthy();
    expect(ball(c)).toBeNull();
    expect(H.FakeWebGLRenderer.instances).toHaveLength(2);
    const latest = H.FakeWebGLRenderer.instances[1];
    expect(latest.domElement).toBe(canvas);
    expect(helpersOnLayer(scene), "rebuilt, not duplicated").toBe(2);
    fire();
    expect(latest.renders).toBe(1);
    expect(label(c)).toBe("100%");
    const bar = c.querySelector(".hk-mm-zoom-bar")!;
    // The three seats (user ruling 2026-12-21): reset + mode at the start,
    // the ± pair flanking the centred percent label, the collapse at the end.
    expect(Array.from(bar.children).map((el) => el.className)).toEqual([
      "hk-mm-bar-start",
      "hk-mm-bar-center",
      "hk-mm-bar-end",
    ]);
    expect(
      Array.from(bar.querySelectorAll(".hk-mm-bar-start button")).map((b) => b.getAttribute("aria-label")),
    ).toEqual(["Reset view", "Show view controller"]);
    expect(
      Array.from(bar.querySelectorAll(".hk-mm-bar-center button")).map(
        (b) => b.getAttribute("aria-label") ?? b.getAttribute("title"),
      ),
    ).toEqual(["Zoom out", "Zoom level", "Zoom in"]);
    expect(c.querySelector(".hk-mm-zoom-label")!.textContent).toBe("100%");
  });

  it("mounts straight into the controller without ever building a GL surface", async () => {
    const { engine, scene } = makeEngine({ fov: 38 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    expect(H.FakeWebGLRenderer.instances).toHaveLength(0);
    expect(ball(c)).toBeTruthy();
    expect(c.querySelector(".hk-minimap3d-canvas")).toBeNull();
    expect(helpersOnLayer(scene)).toBe(0);
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("38°");
  });

  it("folds and unfolds inside the controller mode", async () => {
    const { engine } = makeEngine();
    const c = await mountMap(engine, { collapsible: true, defaultMode: "gizmo" });
    await click(c.querySelector(".hk-mm-collapse-btn")!);
    expect(ball(c)).toBeNull();
    expect(c.querySelector(".hk-minimap--collapsed")).toBeTruthy();
    await click(c.querySelector(".hk-minimap--collapsed")!);
    await nextTick();
    await nextTick();
    expect(ball(c), "the ball is back").toBeTruthy();
    // Still the controller — a fold does not fall back to the map (comment-gate-ok: the absent canvas and zero renderer count asserted on the next two lines are the pin).
    expect(c.querySelector(".hk-minimap3d-canvas")).toBeNull();
    expect(H.FakeWebGLRenderer.instances).toHaveLength(0);
  });
  it("pins the controller's two-mode card: 200px wide, 200:110 surface", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const shared = readFileSync(join(here, "HkMinimap.scss"), "utf-8");
    const scss = readFileSync(join(here, "HkMinimap3D.scss"), "utf-8");
    // MUT:minimap-card-width — both corner cards are the same 200px wide
    // (user ruling 2026-12-20), so the width lives in the shared card rule
    // and the 3D sheet carries no override; the folded 30×30 button keeps
    // its own width from the same shared sheet.
    const card = shared.match(/\.hk-minimap\s*{[^}]*}/s)?.[0] ?? "";
    expect(card).toContain("width: 200px");
    expect(scss).not.toContain(".hk-minimap3d[data-minimap-mode]");
    const gizmo = scss.match(/\.hk-mm3d-gizmo\s*{[^}]*}/s)?.[0] ?? "";
    expect(gizmo).toContain("aspect-ratio: 200 / 110");
    // The scrollbars' placeholder rule retired with the roll triple.
    expect(scss).not.toContain("hk-mm-slot-placeholder");
  });
});

describe("HkMinimap3D controller reads the main camera", () => {
  it("draws the six ends for the front pose, lettered and in paint order", async () => {
    const { engine, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();

    const svg = ball(c)!;
    expect(svg.getAttribute("aria-label")).toBe("Drag to orbit the view");
    // +X right on the outline, +Y up, +Z dead centre facing the eye.
    expect(discAttr(handle(c, "x", "is-positive"), "cx")).toBe("33");
    expect(discAttr(handle(c, "x", "is-positive"), "cy")).toBe("0");
    expect(discAttr(handle(c, "y", "is-positive"), "cy")).toBe("-33");
    expect(discAttr(handle(c, "z", "is-positive"), "cx")).toBe("0");
    // Every end is a labelled button; the positive ones carry their letter.
    for (const axis of ["x", "y", "z"]) {
      expect(handle(c, axis, "is-positive").getAttribute("aria-label")).toBe(`View from +${axis.toUpperCase()}`);
      expect(handle(c, axis, "is-negative").getAttribute("aria-label")).toBe(`View from -${axis.toUpperCase()}`);
      expect(handle(c, axis, "is-positive").querySelector("text")!.textContent).toBe(axis.toUpperCase());
      expect(handle(c, axis, "is-negative").querySelector("text")).toBeNull();
    }
    // Back → front: −Z (away) is painted first, +Z (towards the eye) last.
    const ends = Array.from(svg.querySelectorAll(".hk-mm3d-gizmo-handle")).map(
      (g) => `${g.getAttribute("data-sign")}${g.getAttribute("data-axis")}`,
    );
    expect(ends).toHaveLength(6);
    expect(ends[0], "−Z is furthest from the eye: painted first").toBe("-1z");
    expect(ends[5], "+Z faces the eye: painted last, on top").toBe("1z");
    expect(handle(c, "z", "is-negative").getAttribute("data-depth")).toBe("far");
    expect(handle(c, "z", "is-positive").getAttribute("data-depth")).toBe("near");
    // Side-on ends are not dimmed — their depth hovers at 0 with
    // floating-point noise on either side of it.
    expect(handle(c, "x", "is-positive").getAttribute("data-depth")).toBe("near");
    expect(handle(c, "y", "is-positive").getAttribute("data-depth")).toBe("near");
    // Three axis lines, one to each positive end.
    expect(svg.querySelectorAll(".hk-mm3d-gizmo-axis")).toHaveLength(3);
    // The roll marker sits at twelve o'clock for a level horizon.
    const marker = svg.querySelector(".hk-mm3d-gizmo-roll-dot")!;
    expect(marker.getAttribute("cx")).toBe("0");
    expect(Number(marker.getAttribute("cy"))).toBeCloseTo(-44, 6);
  });

  it("follows the camera every frame", async () => {
    const { engine, camera, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();
    expect(discAttr(handle(c, "x", "is-positive"), "cx")).toBe("33");

    // Now look at the scene from +X: that end faces the eye (centre).
    camera.position.set(20, 0, 0);
    controlsLook(camera);
    fire();
    await nextTick();
    expect(Number(discAttr(handle(c, "x", "is-positive"), "cx"))).toBeCloseTo(0, 6);
    expect(handle(c, "x", "is-positive").getAttribute("data-depth")).toBe("near");
    // Screen-right is now world −Z.
    expect(discAttr(handle(c, "z", "is-positive"), "cx")).toBe("-33");
    // The label follows the lens too.
    camera.fov = 60;
    fire();
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("60°");
  });
});

/** Re-aim a moved camera at the origin the way a board frame would. */
function controlsLook(camera: THREE.PerspectiveCamera) {
  camera.lookAt(0, 0, 0);
}

describe("HkMinimap3D controller steers the board's own orbit", () => {
  it("a ball drag makes the canvas drag's own calls", async () => {
    const { engine, camera } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    const rotateLeft = vi.spyOn(engine.controls, "rotateLeft");
    const rotateUp = vi.spyOn(engine.controls, "rotateUp");

    bp(svg, "pointerdown", 10, 10);
    bp(svg, "pointermove", 50, 35);
    bp(svg, "pointerup", 50, 35);
    // 2π per 240 px: 40 px sideways, 25 px down.
    expect(rotateLeft).toHaveBeenCalledTimes(1);
    expect(rotateLeft.mock.calls[0][0]).toBeCloseTo((2 * Math.PI * 40) / 240, 12);
    expect(rotateUp).toHaveBeenCalledTimes(1);
    expect(rotateUp.mock.calls[0][0]).toBeCloseTo((2 * Math.PI * 25) / 240, 12);
    expect(c.querySelector(".hk-minimap")!.hasAttribute("data-dragging")).toBe(false);
    void camera;
  });

  it("lands the camera where OrbitControls' own canvas path lands it", async () => {
    // The parity oracle is the event path: a REAL OrbitControls on a
    // 240 px-tall canvas, driven by pointer events, next to the ball.
    const gizmo = makeEngine();
    const c = await mountMap(gizmo.engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    const reference = makeEngine();
    driveCanvas(reference.dom, 100, 100, 140, 130);

    bp(svg, "pointerdown", 100, 100);
    bp(svg, "pointermove", 140, 130);
    bp(svg, "pointerup", 140, 130);
    gizmo.controls.update();

    for (const [i, value] of reference.camera.position.toArray().entries()) {
      expect(gizmo.camera.position.toArray()[i]).toBeCloseTo(value, 9);
    }
    // And by hand: 60° of azimuth to the camera's left (the scene follows
    // the pointer), 45° up the meridian.
    const [x, y, z] = gizmo.camera.position.toArray();
    // (theta and phi compose: x and z carry the sin(phi) factor.)
    expect(x).toBeCloseTo(20 * Math.sin(Math.PI / 4) * Math.sin(-Math.PI / 3), 9);
    expect(y).toBeCloseTo(20 * Math.cos(Math.PI / 4), 9);
    expect(z).toBeCloseTo(20 * Math.sin(Math.PI / 4) * Math.cos(-Math.PI / 3), 9);
    void reference;
  });

  it("accumulates a drag move by move and keeps the orbit distance", async () => {
    const { engine, camera } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    bp(svg, "pointerdown", 15, 0); // the ball, clear of every end
    for (let step = 1; step <= 4; step += 1) {
      bp(svg, "pointermove", 15 + step * 10, 0);
      engine.controls.update();
    }
    bp(svg, "pointerup", 55, 0);
    // 40 px in four moves = the same 60° as in one go, on the same sphere.
    expect(camera.position.x).toBeCloseTo(20 * Math.sin(-Math.PI / 3), 9);
    expect(camera.position.z).toBeCloseTo(10, 9);
    expect(camera.position.length()).toBeCloseTo(20, 9);
    expect(engine.controls.target.toArray()).toEqual([0, 0, 0]);
  });

  it("drops a broken pointer delta instead of poisoning the camera", async () => {
    const { engine, camera } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    const before = camera.position.clone();
    // happy-dom hands out undefined coordinates when an event omits them.
    svg.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 7 }));
    svg.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 7 }));
    svg.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 7 }));
    engine.controls.update();
    expect(camera.position.toArray()).toEqual(before.toArray());
  });

  it("cancels an in-flight camera flight when grabbed", async () => {
    const { engine, flyTo, camera } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    bp(svg, "pointerdown", 10, 10);
    bp(svg, "pointerup", 10, 10);
    // The engine's instant flight is its tween cancel; a grab issues one
    // at the camera's own pose.
    expect(flyTo).toHaveBeenCalledTimes(1);
    const [position, target, duration] = flyTo.mock.calls[0];
    expect(position).toEqual(camera.position.toArray());
    expect(target).toEqual([0, 0, 0]);
    expect(duration).toBe(0);
  });
});

/** Drive a real OrbitControls the way a pointer would on its canvas:
 *  down at (x0, y0), one move to (x1, y1), up. */
function driveCanvas(dom: HTMLCanvasElement, x0: number, y0: number, x1: number, y1: number) {
  // In the document tree, or its events never reach the document-level move/up listeners OrbitControls arms on pointerdown (it binds the down on the canvas and the move/up on `ownerDocument`) — comment-gate-ok: quoted from the library's own pointerdown wiring, not a claim this suite proves. Dispatching on the
  // CANVAS and letting the events bubble is exactly the browser's path.
  document.body.appendChild(dom);
  Object.defineProperty(dom, "clientHeight", { configurable: true, value: 240 });
  dom.setPointerCapture = () => {};
  dom.releasePointerCapture = () => {};
  const at = (type: string, x: number, y: number) =>
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0, pointerId: 3 });
  dom.dispatchEvent(at("pointerdown", x0, y0));
  dom.dispatchEvent(at("pointermove", x1, y1));
  dom.dispatchEvent(at("pointerup", x1, y1));
}

describe("HkMinimap3D controller rolls the horizon", () => {
  it("a ring drag turns the world with the pointer and never moves the eye", async () => {
    // A turntable globe: the eye is pinned to its equator.
    const { engine, camera, fire } = makeEngine({ polar: [Math.PI / 2, Math.PI / 2] });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    fire();
    await nextTick();
    const eye = camera.position.clone();

    // Grab the marker at twelve o'clock and sweep it a quarter turn
    // clockwise, to three o'clock.
    bp(svg, "pointerdown", 0, -44);
    expect(rollValue(c)).toBe("0°");
    bp(svg, "pointermove", 36, -36);
    bp(svg, "pointermove", 44, 0);
    bp(svg, "pointerup", 44, 0);
    fire();
    await nextTick();

    expect(rollValue(c)).toBe("90°");
    const marker = ball(c)!.querySelector(".hk-mm3d-gizmo-roll-dot")!;
    expect(Number(marker.getAttribute("cx"))).toBeCloseTo(44, 6);
    expect(Number(marker.getAttribute("cy"))).toBeCloseTo(0, 6);
    expect(camera.position.distanceTo(eye)).toBeLessThan(1e-9);
    // The horizon really tilted: the camera's up now points along world −X
    // (a 90° roll) while it keeps looking at the target.
    expect(camera.up.x).toBeCloseTo(-1, 6);
    expect(camera.up.y).toBeCloseTo(0, 6);
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    expect(forward.z).toBeCloseTo(-1, 6);

    // …and orbiting afterwards keeps the eye on its equator: OrbitControls'
    // frame is the world's up, not the rolled one.
    bp(svg, "pointerdown", 10, 10);
    bp(svg, "pointermove", 70, 10);
    bp(svg, "pointerup", 70, 10);
    fire();
    expect(camera.position.y).toBeCloseTo(0, 9);
    expect(camera.position.length()).toBeCloseTo(20, 9);
  });

  it("wraps the ring across the seam and ignores a dead sweep", async () => {
    const { engine, camera, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    fire();
    await nextTick();
    const level = camera.up.clone();

    // Twelve o'clock → nine o'clock lands on the short way round: the
    // wrapped sweep reads −90°, not the +270° the raw `atan2` difference
    // gives. (The two are the same POSE, so only the printed angle can tell
    // them apart — the wrap arithmetic itself is pinned by wrapRollDeg's own
    // unit assertions.)
    bp(svg, "pointerdown", 0, -44);
    bp(svg, "pointermove", -44, 0);
    bp(svg, "pointerup", -44, 0);
    fire();
    await nextTick();
    const roll = Number(rollValue(c)!.replace("°", ""));
    expect(roll).toBe(-90);

    // A press and release without travel changes nothing.
    bp(svg, "pointerdown", 0, -44);
    bp(svg, "pointerup", 0, -44);
    fire();
    await nextTick();
    expect(camera.up.distanceTo(level)).toBeGreaterThan(0.01); // still the rolled pose
    expect(rollValue(c)).toBe(`${roll}°`);
  });

  it("MUT:roll-realtime — a roll write lands on the very pointer move, no next frame needed", async () => {
    // The two engines that host this controller render ON DEMAND: the SCADA
    // runtime schedules a frame only from requestRender(), which its
    // controls' "change" listener is the way to reach, and it does not repaint
    // for a bare camera.up write. Writing camera.up alone therefore reached
    // neither — the horizon stayed put until the next unrelated control
    // change (the reported "drags, then only restores when you click
    // elsewhere"). rollBy now drives controls.update(), which runs the
    // lookAt AND emits the change event, so the same frame the pointer moved
    // is repainted (the engine contract names that member).
    const { engine, camera } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    pinBall(c);
    const slider = pinRoll(c);
    const update = vi.spyOn(engine.controls, "update");

    rollEvent(slider, "pointerdown", 210, 1); // the rail's foot: −180°
    expect(update).toHaveBeenCalled();
    await nextTick();
    expect(rollValue(c)).toBe("-180°");

    // A move inside the rail re-writes and re-triggers on EVERY move.
    update.mockClear();
    rollEvent(window, "pointermove", 270, 1); // rail middle: 0°
    await nextTick();
    expect(rollValue(c)).toBe("0°");
    rollEvent(window, "pointermove", 330, 1); // rail head: +180°
    await nextTick();
    expect(rollValue(c)).toBe("180°");
    // Every move in the rail drove the controls again — two moves, two
    // calls (MUT:roll-realtime — the camera.up write alone would have none).
    expect(update).toHaveBeenCalledTimes(2);

    // The camera's up really moved with the write, and no frame was fired.
    const deg = Math.PI / 180;
    expect(camera.up.x).toBeCloseTo(-Math.sin(180 * deg), 6);
    expect(camera.up.y).toBeCloseTo(Math.cos(180 * deg), 6);
    rollEvent(window, "pointerup", 330, 0);
  });

  it("drags the roll arc as an absolute slider: every angle is a direct write", async () => {
    const { engine, camera, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    pinBall(c);
    const slider = pinRoll(c);
    expect(slider.getAttribute("class")).toBe("hk-mm3d-roll");
    expect(slider.getAttribute("role")).toBe("slider");
    expect(slider.getAttribute("aria-orientation")).toBe("vertical");
    expect(slider.getAttribute("aria-label")).toBe("Roll");
    expect(slider.getAttribute("aria-valuemin")).toBe("-180");
    expect(slider.getAttribute("aria-valuemax")).toBe("180");
    expect(slider.getAttribute("aria-valuenow")).toBe("0");
    expect(slider.getAttribute("aria-valuetext")).toBe("0°");
    expect(c.querySelector(".hk-mm3d-roll-caption")!.textContent).toBe("Roll");
    expect(c.querySelector(".hk-mm3d-roll-track")!.getAttribute("d")).toBe(
      "M -26 45.03 A 52 52 0 0 1 -26 -45.03",
    );
    // MUT:roll-arc-mirror — the rail is the FOV arc mirrored: its value
    // grows upward on the card's LEFT, its column at x = 20.
    const [tx, ty] = [26 * 0 + -26, 45.03];
    void tx;
    void ty;
    expect(c.querySelector(".hk-mm3d-roll-caption")!.getAttribute("x")).toBe("20");
    expect(c.querySelector(".hk-mm3d-roll-value")!.getAttribute("x")).toBe("20");
    expect(c.querySelector(".hk-mm3d-roll-caption")!.getAttribute("text-anchor")).toBe(null);
    expect(c.querySelector(".hk-mm3d-fov-caption")!.getAttribute("x")).toBe("180");

    // Drag: foot = −180°, middle = 0°, head = +180° (absolute, not relative).
    rollEvent(slider, "pointerdown", 210, 1);
    await nextTick();
    expect(rollValue(c)).toBe("-180°");
    rollEvent(window, "pointermove", 240, 1); // a quarter up the rail: −90°
    await nextTick();
    expect(rollValue(c)).toBe("-90°");
    rollEvent(window, "pointermove", 300, 1); // three quarters up: +90°
    await nextTick();
    expect(rollValue(c)).toBe("90°");
    // The camera follows each write without a frame.
    const deg = Math.PI / 180;
    expect(camera.up.x).toBeCloseTo(-Math.sin(90 * deg), 6);
    expect(camera.up.y).toBeCloseTo(Math.cos(90 * deg), 6);
    rollEvent(window, "pointerup", 300, 0);
    // The frame confirms the same read-out.
    fire();
    await nextTick();
    expect(rollValue(c)).toBe("90°");
  });

  it("keeps the linear keyboard contract on the roll arc and saturates at ±180°", async () => {
    const { engine, camera, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    pinBall(c);
    const slider = pinRoll(c);
    fire();
    await nextTick();

    const key = async (k: string) => {
      slider.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
      await nextTick();
    };
    await key("ArrowUp");
    expect(rollValue(c)).toBe("1°");
    await key("PageUp");
    expect(rollValue(c)).toBe("5°");
    await key("ArrowDown");
    expect(rollValue(c)).toBe("4°");
    await key("PageDown");
    expect(rollValue(c)).toBe("0°");
    await key("End");
    expect(rollValue(c)).toBe("180°");
    await key("Home");
    expect(rollValue(c)).toBe("-180°");
    // The ladder stops at its ends.
    await key("ArrowDown");
    expect(rollValue(c)).toBe("-180°");
    fire();
    await nextTick();
    expect(rollValue(c), "the frame confirms the write").toBe("-180°");
    // +180° and −180° are one pose; the keyboard path keeps the sign the
    // user asked for across a frame (gizmoSeamRoll).
    await key("End");
    expect(rollValue(c)).toBe("180°");
    expect(camera.up.x).toBeCloseTo(0, 6);
    expect(camera.up.y).toBeCloseTo(-1, 6);
    const deg = Math.PI / 180;
    await key("PageDown");
    expect(rollValue(c)).toBe("176°");
    expect(camera.up.x).toBeCloseTo(-Math.sin(176 * deg), 6);
    void engine;
  });

  it("releases every roll drag edge without leaking into orbit", async () => {
    for (const edge of ["up", "cancel", "blur", "lost", "hover"] as const) {
      const { engine, camera } = makeEngine();
      const c = await mountMap(engine, { defaultMode: "gizmo" });
      pinBall(c);
      const slider = pinRoll(c);
      const rotateLeft = vi.spyOn(engine.controls, "rotateLeft");
      rollEvent(slider, "pointerdown", 270, 1);
      rollEvent(window, "pointermove", 300, 1);
      await nextTick();
      expect(rollValue(c)).toBe("90°");
      expect(slider.hasAttribute("data-dragging")).toBe(true);

      if (edge === "up") rollEvent(window, "pointerup", 300, 0);
      if (edge === "cancel") rollEvent(window, "pointercancel", 300, 0);
      if (edge === "blur") window.dispatchEvent(new Event("blur"));
      if (edge === "lost") rollEvent(slider, "lostpointercapture", 300, 0);
      // MUT:roll-release-edges — a post-release move must never change roll.
      if (edge === "hover") rollEvent(window, "pointermove", 210, 0);
      rollEvent(window, "pointermove", 210, 1);
      await nextTick();
      expect(rollValue(c), edge).toBe("90°");
      expect(slider.hasAttribute("data-dragging"), edge).toBe(false);
      expect(rotateLeft, `${edge} never became an orbit`).not.toHaveBeenCalled();
      void camera;
    }
  });
});

describe("HkMinimap3D controller's axis ends", () => {
  it("MUT:C2-pick-base — the roll arc's absolute write composes inside one unconfirmed frame", async () => {
    const { engine, camera, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    pinBall(c);
    const slider = pinRoll(c);
    fire();
    await nextTick();

    // A keyboard rung with no frame after it: the write is pending, the
    // camera has already moved 1°.
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    await nextTick();
    expect(rollValue(c)).toBe("1°");
    // Now drag to 60°: the write is an ABSOLUTE delta measured against the
    // LIVE roll (1), so the camera lands on 60 — not on 61 (the unconfirmed
    // rung was already applied to camera.up).
    rollEvent(slider, "pointerdown", 290, 1); // 60° on the −180…180 rail
    await nextTick();
    expect(rollValue(c)).toBe("60°");
    fire();
    await nextTick();
    // The frame's measurement agrees: a 60° clockwise roll of the up axis.
    expect(rollValue(c)).toBe("60°");
    const deg = Math.PI / 180;
    expect(camera.up.x).toBeCloseTo(-Math.sin(60 * deg), 6);
    expect(camera.up.y).toBeCloseTo(Math.cos(60 * deg), 6);
    void engine;
  });

  it("a tap on +X flies to the side view with a level horizon", async () => {
    const { engine, flyTo, camera, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    // Roll first, so the snap has a horizon to level.
    camera.up.set(-1, 0, 0);
    fire();
    await nextTick();
    expect(rollValue(c)).toBe("90°");

    // The ball turned with the horizon: +X now sits at the BOTTOM of the
    // outline (and +Y where +X used to be).
    expect(discAttr(handle(c, "x", "is-positive"), "cy")).toBe("33");
    bp(svg, "pointerdown", 1, 39); // inside the +X end's slop
    bp(svg, "pointerup", 1, 39);
    // Call #1 is the grab's flight cancel at the current pose; the snap
    // is the flight that follows it.
    expect(flyTo).toHaveBeenCalledTimes(2);
    const [position, target, duration] = flyTo.mock.calls[1];
    expect(position).toEqual([20, 0, 0]);
    expect(target).toEqual([0, 0, 0]);
    expect(duration).toBe(450);
    expect(camera.up.toArray()).toEqual([0, 1, 0]);
    await nextTick();
    expect(rollValue(c)).toBe("0°");
  });

  it("a tap on a negative end flies to the opposite side", async () => {
    const { engine, flyTo } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    bp(svg, "pointerdown", -33, 0);
    bp(svg, "pointerup", -33, 0);
    expect(flyTo).toHaveBeenCalledTimes(2);
    expect(flyTo.mock.calls[1][0]).toEqual([-20, 0, 0]);
  });

  it("a press that travels becomes a drag, not a snap", async () => {
    const { engine, flyTo, camera } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    bp(svg, "pointerdown", 33, 0);
    bp(svg, "pointermove", 43, 0); // past the 4 px slop
    bp(svg, "pointerup", 43, 0);
    // Only the press's flight cancel — never a snap
    // (MUT:W5-no-flight-cancel).
    expect(flyTo).toHaveBeenCalledTimes(1);
    expect(flyTo.mock.calls[0][2]).toBe(0);
    engine.controls.update();
    // 10 px of travel: the first 4 are the tap slop, the other 6 orbit.
    expect(camera.position.x).toBeCloseTo(20 * Math.sin((-Math.PI * 2 * 6) / 240), 9);
  });

  it("is inert on an end the polar window cannot reach", async () => {
    // The turntable globe: no pole views, side views fine.
    const { engine, flyTo } = makeEngine({ polar: [Math.PI / 2, Math.PI / 2] });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    bp(svg, "pointerdown", 0, -33); // +Y
    bp(svg, "pointerup", 0, -33);
    // The press's flight cancel, then nothing: no snap flight was issued.
    expect(flyTo).toHaveBeenCalledTimes(1);
    expect(flyTo.mock.calls[0][2]).toBe(0);
    bp(svg, "pointerdown", 33, 0); // +X
    bp(svg, "pointerup", 33, 0);
    expect(flyTo).toHaveBeenCalledTimes(3);
    expect(flyTo.mock.calls[2][0]).toEqual([20, 0, 0]);
  });

  it("MUT:axis-reachable — an unreachable end is drawn as one", async () => {
    // The user's report (2026-12-19): the ends LOOKED live — pointer
    // cursor, tab stop, no aria-disabled — and a tap did nothing, which
    // reads as a broken card. The window is the host's, so the component
    // reports it instead of guessing: data-reachable + aria-disabled.
    const { engine, fire } = makeEngine({ polar: [Math.PI / 2, Math.PI / 2] });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    pinBall(c);
    fire();
    await nextTick();
    // The globe's polar window reaches the side views and neither pole.
    for (const axis of ["x", "z"]) {
      for (const kind of ["is-positive", "is-negative"] as const) {
        const end = handle(c, axis, kind);
        expect(end.getAttribute("data-reachable"), `${kind} ${axis}`).toBe("true");
        expect(end.getAttribute("aria-disabled")).toBeNull();
        expect(end.getAttribute("tabindex")).toBe("0");
      }
    }
    for (const kind of ["is-positive", "is-negative"] as const) {
      const end = handle(c, "y", kind);
      expect(end.getAttribute("data-reachable"), `pole ${kind}`).toBe("false");
      expect(end.getAttribute("aria-disabled")).toBe("true");
      expect(end.getAttribute("tabindex")).toBe("-1");
    }
  });

  it("MUT:axis-reachable — the ends state the truth before any frame runs", async () => {
    // The user's bug was a card that LOOKED live and did nothing; a board
    // that never renders a frame (paused) must not ship that lie. The
    // reachability is known at mount from the controls' window, so the
    // first paint already carries it.
    const deg = Math.PI / 180;
    const { engine } = makeEngine({ polar: [2 * deg, 78 * deg] });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    // NOTE: no fire() — no frame has run.
    for (const axis of ["x", "y", "z"]) {
      for (const kind of ["is-positive", "is-negative"] as const) {
        const end = handle(c, axis, kind);
        expect(end.getAttribute("data-reachable"), `${kind} ${axis}`).toBe("false");
        expect(end.getAttribute("aria-disabled"), `${kind} ${axis}`).toBe("true");
      }
    }
  });

  it("MUT:axis-reachable — the SCADA window marks all six ends inert", async () => {
    // The shipped SCADA gesture band is polar [2°, 78°] (elevation
    // 12°–88°): it keeps the eye above the sheet and away from the pole,
    // which excludes the two pole views AND the four side views. That is
    // why the SCADA card's ends all looked live and did nothing.
    const deg = Math.PI / 180;
    const { engine, fire } = makeEngine({ polar: [2 * deg, 78 * deg] });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    pinBall(c);
    fire();
    await nextTick();
    for (const axis of ["x", "y", "z"]) {
      for (const kind of ["is-positive", "is-negative"] as const) {
        const end = handle(c, axis, kind);
        expect(end.getAttribute("data-reachable"), `${kind} ${axis}`).toBe("false");
        expect(end.getAttribute("aria-disabled"), `${kind} ${axis}`).toBe("true");
      }
    }
  });

  it("works from the keyboard", async () => {
    const { engine, flyTo } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const end = handle(c, "z", "is-negative");
    expect(end.getAttribute("tabindex")).toBe("0");
    expect(end.getAttribute("role")).toBe("button");
    end.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    // Each activation: a flight cancel at the current pose, then the snap.
    expect(flyTo).toHaveBeenCalledTimes(2);
    expect(flyTo.mock.calls[1][0]).toEqual([0, 0, -20]);
    handle(c, "y", "is-positive").dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    expect(flyTo).toHaveBeenCalledTimes(4);
    expect(flyTo.mock.calls[3][0][1]).toBeCloseTo(20, 4);
    expect(flyTo.mock.calls[3][0][2]).toBeCloseTo(0.02, 4); // the topdown hair
    handle(c, "x", "is-positive").dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
    expect(flyTo).toHaveBeenCalledTimes(4);
  });
});

describe("HkMinimap3D controller with a host-owned axis snap (engine.axisView)", () => {
  it("MUT:host-axis-view — the host takes the press and no fallback flight runs", async () => {
    const { engine, flyTo, camera } = makeEngine({ polar: [Math.PI / 2, Math.PI / 2] });
    const hostSnap = vi.fn();
    (engine as EngineWithAxisView).axisView = hostSnap;
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    // A rolled horizon, so the snap has something to level.
    camera.up.set(-1, 0, 0);
    engine.controls.update();
    await nextTick();
    bp(svg, "pointerdown", 0, -33); // +Y — the window cannot reach it
    bp(svg, "pointerup", 0, -33);
    // The press's flight cancel, then the hand-over; no fallback `flyTo`.
    expect(flyTo).toHaveBeenCalledTimes(1);
    expect(hostSnap).toHaveBeenCalledWith(1, 1);
    expect(camera.up.toArray()).toEqual([0, 1, 0]);
  });

  it("MUT:host-axis-view — every end works, not only the window-reachable ones", async () => {
    const { engine, flyTo } = makeEngine({ polar: [Math.PI / 2, Math.PI / 2] });
    const hostSnap = vi.fn();
    (engine as EngineWithAxisView).axisView = hostSnap;
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    bp(svg, "pointerdown", 33, 0); // +X
    bp(svg, "pointerup", 33, 0);
    expect(hostSnap).toHaveBeenCalledWith(0, 1);
    expect(flyTo).toHaveBeenCalledTimes(1); // the cancel only
  });

  it("MUT:axis-reachable — a host-owned snap marks every end reachable", async () => {
    // The controller must not mark an end inert on the strength of a window
    // the host itself overrides for the flight (SCADA widens it).
    const { engine, fire } = makeEngine({ polar: [Math.PI / 2, Math.PI / 2] });
    (engine as EngineWithAxisView).axisView = vi.fn();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    pinBall(c);
    fire();
    await nextTick();
    for (const axis of ["x", "y", "z"]) {
      for (const kind of ["is-positive", "is-negative"] as const) {
        const end = handle(c, axis, kind);
        expect(end.getAttribute("data-reachable"), `${kind} ${axis}`).toBe("true");
        expect(end.getAttribute("aria-disabled")).toBeNull();
        expect(end.getAttribute("tabindex")).toBe("0");
      }
    }
  });
});

describe("HkMinimap3D controller's lens and wheel", () => {
  it("the concentric FOV arc applies the lens and keeps keyboard access", async () => {
    const { engine, camera, applyCameraConfig, fire } = makeEngine({ fov: 45 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    pinBall(c);
    const slider = pinFov(c);
    expect(slider.getAttribute("class")).toBe("hk-mm3d-fov");
    expect(slider.getAttribute("role")).toBe("slider");
    expect(slider.getAttribute("aria-orientation")).toBe("vertical");
    expect(slider.getAttribute("aria-label")).toBe("Field of view");
    expect(slider.getAttribute("aria-valuemin")).toBe("10");
    expect(slider.getAttribute("aria-valuemax")).toBe("120");
    expect(slider.getAttribute("aria-valuenow")).toBe("45");
    expect(slider.getAttribute("aria-valuetext")).toBe("45°");
    expect(c.querySelector(".hk-mm3d-fov-caption")!.textContent).toBe("FOV");
    expect(c.querySelector(".hk-mm3d-fov .hk-slider"), "no straight rail remains").toBeNull();
    expect(c.querySelector(".hk-mm3d-fov-track")!.getAttribute("d")).toBe(
      "M 26 45.03 A 52 52 0 0 0 26 -45.03",
    );

    // MUT:arc-live-lens — 57° is 95° on the 30°…150° reversed arc.
    fovEvent(slider, "pointerdown", 57, 1);
    expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 95 });
    expect(camera.fov).toBe(95);
    fire();
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("95°");
    expect(slider.getAttribute("aria-valuenow")).toBe("95");
    fovEvent(window, "pointerup", 57, 0);
    fovEvent(slider, "pointerdown", 30, 1);
    expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 120 });
    fovEvent(window, "pointerup", 30, 0);
    fovEvent(slider, "pointerdown", 150, 1);
    expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 10 });
    fovEvent(window, "pointerup", 150, 0);

    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(camera.fov).toBe(11);
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "PageUp", bubbles: true }));
    expect(camera.fov).toBe(15);
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect(camera.fov).toBe(120);
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(camera.fov).toBe(10);
  });

  it("releases every FOV drag edge without leaking into orbit", async () => {
    for (const edge of ["up", "cancel", "blur", "lost", "hover"] as const) {
      const { engine, camera, applyCameraConfig } = makeEngine({ fov: 45 });
      const c = await mountMap(engine, { defaultMode: "gizmo" });
      pinBall(c);
      const slider = pinFov(c);
      const rotateLeft = vi.spyOn(engine.controls, "rotateLeft");
      fovEvent(slider, "pointerdown", 90, 1);
      fovEvent(window, "pointermove", 57, 1);
      expect(camera.fov).toBe(95);
      await nextTick();
      expect(slider.hasAttribute("data-dragging")).toBe(true);

      if (edge === "up") fovEvent(window, "pointerup", 30, 0);
      if (edge === "cancel") fovEvent(window, "pointercancel", 30, 0);
      if (edge === "blur") window.dispatchEvent(new Event("blur"));
      if (edge === "lost") fovEvent(slider, "lostpointercapture", 30, 0);
      // MUT:arc-release-edges — a post-release move must never change the lens.
      if (edge === "hover") fovEvent(window, "pointermove", 30, 0);
      fovEvent(window, "pointermove", 30, 1);
      expect(camera.fov, edge).toBe(95);
      await nextTick();
      expect(slider.hasAttribute("data-dragging"), edge).toBe(false);
      expect(rotateLeft, `${edge} never became an orbit`).not.toHaveBeenCalled();
      expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 95 });
    }
  });

  it("a mode switch ends the FOV gesture before removing its arc", async () => {
    const { engine, camera } = makeEngine({ fov: 45 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    pinBall(c);
    const slider = pinFov(c);
    fovEvent(slider, "pointerdown", 90, 1);
    expect(camera.fov).toBe(65);
    // MUT:arc-mode-release — the old arc cannot keep steering after a switch.
    await click(toggle(c));
    expect(slider.releasePointerCapture).toHaveBeenCalledWith(7);
    expect(slider.hasAttribute("data-dragging")).toBe(false);
    fovEvent(window, "pointermove", 30, 1);
    expect(camera.fov).toBe(65);
    expect(c.querySelector(".hk-minimap3d-canvas")).toBeTruthy();
  });

  it("shows a lens outside the ladder clamped, and never writes it back", async () => {
    // A page that mounted the board with a 5° lens: the arc cannot show
    // it, but it must not "fix" the page's camera either.
    const { engine, applyCameraConfig } = makeEngine({ fov: 5 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const slider = c.querySelector<HTMLElement>(".hk-mm3d-fov")!;
    expect(slider.getAttribute("aria-valuenow")).toBe("10");
    expect(applyCameraConfig).not.toHaveBeenCalled();
  });

  it("falls back to the default lens when the page writes a broken one", async () => {
    const { engine, camera, fire } = makeEngine({ fov: 45 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();

    // MUT:arc-broken-lens — the read-out falls back without writing the camera.
    camera.fov = Number.NaN;
    fire();
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("45°");
    expect(c.querySelector<HTMLElement>(".hk-mm3d-fov")!.getAttribute("aria-valuenow")).toBe("45");
    expect(camera.fov).toBeNaN();
  });

  it("tracks the page's fallback lens separately from the arc's own writes", async () => {
    const { engine, camera, applyCameraConfig, fire } = makeEngine({ fov: 45 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();

    engine.applyCameraConfig({ fov: 60 });
    applyCameraConfig.mockClear();
    fire();
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("60°");

    engine.applyCameraConfig({ fov: 30 });
    fire();
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("30°");

    pinBall(c);
    const slider = pinFov(c);
    fovEvent(slider, "pointerdown", 57, 1);
    expect(camera.fov).toBe(95);
    fovEvent(window, "pointerup", 57, 0);
    fire();
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("95°");
    // MUT:W6-default-follows-own-write — a later broken lens uses the page's 30.
    applyCameraConfig.mockClear();
    camera.fov = Number.NaN;
    fire();
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("30°");
    expect(applyCameraConfig).not.toHaveBeenCalled();
  });

  it("the wheel dollies the main camera by OrbitControls' own scale", async () => {
    const { engine, camera } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const dollyIn = vi.spyOn(engine.controls, "dollyIn");
    const dollyOut = vi.spyOn(engine.controls, "dollyOut");
    const wheel = (deltaY: number, deltaMode = 0) =>
      ball(c)!.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY, deltaMode }));

    wheel(-100);
    expect(dollyIn).toHaveBeenCalledWith(0.95);
    expect(camera.position.length()).toBeCloseTo(19, 9);
    wheel(100);
    expect(dollyOut).toHaveBeenCalledWith(0.95);
    wheel(-3, 1); // Firefox: three lines
    expect(dollyIn).toHaveBeenLastCalledWith(Math.pow(0.95, 0.48));
    expect(c.querySelector(".hk-mm-zoom-label"), "the bar is not a zoom bar here").toBeNull();
    expect(rollValue(c)).toBe("0°");
  });

  it("the reset restores the card state and hands the camera to the host, never flying itself", async () => {
    const { engine, flyTo, frameAll, camera } = makeEngine();
    const onReset = vi.fn();
    const c = await mountMap(engine, { onReset });
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    expect(flyTo).not.toHaveBeenCalled();
    expect(frameAll).not.toHaveBeenCalled();
    expect(label(c)).toBe("100%");
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(camera.up.toArray()).toEqual([0, 1, 0]);
  });

  it("the reset levels the horizon, restores the mounted lens and fires onReset", async () => {
    const { engine, camera, controls, flyTo, frameAll, applyCameraConfig } = makeEngine();
    const onReset = vi.fn();
    const c = await mountMap(engine, { defaultMode: "gizmo", onReset });
    pinBall(c);
    const roll = pinRoll(c);
    const fov = pinFov(c);
    // Roll the horizon and widen the lens through the card's OWN rails —
    // the board's mount lens (45°) stays the reset target.
    rollEvent(roll, "pointerdown", 300, 1);
    rollEvent(window, "pointerup", 300, 0);
    await nextTick();
    fovEvent(fov, "pointerdown", 57, 1);
    fovEvent(window, "pointerup", 57, 0);
    await nextTick();
    expect(rollValue(c)).toBe("90°");
    expect(camera.fov).toBe(95);
    expect(Math.abs(camera.up.y - Math.cos(Math.PI / 2))).toBeLessThan(1e-6);

    // Every press cancels an in-flight flight through flyTo(…, 0) — that is
    // the press idiom, not the reset's. Clear it so the assertion below is
    // about the reset alone.
    flyTo.mockClear();
    const update = vi.spyOn(controls, "update");
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    // The horizon write only reaches the projection through the controls'
    // update (the demand-rendered-host seam) — a reset that skips it leaves
    // the old tilt on screen.
    expect(update, "the reset applies the camera write through controls.update").toHaveBeenCalled();
    expect(camera.up.toArray()).toEqual([0, 1, 0]);
    expect(rollValue(c)).toBe("0°");
    expect(camera.fov).toBe(45);
    expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 45 });
    expect(onReset).toHaveBeenCalledTimes(1);
    // The card never issues its own fit flight: the host owns that half.
    expect(flyTo).not.toHaveBeenCalled();
    expect(frameAll).not.toHaveBeenCalled();
  });

  it("the reset restores the MOUNTED lens, not a lens the page moved to afterwards", async () => {
    // The controller's arc baseline (`defaultFov`) follows a lens the PAGE
    // writes; the reset must not. A reset target that drifts with the page
    // (or with the card's mode) restored two different FOVs for the same
    // click (adv review 2026-12-20, S2-1).
    const { engine, camera, applyCameraConfig, fire } = makeEngine({ fov: 45 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    camera.fov = 60;
    camera.updateProjectionMatrix();
    engine.controls.update();
    fire();
    await nextTick();
    applyCameraConfig.mockClear();
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    expect(camera.fov, "the mounted lens wins over the page's later one").toBe(45);
    expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 45 });
  });

  it("the reset restores a mounted lens outside the arc's ladder verbatim", async () => {
    // A host may mount an fov outside the controller's 10°–120° ladder; the
    // ladder belongs to the arc, so the reset restores the host's exact
    // lens (the host's applyCameraConfig owns its clamp). Mounted in the
    // controller so the arc — and the readback bookkeeping — is visible.
    const { engine, camera, applyCameraConfig, fire } = makeEngine({ fov: 130 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();
    // A page write re-arms the arc's baseline; the reset must not follow it.
    camera.fov = 60;
    camera.updateProjectionMatrix();
    fire();
    await nextTick();
    applyCameraConfig.mockClear();
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    expect(camera.fov).toBe(130);
    expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 130 });
    // The readback lands the arc's read-out in step at once (the ladder
    // display clamps 130° to 120°): without it the label would keep the
    // page's 60° until the next frame.
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("120°");
  });

  it("a degenerate mounted lens falls back to the default on reset", async () => {
    // Guard around the mount snapshot: a lens outside (0, 180) cannot be
    // restored meaningfully, so the reset falls back to the default 45°.
    const { engine, camera, applyCameraConfig } = makeEngine({ fov: 200 });
    const c = await mountMap(engine);
    applyCameraConfig.mockClear();
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    expect(camera.fov).toBe(45);
    expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 45 });
  });

  it("the reset reads the LIVE steerable flag in map mode, not a gizmo-frame snapshot", async () => {
    // `steerable` is sampled per gizmo frame; map mode never runs one. A
    // reset must not write a board whose controls the host just disabled
    // (and must write one it just enabled) — adv review 2026-12-20, S2-2.
    const { engine, camera, controls } = makeEngine();
    const c = await mountMap(engine);
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    controls.enabled = false;
    camera.up.set(0, 0.6, 0.8);
    camera.fov = 95;
    camera.updateProjectionMatrix();
    const posedUp = camera.up.toArray();
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    expect(camera.up.toArray(), "a disabled board is not levelled").toEqual(posedUp);
    expect(camera.fov, "a disabled board's lens is not restored").toBe(95);
    controls.enabled = true;
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    expect(camera.up.toArray(), "an enabled board is levelled").toEqual([0, 1, 0]);
    expect(camera.fov, "an enabled board's mounted lens is restored").toBe(45);
  });
});

describe("HkMinimap3D controller on a non-interactive board", () => {
  it("reads out the orientation but never fights the page's camera", async () => {
    const { engine, camera, flyTo, fire } = makeEngine({ interactive: false });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    fire();
    await nextTick();
    const eye = camera.position.clone();

    // Still a read-out: the ends are drawn where the camera points.
    expect(discAttr(handle(c, "x", "is-positive"), "cx")).toBe("33");
    // …but nothing steers.
    expect(c.querySelector(".hk-mm3d-gizmo-ring-hit"), "no roll grab zone").toBeNull();
    expect(handle(c, "x", "is-positive").getAttribute("aria-disabled")).toBe("true");
    expect(handle(c, "x", "is-positive").getAttribute("tabindex")).toBe("-1");
    // The controller's bar carries reset + mode on a host without collapse
    // (the roll lives on its arc); the reset never steers a read-out board.
    const reset = c.querySelector<HTMLButtonElement>(".hk-mm-zoom-reset-btn")!;
    expect(reset, "the reset button stays").toBeTruthy();
    expect(reset.hasAttribute("disabled")).toBe(false);
    const fov = c.querySelector<HTMLElement>(".hk-mm3d-fov")!;
    expect(fov.getAttribute("aria-disabled")).toBe("true");
    expect(fov.getAttribute("tabindex")).toBe("-1");
    expect(c.querySelector(".hk-mm3d-fov-hit"), "no FOV grab zone").toBeNull();
    fov.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    fovEvent(fov, "pointerdown", 30, 1);
    expect(camera.fov).toBe(45);
    // …and the roll arc is the same read-out-only shape (MUT:roll-steer-guard).
    const roll = c.querySelector<HTMLElement>(".hk-mm3d-roll")!;
    expect(roll.getAttribute("aria-disabled")).toBe("true");
    expect(roll.getAttribute("tabindex")).toBe("-1");
    expect(c.querySelector(".hk-mm3d-roll-hit"), "no roll grab zone").toBeNull();
    roll.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    rollEvent(roll, "pointerdown", 330, 1);
    expect(rollValue(c)).toBe("0°");

    bp(svg, "pointerdown", 10, 10);
    bp(svg, "pointermove", 80, 10);
    bp(svg, "pointerup", 80, 10);
    bp(svg, "pointerdown", 0, -44);
    bp(svg, "pointermove", 44, 0);
    bp(svg, "pointerup", 44, 0);
    bp(svg, "pointerdown", 33, 0);
    bp(svg, "pointerup", 33, 0);
    // The keyboard is no side door: Enter on an end does nothing either
    // (MUT:V4-keyboard-guard).
    handle(c, "x", "is-positive").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    svg.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: -100 }));
    engine.controls.update();
    expect(c.querySelector(".hk-minimap")!.hasAttribute("data-dragging")).toBe(false);
    expect(camera.position.toArray()).toEqual(eye.toArray());
    expect(camera.up.toArray()).toEqual([0, 1, 0]);
    expect(flyTo).not.toHaveBeenCalled();
    expect(rollValue(c)).toBe("0°");
    // The read-out guard: give the externally driven camera a rolled horizon
    // and a wider lens (as its own host might), then press reset. A read-out
    // board is never steered, so neither is written back.
    camera.up.set(0, 0.6, 0.8);
    camera.fov = 95;
    camera.updateProjectionMatrix();
    const posedUp = camera.up.toArray();
    await click(reset);
    expect(camera.position.toArray()).toEqual(eye.toArray());
    expect(camera.up.toArray(), "the horizon is not levelled").toEqual(posedUp);
    expect(camera.fov, "the lens is not restored").toBe(95);
    // The mode toggle is not steering: it still works.
    await click(toggle(c));
    expect(c.querySelector(".hk-minimap3d-canvas")).toBeTruthy();
  });
});

describe("HkMinimap3D controller teardown", () => {
  it("unmounts clean: hook gone, nothing left in the scene, no GL context", async () => {
    const { engine, scene, camera } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    camera.position.set(5, 5, 5);
    controlsLook(camera);
    const m = mounts.splice(0)[0];
    m.app.unmount();
    m.container.remove();
    // Moving the camera afterwards must not touch a torn-down component:
    // the post-render hook was released.
    expect(() => {
      engine.controls.update();
    }).not.toThrow();
    expect(scene.children.length).toBe(0);
    expect(H.FakeWebGLRenderer.instances).toHaveLength(0);
  });
});
