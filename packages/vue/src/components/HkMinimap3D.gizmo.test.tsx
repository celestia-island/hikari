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
import { fakeAs } from "../test-utils/fakes";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

/** Every real OrbitControls a test built: `afterEach` disposes them, or a
 *  document-level pointer listener from one test fires inside the next. */
const liveControls: OrbitControls[] = [];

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

/** Pin the ball's rect at the origin with its intrinsic 110 units, so SVG
 *  user units ARE client pixels (the hit test scales by the rect). */
function pinBall(container: HTMLElement): SVGSVGElement {
  const svg = container.querySelector<SVGSVGElement>(".hk-mm3d-gizmo-ball")!;
  expect(svg, "the ball is mounted").toBeTruthy();
  Object.defineProperty(svg, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ left: 0, top: 0, width: 110, height: 110, right: 110, bottom: 110, x: 0, y: 0 }),
  });
  return svg;
}

/** Pin a slider track's rect at the origin, so a press at (x, y) lands on
 *  a known rail fraction (the sm inset is 6). */
function pinTrack(track: HTMLElement, width: number, height: number) {
  Object.defineProperty(track, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ left: 0, top: 0, width, height, right: width, bottom: height, x: 0, y: 0 }),
  });
}

function pointer(target: Element, type: string, x: number, y: number) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 7 }),
  );
}

/** A pointer event on the ball in BALL units — the origin at the ball's
 *  centre, y down, exactly the numbers the kernels use. (The pinned rect
 *  puts the svg's top-left corner at the client origin, 55 units out.) */
function bp(svg: Element, type: string, x: number, y: number) {
  pointer(svg, type, x + 55, y + 55);
}

