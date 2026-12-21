/* HkMinimap3D behaviour: the fake WebGL surface captures which camera the
 * map renders with; three's real scene/camera math sits underneath, so a
 * drag must MOVE the map eye around the main camera and the zoom bar must
 * scale the fit radius. */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";
import * as THREE from "three";

const H = vi.hoisted(() => {
  class FakeWebGLRenderer {
    static instances: FakeWebGLRenderer[] = [];
    renders: Array<{ scene: unknown; camera: THREE.PerspectiveCamera }> = [];
    disposed = false;
    readonly domElement: HTMLCanvasElement;
    constructor(opts: { canvas: HTMLCanvasElement }) {
      this.domElement = opts.canvas;
      FakeWebGLRenderer.instances.push(this);
    }
    setPixelRatio(): void {}
    setSize(): void {}
    setClearColor(): void {}
    forceContextLoss(): void { this.disposed = true; }
    render(scene: unknown, camera: THREE.PerspectiveCamera): void {
      // A real renderer maintains world matrices every pass.
      (scene as THREE.Scene).updateMatrixWorld(true);
      camera.updateMatrixWorld();
      this.renders.push({ scene, camera });
    }
    dispose(): void { this.disposed = true; }
  }
  return { FakeWebGLRenderer };
});

vi.mock("three", async (importOriginal) => {
  const actual = await importOriginal<typeof import("three")>();
  return { ...actual, WebGLRenderer: H.FakeWebGLRenderer };
});

import HkMinimap3D from "./HkMinimap3D";
import { BOARD3D_HELPERS_LAYER, type Board3DEngine } from "./HkBoard3D";
import { orbitDelta, sphericalPosition } from "../utils/scene3d";
import { fakeAs } from "../test-utils/fakes";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

interface FakeEngineOpts {
  objects?: Map<string, { object: THREE.Object3D; content?: boolean }>;
}

function fakeEngine(opts: FakeEngineOpts = {}): {
  engine: Board3DEngine;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  firePostRender: () => void;
} {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 4000);
  camera.position.set(20, 12, 24);
  camera.lookAt(0, 0, 0);
  const target = new THREE.Vector3(0, 0, 0);
  let postRender: (() => void) | null = null;
  const engine = {
    scene,
    camera,
    // `update()` is part of the Minimap3DControls contract the reset
    // leans on (it applies the write and paints a demand-rendered host).
    controls: fakeAs<Board3DEngine["controls"]>({ target, update: () => false }),
    renderer: {} as Board3DEngine["renderer"],
    addTick: () => () => {},
    addPostRender: (fn: () => void) => {
      postRender = fn;
      return () => { postRender = null; };
    },
    setObject: () => {},
    objects: () => (opts.objects ?? new Map()) as never,
    flyTo: () => {},
    frameAll: () => {},
    projectToScreen: () => ({ x: 0, y: 0, visible: true }),
    onTheme: () => () => {},
  };
  return {
    engine: fakeAs<Board3DEngine>(engine),
    scene,
    camera,
    firePostRender: () => postRender?.(),
  };
}

function mountMap(engine: Board3DEngine, extra: Record<string, unknown> = {}) {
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
  return { app, container };
}

beforeEach(() => {
  H.FakeWebGLRenderer.instances = [];
});

afterEach(() => {
  for (const m of mounts.splice(0)) {
    m.app.unmount();
    m.container.remove();
  }
});