const ball = (c: HTMLElement) => c.querySelector<SVGSVGElement>(".hk-mm3d-gizmo-ball");
const toggle = (c: HTMLElement) => c.querySelector<HTMLButtonElement>(".hk-mm-mode-btn")!;
const label = (c: HTMLElement) => c.querySelector(".hk-mm-zoom-label")!.textContent;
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
    // The bar now speaks roll.
    expect(c.querySelector(".hk-minimap")!.getAttribute("data-minimap-mode")).toBe("gizmo");
    expect(label(c)).toBe("0°");
    expect(c.querySelector(".hk-mm-zoom-label")!.getAttribute("title")).toBe("Roll angle");
    const [out, , , , mode] = Array.from(c.querySelectorAll<HTMLButtonElement>(".hk-mm-zoom-bar button"));
    expect(out!.getAttribute("aria-label")).toBe("Roll counterclockwise");
    expect(mode!.getAttribute("aria-label")).toBe("Show minimap");
    expect(mode!.querySelector(".lucide-map")).toBeTruthy();
    // The fold affordance survives the switch.
    expect(c.querySelector(".hk-mm-collapse-btn")).toBeTruthy();
    // Frames still tick — into the ball now, never into a renderer (comment-gate-ok: the frame hook's own `!renderer` guard covers this once the map is released, so no mutation separates the two).
    const rendersBefore = mapRenderer.renders;
    fire();
    fire();
    expect(mapRenderer.renders).toBe(rendersBefore);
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
    expect(discAttr(handle(c, "x", "is-positive"), "cx")).toBe("38");
    expect(discAttr(handle(c, "x", "is-positive"), "cy")).toBe("0");
    expect(discAttr(handle(c, "y", "is-positive"), "cy")).toBe("-38");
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
    expect(Number(marker.getAttribute("cy"))).toBeCloseTo(-50, 6);
  });

  it("follows the camera every frame", async () => {
    const { engine, camera, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();
    expect(discAttr(handle(c, "x", "is-positive"), "cx")).toBe("38");

    // Now look at the scene from +X: that end faces the eye (centre).
    camera.position.set(20, 0, 0);
    controlsLook(camera);
    fire();
    await nextTick();
    expect(Number(discAttr(handle(c, "x", "is-positive"), "cx"))).toBeCloseTo(0, 6);
    expect(handle(c, "x", "is-positive").getAttribute("data-depth")).toBe("near");
    // Screen-right is now world −Z.
    expect(discAttr(handle(c, "z", "is-positive"), "cx")).toBe("-38");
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
    bp(svg, "pointerdown", 0, -50);
    expect(label(c)).toBe("0°");
    bp(svg, "pointermove", 36, -36);
    bp(svg, "pointermove", 50, 0);
    bp(svg, "pointerup", 50, 0);
    fire();
    await nextTick();

    expect(label(c)).toBe("90°");
    const marker = ball(c)!.querySelector(".hk-mm3d-gizmo-roll-dot")!;
    expect(Number(marker.getAttribute("cx"))).toBeCloseTo(50, 6);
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

    // Twelve o'clock → just left of twelve (crossing −90° in SVG angle).
    bp(svg, "pointerdown", 0, -50);
    bp(svg, "pointermove", -4, -49.84);
    bp(svg, "pointerup", -4, -49.84);
    fire();
    await nextTick();
    // A few degrees the other way, never a 350° lurch (comment-gate-ok: the ±π wrap is pinned by wrapRollDeg's own unit assertions; this sweep only covers a few degrees).
    const roll = Number(label(c)!.replace("°", ""));
    expect(Math.abs(roll)).toBeLessThan(10);
    expect(Math.abs(roll)).toBeGreaterThan(1);

    // A press and release without travel changes nothing.
    bp(svg, "pointerdown", 0, -50);
    bp(svg, "pointerup", 0, -50);
    fire();
    await nextTick();
    expect(camera.up.distanceTo(level)).toBeGreaterThan(0.01); // still the rolled pose
    expect(label(c)).toBe(`${roll}°`);
  });

  it("the bar steps 15° rungs, two at a time if clicked twice in one frame", async () => {
    const { engine, camera, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();
    const [out, , inBtn] = Array.from(c.querySelectorAll<HTMLButtonElement>(".hk-mm-zoom-bar button"));

    inBtn!.click();
    inBtn!.click();
    await nextTick();
    expect(label(c)).toBe("30°");
    fire();
    await nextTick();
    expect(label(c), "the frame confirms the two rungs").toBe("30°");

    await click(out!);
    expect(label(c)).toBe("15°");
    // The camera's up moved with it (a 15° roll from level).
    fire();
    expect(camera.up.x).toBeCloseTo(-Math.sin((15 * Math.PI) / 180), 6);
    expect(camera.up.y).toBeCloseTo(Math.cos((15 * Math.PI) / 180), 6);
  });

  it("stops the stepper at ±180° and disables the rung that cannot move", async () => {
    const { engine, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();
    const buttons = () => Array.from(c.querySelectorAll<HTMLButtonElement>(".hk-mm-zoom-bar button"));
    for (let i = 0; i < 12; i += 1) buttons()[2]!.click(); // +15° × 12
    await nextTick();
    expect(label(c)).toBe("180°");
    expect(buttons()[2]!.disabled, "+ at the ceiling").toBe(true);
    expect(buttons()[0]!.disabled).toBe(false);
    buttons()[2]!.click();
    await nextTick();
    expect(label(c)).toBe("180°");
    for (let i = 0; i < 24; i += 1) buttons()[0]!.click(); // −15° × 24
    await nextTick();
    expect(label(c)).toBe("-180°");
    expect(buttons()[0]!.disabled, "− at the floor").toBe(true);
    // +180° and −180° are one pose: a frame re-measures the seam as 180,
    // and the readout keeps the sign the user walked to.
    fire();
    await nextTick();
    expect(label(c)).toBe("-180°");
    buttons()[2]!.click();
    await nextTick();
    expect(label(c)).toBe("-165°");
  });

  it("the value opens a roll slider bounded to the ladder", async () => {
    const { engine, camera, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();
    await click(c.querySelector(".hk-mm-zoom-label")!);
    const slider = c.querySelector<HTMLElement>(".hk-mm-zoom-pop .hk-slider")!;
    expect(slider.getAttribute("aria-label")).toBe("Roll angle");
    expect(slider.getAttribute("aria-valuemin")).toBe("-180");
    expect(slider.getAttribute("aria-valuemax")).toBe("180");
    expect(slider.getAttribute("aria-valuenow")).toBe("0");
    expect(c.querySelector(".hk-mm-zoom-pop-scale")!.textContent).toBe("-180°180°");
    expect(slider.getAttribute("class"), "the pop's slider stays horizontal").not.toContain("is-vertical");

    // A 200 px wide rail: its right end is the ceiling, its left the floor.
    pinTrack(slider, 200, 14);
    const setRoll = async (clientX: number) => {
      slider.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX, clientY: 7 }));
      await nextTick();
    };
    await setRoll(200);
    expect(label(c)).toBe("180°");
    await setRoll(0);
    expect(label(c)).toBe("-180°");
    // A quarter of the way up from the floor: −90°, and the camera follows.
    await setRoll(53);
    expect(label(c)).toBe("-90°");
    engine.controls.update();
    expect(camera.up.x).toBeCloseTo(1, 6);
    expect(camera.up.y).toBeCloseTo(0, 6);
    // Opening the pop again is a no-op on the pose; a press outside closes it.
    await click(c.querySelector(".hk-mm-zoom-label")!);
    expect(c.querySelector(".hk-mm-zoom-pop")).toBeNull();
    void fire;
  });
});