describe("HkMinimap3D", () => {
  it("renders the same scene from its own camera, with helpers on the helpers layer", async () => {
    const { engine, scene, firePostRender } = fakeEngine();
    mountMap(engine);
    await nextTick();
    firePostRender();

    const renderer = H.FakeWebGLRenderer.instances[0];
    expect(renderer.renders.length).toBe(1);
    expect(renderer.renders[0].scene).toBe(scene);
    const mapCam = renderer.renders[0].camera;
    expect(mapCam).not.toBe(engine.camera);
    // The map camera sees the helper layer; the main camera does not.
    expect(mapCam.layers.test(new THREE.Layers())).toBe(true);
    const helpersMask = 1 << BOARD3D_HELPERS_LAYER;
    expect(mapCam.layers.mask & helpersMask).toBe(helpersMask);
    expect(engine.camera.layers.mask & helpersMask).toBe(0);
    // Helpers actually joined the scene (glyph group + view-plane frame).
    const helperChildren = scene.children.filter(
      (c) => (c.layers.mask & helpersMask) !== 0,
    );
    expect(helperChildren.length).toBeGreaterThanOrEqual(2);
  });

  it("spawns markers for registered content and follows their world positions", async () => {
    const body = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6), new THREE.MeshBasicMaterial());
    body.position.set(7, 0, -4);
    const objects = new Map([["node-1", { object: body }]]);
    const { engine, scene, firePostRender } = fakeEngine({ objects: objects as never });
    mountMap(engine);
    await nextTick();
    firePostRender();

    const marker = scene.children.find((c) => c.userData.mm3dId === "node-1");
    expect(marker).toBeDefined();
    expect(marker!.position.x).toBeCloseTo(7, 5);
    expect(marker!.position.z).toBeCloseTo(-4, 5);

    body.position.set(-3, 1, 9);
    firePostRender();
    expect(marker!.position.x).toBeCloseTo(-3, 5);
    expect(marker!.position.z).toBeCloseTo(9, 5);
  });

  it("dragging orbits the map eye on the sphere centred on the main camera", async () => {
    const { engine, camera, firePostRender } = fakeEngine();
    const { container } = mountMap(engine);
    await nextTick();
    firePostRender();
    const renderer = H.FakeWebGLRenderer.instances[0];
    const mapCam = renderer.renders[0].camera;
    const before = mapCam.position.clone();

    const root = container.querySelector(".hk-minimap3d")!;
    root.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 80, clientY: 55 }));
    root.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: 120, clientY: 40 }));
    firePostRender();

    const after = mapCam.position.clone();
    expect(after.equals(before)).toBe(false);
    // Still on the sphere: distance to the main camera is the fit radius.
    const dBefore = before.distanceTo(camera.position);
    const dAfter = after.distanceTo(camera.position);
    expect(dAfter).toBeCloseTo(dBefore, 3);

    // And the eye keeps LOOKING AT the main camera: its forward axis
    // points straight at it.
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(mapCam.quaternion);
    const toCam = camera.position.clone().sub(after).normalize();
    expect(forward.dot(toCam)).toBeGreaterThan(0.999);

    root.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, clientX: 120, clientY: 40 }));
  });

  it("drag deltas follow the shared spherical math", async () => {
    const { engine, camera, firePostRender } = fakeEngine();
    const { container } = mountMap(engine);
    await nextTick();
    firePostRender();
    const mapCam = H.FakeWebGLRenderer.instances[0].renders[0].camera;

    const root = container.querySelector(".hk-minimap3d")!;
    root.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 80, clientY: 55 }));
    root.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: 96, clientY: 55 }));
    firePostRender();

    // Recompute the expected pose: seed from the first render, drag +16px.
    const radius = mapCam.position.distanceTo(camera.position);
    // theta0 comes from the camera azimuth; the drag adds orbitDelta.
    const off = camera.position.clone().sub(new THREE.Vector3(0, 0, 0));
    const theta0 = Math.atan2(off.x, off.z);
    const phi0 = Math.acos(Math.min(1, Math.max(-1, off.y / off.length())));
    const next = orbitDelta(theta0, phi0, 16, 0);
    const expected = sphericalPosition(
      [camera.position.x, camera.position.y, camera.position.z],
      next.theta,
      next.phi,
      radius,
    );
    expect(mapCam.position.x).toBeCloseTo(expected[0], 3);
    expect(mapCam.position.y).toBeCloseTo(expected[1], 3);
    expect(mapCam.position.z).toBeCloseTo(expected[2], 3);
    root.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, clientX: 96, clientY: 55 }));
  });

  it("the zoom bar steps 15% rungs clamped to [50, 250], reset reseeds to 100%", async () => {
    const { engine } = fakeEngine();
    const { container } = mountMap(engine);
    await nextTick();

    const label = () => container.querySelector(".hk-mm-zoom-label")!.textContent;
    // The ± pair flanks the centred percent label; the start seat holds the
    // controls (reset, mode) — user ruling 2026-12-21.
    const btns = container.querySelectorAll<HTMLButtonElement>(".hk-mm-bar-center .hk-mm-zoom-btn");
    const [minus, plus] = [btns[0], btns[1]];
    const reset = container.querySelector<HTMLButtonElement>(".hk-mm-zoom-reset-btn")!;

    expect(label()).toBe("100%");
    plus.click();
    await nextTick();
    expect(label()).toBe("115%");
    minus.click();
    minus.click();
    await nextTick();
    expect(label()).toBe("85%");
    for (let i = 0; i < 20; i++) minus.click();
    await nextTick();
    expect(label()).toBe("50%");
    expect(minus.disabled).toBe(true);
    reset.click();
    await nextTick();
    expect(label()).toBe("100%");
  });

  it("wheel over the map steps the zoom too", async () => {
    const { engine } = fakeEngine();
    const { container } = mountMap(engine);
    await nextTick();
    const label = () => container.querySelector(".hk-mm-zoom-label")!.textContent;
    const canvas = container.querySelector("canvas")!;
    canvas.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: -100 }));
    await nextTick();
    expect(label()).toBe("115%");
    canvas.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: 100 }));
    await nextTick();
    expect(label()).toBe("100%");
  });

  it("a higher zoom pulls the map eye closer to the main camera", async () => {
    const { engine, camera, firePostRender } = fakeEngine();
    const { container } = mountMap(engine);
    await nextTick();
    firePostRender();
    const mapCam = H.FakeWebGLRenderer.instances[0].renders[0].camera;
    const d100 = mapCam.position.distanceTo(camera.position);

    const btns = container.querySelectorAll<HTMLButtonElement>(".hk-mm-bar-center .hk-mm-zoom-btn");
    btns[1].click(); // 115%
    await nextTick();
    firePostRender();
    const d115 = mapCam.position.distanceTo(camera.position);
    expect(d115).toBeLessThan(d100);
    expect(d115 / d100).toBeCloseTo(100 / 115, 2);
  });

  it("throttles its auto-refit to the 300 ms window", async () => {
    const { engine, camera, firePostRender } = fakeEngine();
    mountMap(engine);
    await nextTick();
    // First frame refits (the window is open from mount).
    firePostRender();
    const mapCam = H.FakeWebGLRenderer.instances[0].renders[0].camera;
    const r0 = mapCam.position.distanceTo(camera.position);

    // Move the main camera OUT and fire again well inside the window:
    // the map eye radius (a function of the fit radius while throttled)
    // must not follow yet.
    camera.position.set(400, 300, 500);
    firePostRender();
    expect(mapCam.position.distanceTo(camera.position)).toBeCloseTo(r0, 6);

    // Past the window it does follow.
    const realNow = performance.now();
    const spy = vi.spyOn(performance, "now").mockReturnValue(realNow + 400);
    try {
      firePostRender();
    } finally {
      spy.mockRestore();
    }
    expect(mapCam.position.distanceTo(camera.position)).not.toBeCloseTo(r0, 6);
  });

  it("disposes its renderer and strips helpers on unmount", async () => {
    // Registered content matters here: the marker meshes are a separate
    // branch of the teardown and only exist once objects() is non-empty.
    const objects = new Map([
      ["a", { object: new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial()) }],
      ["b", { object: new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial()) }],
    ]);
    const { engine, scene, firePostRender } = fakeEngine({ objects: objects as never });
    mountMap(engine);
    await nextTick();
    // Markers are spawned during the post-render pass — fire it so the
    // teardown actually has marker meshes to strip.
    firePostRender();
    expect(scene.children.length).toBeGreaterThan(0);
    const helpersMask = 1 << BOARD3D_HELPERS_LAYER;
    expect(scene.children.some((c) => (c.layers.mask & helpersMask) !== 0)).toBe(true);

    const m = mounts.splice(0)[0];
    m.app.unmount();
    m.container.remove();
    expect(H.FakeWebGLRenderer.instances[0].disposed).toBe(true);
    expect(scene.children.some((c) => (c.layers.mask & helpersMask) !== 0)).toBe(false);
    // No marker survivors: the map must leave the scene exactly as it
    // found it (this is what a hide/show toggle would leak otherwise).
    expect(scene.children.length).toBe(0);
  });

  it("disposes the camera glyph's own geometries and materials on unmount", async () => {
    const { engine } = fakeEngine();
    mountMap(engine);
    await nextTick();
    // The glyph is a group (cone + octahedron); count what the map built
    // on the helpers layer and assert every one of them is disposed.
    const helpersMask = 1 << BOARD3D_HELPERS_LAYER;
    const built: Array<{ dispose: () => void }> = [];
    const builtMats: Array<{ dispose: () => void }> = [];
    const seenGeo = new Set<unknown>();
    const seenMat = new Set<unknown>();
    for (const child of engine.scene.children) {
      if ((child.layers.mask & helpersMask) === 0) continue;
      child.traverse((obj: THREE.Object3D) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
          seenGeo.add(mesh.geometry);
          built.push(mesh.geometry);
        }
        const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (mat && !seenMat.has(mat)) {
          seenMat.add(mat);
          builtMats.push(mat);
        }
      });
    }
    expect(built.length).toBeGreaterThan(1); // cone + octahedron + frame
    const spies = [...built, ...builtMats].map((r) => vi.spyOn(r, "dispose"));

    const m = mounts.splice(0)[0];
    m.app.unmount();
    m.container.remove();
    for (const spy of spies) expect(spy).toHaveBeenCalled();
  });
});

describe("HkMinimap3D zoomControls (2026-12-18: a 3D consumer hides the bar)", () => {
  // The percentage is the MAP camera's auto-fit radius, not the main view's
  // zoom, so on a perspective 3D scene it never moves however much the user
  // dollies the main camera (user ruling: hide it). The wheel is NOT part of
  // this — it already dollies the main camera and is untouched. The reset
  // button is NOT part of the hidden triple either (user ruling 2026-12-20):
  // it is a control, lives in the start seat and stays with mode + collapse.
  const barButtons = (container: HTMLElement) =>
    [...container.querySelectorAll<HTMLElement>(".hk-mm-zoom-bar button")];
  /** The name a button answers to: its aria-label, else its title (the
   *  percent / roll-angle label carries only a title). */
  const nameOf = (b: Element): string | null =>
    b.getAttribute("aria-label") ?? b.getAttribute("title");

  it("MUT:zoom-controls-default — the bar seats reset+mode | [− percent +] | collapse by default", async () => {
    const { engine } = fakeEngine();
    const { container } = mountMap(engine);
    await nextTick();
    const bar = container.querySelector(".hk-mm-zoom-bar")!;
    // Three seats in DOM order (user ruling 2026-12-21): the reset first
    // with the mode toggle beside it at the start, the ± zoom pair flanking
    // the percent label as one centred cluster, the collapse (hide) toggle
    // at the end. The CSS pins each to its grid column in HkMinimap.scss.
    expect(Array.from(bar.children).map((el) => el.className)).toEqual([
      "hk-mm-bar-start",
      "hk-mm-bar-center",
      "hk-mm-bar-end",
    ]);
    expect(Array.from(container.querySelector(".hk-mm-bar-start")!.children).map(nameOf)).toEqual([
      "Reset view",
      "Show view controller",
    ]);
    expect(Array.from(container.querySelector(".hk-mm-bar-center")!.children).map(nameOf)).toEqual([
      "Zoom out",
      "Zoom level",
      "Zoom in",
    ]);
    // Default mount is not collapsible: the end seat exists, empty.
    expect(Array.from(container.querySelector(".hk-mm-bar-end")!.children).map(nameOf)).toEqual([]);
    expect(container.querySelector(".hk-mm-zoom-label"), "the percentage label").toBeTruthy();
    expect(container.querySelector(".hk-mm-zoom-reset-btn"), "the reset button").toBeTruthy();
    expect(barButtons(container).length).toBeGreaterThanOrEqual(4);
  });

  it("MUT:zoom-controls-off — zoomControls=false hides the − / value / + triple, keeps reset + mode + collapse", async () => {
    const { engine } = fakeEngine();
    const { container } = mountMap(engine, { zoomControls: false, collapsible: true });
    await nextTick();
    expect(container.querySelector(".hk-mm-zoom-label"), "no percentage label").toBeNull();
    expect(container.querySelector(".hk-mm-bar-center"), "no zoom cluster").toBeNull();
    expect(container.querySelector(".hk-mm-zoom-reset-btn"), "the reset button stays").toBeTruthy();
    // MUT:collapse-end-seat — the hide toggle sits in the end seat only when
    // collapsible (user ruling 2026-12-21); a collapse button in the start
    // seat reddens this, and a stray button beside it always will.
    const endBtns = Array.from(
      container.querySelector(".hk-mm-bar-end")!.querySelectorAll("button"),
    ).map((b) => b.className);
    expect(endBtns, "collapse alone in the end seat").toEqual(["hk-mm-zoom-btn hk-mm-collapse-btn"]);
    // No ZoomOut / ZoomIn icon buttons either: the only buttons left in the
    // bar are the reset, the mode toggle and the collapse button.
    const classes = barButtons(container).map((b) => b.className);
    expect(classes.some((c) => c.includes("hk-mm-zoom-reset-btn")), "reset button stays").toBe(true);
    expect(classes.some((c) => c.includes("hk-mm-mode-btn")), "mode toggle stays").toBe(true);
    expect(classes.some((c) => c.includes("hk-mm-collapse-btn")), "collapse button stays").toBe(true);
    expect(classes.length, "only reset + mode + collapse remain").toBe(3);
  });

  it("MUT:zoom-controls-gizmo — the controller's bar is reset + mode + collapse, the roll lives on its arc", async () => {
    const { engine } = fakeEngine();
    const { container } = mountMap(engine, { zoomControls: false, defaultMode: "gizmo", collapsible: true });
    await nextTick();
    // The roll triple retired with the roll arc (user ruling 2026-12-20):
    // the controller's bar is now the SAME shape as the map's with
    // zoomControls=false — reset, mode toggle then collapse — so the two
    // modes' bars (and card heights) match. The roll read-out is the arc.
    const labels = barButtons(container).map(nameOf);
    expect(labels, "reset + mode + collapse, each by name").toEqual([
      "Reset view",
      "Show minimap",
      "Hide minimap",
    ]);
    const roll = container.querySelector<HTMLElement>(".hk-mm3d-roll")!;
    expect(roll.getAttribute("role")).toBe("slider");
    expect(roll.getAttribute("aria-label")).toBe("Roll");
    expect(container.querySelector(".hk-mm3d-roll-value")!.textContent).toBe("0°");
  });
});