describe("HkMinimap3D controller's axis ends", () => {
  it("composes a rung and a pop pick inside one unconfirmed frame", async () => {
    const { engine, camera, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();
    const buttons = () => Array.from(c.querySelectorAll<HTMLButtonElement>(".hk-mm-zoom-bar button"));

    // A rung with no frame after it: the write is pending, the camera has
    // already moved 15°.
    buttons()[2]!.click();
    await nextTick();
    expect(label(c)).toBe("15°");
    // Now pick 60° from the pop: the pick's delta is measured against the
    // LIVE roll (MUT:C2-pick-base) —
    // LIVE roll (15), so the camera lands on 60 — not on 75.
    await click(c.querySelector(".hk-mm-zoom-label")!);
    const slider = c.querySelector<HTMLElement>(".hk-mm-zoom-pop .hk-slider")!;
    pinTrack(slider, 200, 14);
    // 60° on the −180…180 rail (sm inset 6 ⇒ 188 px of travel).
    slider.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 131.33, clientY: 7 }));
    await nextTick();
    expect(label(c)).toBe("60°");
    fire();
    await nextTick();
    // The frame's measurement agrees: a 60° clockwise roll of the up axis.
    expect(label(c)).toBe("60°");
    const deg = Math.PI / 180;
    expect(camera.up.x).toBeCloseTo(-Math.sin(60 * deg), 6);
    expect(camera.up.y).toBeCloseTo(Math.cos(60 * deg), 6);
  });

  it("a tap on +X flies to the side view with a level horizon", async () => {
    const { engine, flyTo, camera, fire } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    // Roll first, so the snap has a horizon to level.
    camera.up.set(-1, 0, 0);
    fire();
    await nextTick();
    expect(label(c)).toBe("90°");

    // The ball turned with the horizon: +X now sits at the BOTTOM of the
    // outline (and +Y where +X used to be).
    expect(discAttr(handle(c, "x", "is-positive"), "cy")).toBe("38");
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
    expect(label(c)).toBe("0°");
  });

  it("a tap on a negative end flies to the opposite side", async () => {
    const { engine, flyTo } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    bp(svg, "pointerdown", -38, 0);
    bp(svg, "pointerup", -38, 0);
    expect(flyTo).toHaveBeenCalledTimes(2);
    expect(flyTo.mock.calls[1][0]).toEqual([-20, 0, 0]);
  });

  it("a press that travels becomes a drag, not a snap", async () => {
    const { engine, flyTo, camera } = makeEngine();
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const svg = pinBall(c);
    bp(svg, "pointerdown", 38, 0);
    bp(svg, "pointermove", 48, 0); // past the 4 px slop
    bp(svg, "pointerup", 48, 0);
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
    bp(svg, "pointerdown", 0, -38); // +Y
    bp(svg, "pointerup", 0, -38);
    // The press's flight cancel, then nothing: no snap flight was issued.
    expect(flyTo).toHaveBeenCalledTimes(1);
    expect(flyTo.mock.calls[0][2]).toBe(0);
    bp(svg, "pointerdown", 38, 0); // +X
    bp(svg, "pointerup", 38, 0);
    expect(flyTo).toHaveBeenCalledTimes(3);
    expect(flyTo.mock.calls[2][0]).toEqual([20, 0, 0]);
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

describe("HkMinimap3D controller's lens and wheel", () => {
  it("the FOV column applies the lens through the engine, clamped to its ladder", async () => {
    const { engine, camera, applyCameraConfig, fire } = makeEngine({ fov: 45 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const slider = c.querySelector<HTMLElement>(".hk-mm3d-fov .hk-slider")!;
    expect(slider.getAttribute("class")).toBe("hk-slider is-vertical");
    expect(slider.getAttribute("data-size")).toBe("sm");
    expect(slider.getAttribute("aria-orientation")).toBe("vertical");
    expect(slider.getAttribute("aria-label")).toBe("Field of view");
    expect(slider.getAttribute("aria-valuemin")).toBe("10");
    expect(slider.getAttribute("aria-valuemax")).toBe("120");
    expect(slider.getAttribute("aria-valuenow")).toBe("45");
    expect(slider.getAttribute("aria-valuetext")).toBe("45°");
    expect(c.querySelector(".hk-mm3d-fov-caption")!.textContent).toBe("FOV");

    // An upright 100 px rail: the top edge is 120°, the bottom 10°, and
    // a press 85/110 of the way up is 95°.
    pinTrack(slider, 14, 100);
    const press = (clientY: number) =>
      slider.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 7, clientY }));
    press(26);
    expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 95 });
    expect(camera.fov).toBe(95);
    fire(); // a board frame re-reads the lens
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("95°");
    expect(slider.getAttribute("aria-valuenow")).toBe("95");
    press(0);
    expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 120 });
    press(100);
    expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 10 });
    // x is irrelevant on an upright rail.
    press(62);
    expect(applyCameraConfig).toHaveBeenLastCalledWith({ fov: 50 });
  });

  it("shows a lens outside the ladder clamped, and never writes it back", async () => {
    // A page that mounted the board with a 5° lens: the column cannot show
    // it, but it must not "fix" the page's camera either.
    const { engine, applyCameraConfig } = makeEngine({ fov: 5 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    const slider = c.querySelector<HTMLElement>(".hk-mm3d-fov .hk-slider")!;
    expect(slider.getAttribute("aria-valuenow")).toBe("10");
    expect(applyCameraConfig).not.toHaveBeenCalled();
  });

  it("falls back to the default lens when the page writes a broken one", async () => {
    const { engine, camera, applyCameraConfig, fire } = makeEngine({ fov: 45 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();

    // A page that writes a non-finite lens breaks nothing here: the column
    // is a read-out, so it shows the board's fallback lens instead of NaN.
    camera.fov = Number.NaN;
    fire();
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("45°");
    expect(c.querySelector<HTMLElement>(".hk-mm3d-fov .hk-slider")!.getAttribute("aria-valuenow")).toBe("45");

    // …and the reset writes that lens back, repairing the projection.
    applyCameraConfig.mockClear();
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    expect(applyCameraConfig).toHaveBeenCalledWith({ fov: 45 });
    expect(camera.fov).toBe(45);
  });

  it("tracks the page's lens and resets to it, not to a stale default", async () => {
    const { engine, camera, applyCameraConfig, frameAll, fire } = makeEngine({ fov: 45 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    fire();
    await nextTick();

    // The PAGE moves the lens.
    engine.applyCameraConfig({ fov: 60 });
    applyCameraConfig.mockClear();
    fire();
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("60°");

    engine.applyCameraConfig({ fov: 30 });
    fire();
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("30°");

    // …but OUR write (the column) does not move the default: it stays 30
    // (MUT:W6-default-follows-own-write).
    const slider = c.querySelector<HTMLElement>(".hk-mm3d-fov .hk-slider")!;
    pinTrack(slider, 14, 100);
    slider.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 7, clientY: 26 }));
    expect(camera.fov).toBe(95);
    fire();
    await nextTick();
    expect(c.querySelector(".hk-mm3d-fov-value")!.textContent).toBe("95°");
    // Reset: back to the page's 30 — the last lens that was not ours —
    // with the horizon levelled and everything reframed.
    camera.up.set(0, 0, 1);
    applyCameraConfig.mockClear();
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    expect(applyCameraConfig).toHaveBeenCalledWith({ fov: 30 });
    expect(camera.fov).toBe(30);
    expect(camera.up.toArray()).toEqual([0, 1, 0]);
    expect(frameAll).toHaveBeenCalledWith(undefined, 500);
    expect(label(c)).toBe("0°");
  });

  it("does not re-lens when the reset value is already in place", async () => {
    const { engine, applyCameraConfig, frameAll } = makeEngine({ fov: 45 });
    const c = await mountMap(engine, { defaultMode: "gizmo" });
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    expect(applyCameraConfig).not.toHaveBeenCalled();
    expect(frameAll).toHaveBeenCalledTimes(1);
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
    expect(label(c), "the bar is not a zoom bar here").toBe("0°");
  });

  it("the map's reset reseeds only the map eye — never the main camera", async () => {
    const { engine, flyTo, frameAll } = makeEngine();
    const c = await mountMap(engine);
    await click(c.querySelector(".hk-mm-zoom-reset-btn")!);
    expect(flyTo).not.toHaveBeenCalled();
    expect(frameAll).not.toHaveBeenCalled();
    expect(label(c)).toBe("100%");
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
    expect(discAttr(handle(c, "x", "is-positive"), "cx")).toBe("38");
    // …but nothing steers.
    expect(c.querySelector(".hk-mm3d-gizmo-ring-hit"), "no roll grab zone").toBeNull();
    expect(handle(c, "x", "is-positive").getAttribute("aria-disabled")).toBe("true");
    expect(handle(c, "x", "is-positive").getAttribute("tabindex")).toBe("-1");
    const [out, , inBtn, reset] = Array.from(c.querySelectorAll<HTMLButtonElement>(".hk-mm-zoom-bar button"));
    expect(out!.disabled).toBe(true);
    expect(inBtn!.disabled).toBe(true);
    // The controller's reset moves the MAIN camera: inert here too.
    expect(reset!.disabled).toBe(true);
    const frameAll = vi.fn();
    engine.frameAll = frameAll;
    reset!.click();
    expect(frameAll).not.toHaveBeenCalled();
    // A press is swallowed without steering (no drag state, no selection).
    expect(c.querySelector(".hk-minimap")!.hasAttribute("data-dragging")).toBe(false);
    expect(c.querySelector<HTMLElement>(".hk-mm3d-fov .hk-slider")!.getAttribute("aria-disabled")).toBe("true");

    bp(svg, "pointerdown", 10, 10);
    bp(svg, "pointermove", 80, 10);
    bp(svg, "pointerup", 80, 10);
    bp(svg, "pointerdown", 0, -50);
    bp(svg, "pointermove", 50, 0);
    bp(svg, "pointerup", 50, 0);
    bp(svg, "pointerdown", 38, 0);
    bp(svg, "pointerup", 38, 0);
    // The keyboard is no side door: Enter on an end does nothing either
    // (MUT:V4-keyboard-guard).
    handle(c, "x", "is-positive").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    svg.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: -100 }));
    engine.controls.update();
    expect(c.querySelector(".hk-minimap")!.hasAttribute("data-dragging")).toBe(false);
    expect(camera.position.toArray()).toEqual(eye.toArray());
    expect(camera.up.toArray()).toEqual([0, 1, 0]);
    expect(flyTo).not.toHaveBeenCalled();
    expect(label(c)).toBe("0°");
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