describe("HkMinimap3D collapse affordance (ported from the 2D minimap)", () => {
  it("mounts folded with defaultCollapsed: map-icon button, no GL surface", async () => {
    const { engine, firePostRender } = fakeEngine();
    const { container } = mountMap(engine, { collapsible: true, defaultCollapsed: true });
    await nextTick();
    firePostRender();

    expect(container.querySelector(".hk-minimap--collapsed"), "folded button renders").toBeTruthy();
    expect(container.querySelector(".hk-minimap3d-canvas"), "no canvas while folded").toBeNull();
    // No GL surface was ever built for a folded-at-mount map.
    expect(H.FakeWebGLRenderer.instances).toHaveLength(0);
  });

  it("expands on the folded button and lazily inits the renderer", async () => {
    const { engine, firePostRender } = fakeEngine();
    const { container } = mountMap(engine, { collapsible: true, defaultCollapsed: true });
    await nextTick();

    const fold = container.querySelector<HTMLButtonElement>(".hk-minimap--collapsed");
    expect(fold).toBeTruthy();
    fold!.click();
    await nextTick();
    await nextTick();

    expect(container.querySelector(".hk-minimap3d-canvas"), "canvas mounts on expand").toBeTruthy();
    expect(container.querySelector(".hk-minimap--collapsed")).toBeNull();
    // The lazy init built the renderer; frames flow again.
    expect(H.FakeWebGLRenderer.instances).toHaveLength(1);
    firePostRender();
    expect(H.FakeWebGLRenderer.instances[0].renders.length).toBe(1);
    // The zoom bar carries the minimize affordance once expanded.
    expect(container.querySelector(".hk-mm-collapse-btn")).toBeTruthy();
  });

  it("collapsible adds the minimize button; clicking folds the card", async () => {
    const { engine, firePostRender } = fakeEngine();
    const { container } = mountMap(engine, { collapsible: true });
    await nextTick();

    expect(container.querySelector(".hk-minimap3d-canvas")).toBeTruthy();
    const minimize = container.querySelector<HTMLButtonElement>(".hk-mm-collapse-btn");
    expect(minimize, "minimize button rides the zoom bar").toBeTruthy();
    minimize!.click();
    await nextTick();

    expect(container.querySelector(".hk-minimap--collapsed")).toBeTruthy();
    expect(container.querySelector(".hk-minimap3d-canvas")).toBeNull();
    // A folded map renders no frames even though the board keeps ticking.
    const renderer = H.FakeWebGLRenderer.instances[0];
    const before = renderer.renders.length;
    firePostRender();
    firePostRender();
    expect(renderer.renders.length).toBe(before);
  });

  it("stays expanded by default (board pages keep the standing card)", async () => {
    const { engine } = fakeEngine();
    const { container } = mountMap(engine);
    await nextTick();
    expect(container.querySelector(".hk-minimap3d-canvas")).toBeTruthy();
    expect(container.querySelector(".hk-mm-collapse-btn")).toBeNull();
    expect(container.querySelector(".hk-minimap--collapsed")).toBeNull();
  });
});
describe("HkMinimap3D reopen cycle (the canvas element is rebuilt by v-if)", () => {
  it("re-binds the renderer to the LIVE canvas; helpers never duplicate", async () => {
    const { engine, scene, firePostRender } = fakeEngine();
    const { container } = mountMap(engine, { collapsible: true });
    await nextTick();
    firePostRender();
    expect(H.FakeWebGLRenderer.instances).toHaveLength(1);

    const helpersOnLayer = () =>
      scene.children.filter((c) => (c.layers.mask & (1 << BOARD3D_HELPERS_LAYER)) !== 0).length;
    expect(helpersOnLayer()).toBe(2); // glyph group + view-plane frame

    // fold -> unfold: Vue rebuilds the canvas element; the renderer must
    // follow it or the reopened map paints into the detached element.
    container.querySelector<HTMLButtonElement>(".hk-mm-collapse-btn")!.click();
    await nextTick();
    container.querySelector<HTMLButtonElement>(".hk-minimap--collapsed")!.click();
    await nextTick();
    await nextTick();

    const canvasNow = container.querySelector<HTMLCanvasElement>(".hk-minimap3d-canvas");
    expect(canvasNow, "canvas is back").toBeTruthy();
    const latest = H.FakeWebGLRenderer.instances.at(-1)!;
    expect(latest.domElement).toBe(canvasNow);
    expect(helpersOnLayer()).toBe(2); // rebuilt, NOT duplicated
    firePostRender();
    expect(latest.renders.length).toBe(1);

    // a second cycle stays correct
    container.querySelector<HTMLButtonElement>(".hk-mm-collapse-btn")!.click();
    await nextTick();
    container.querySelector<HTMLButtonElement>(".hk-minimap--collapsed")!.click();
    await nextTick();
    await nextTick();
    const canvas2 = container.querySelector<HTMLCanvasElement>(".hk-minimap3d-canvas");
    expect(H.FakeWebGLRenderer.instances.at(-1)!.domElement).toBe(canvas2);
    expect(helpersOnLayer()).toBe(2);
  });
});
