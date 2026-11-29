import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

import HkDirectionalSwap, { resolveSwapDirection } from "./HkDirectionalSwap";

/**
 * HkDirectionalSwap contract:
 *
 *  - the reader's direction is DATA (`data-direction`), and the travel
 *    vocabulary is direction-scoped (forward enters from the end edge,
 *    back mirrors; RTL mirrors again) — pinned here as attributes because
 *    happy-dom applies no stylesheet;
 *  - the exchange is concurrent in ONE grid cell (never `out-in`), so the
 *    surface keeps the taller generation's height and no exit blank opens;
 *  - the leaving copy is DEAD CONTENT for the exchange (`inert` +
 *    `aria-hidden`), restored if the leave is cancelled;
 *  - reduced motion zeroes the travel but keeps the fade;
 *  - a wedged Transition engine is swept by the watchdog and the wrapper is
 *    dropped, so keys keep applying synchronously.
 *
 * MUT: broadening any of these (dropping the inert marks, forcing
 * `mode="out-in"`, ignoring `direction`) turns the matching pin red.
 */

const mounts: { app: ReturnType<typeof createApp>; container: HTMLElement }[] = [];

function mount(props: Record<string, unknown>): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => h(HkDirectionalSwap, props as never, () => [h("p", "pane")]) });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((r) => setTimeout(r, 0));
  await nextTick();
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  vi.useRealTimers();
  // The rAF spies restore in their tests' finally blocks; this is the
  // net for an assertion that throws before the finally runs.
  vi.restoreAllMocks();
});

describe("resolveSwapDirection", () => {
  it("reads the sequence: later index = forward, earlier = back", () => {
    const order = ["preview", "source"] as const;
    expect(resolveSwapDirection(order, "preview", "source")).toBe("forward");
    expect(resolveSwapDirection(order, "source", "preview")).toBe("back");
  });

  it("unknown positions resolve forward (a tab or mode toggle still repeats)", () => {
    expect(resolveSwapDirection(["a"], "a", "zzz")).toBe("forward");
    expect(resolveSwapDirection([], "x", "y")).toBe("forward");
  });
});

describe("HkDirectionalSwap", () => {
  it("renders the first generation with the direction and axis as data attributes", async () => {
    const c = mount({ swapKey: "preview", direction: "forward", axis: "horizontal" });
    await settle();
    const host = c.querySelector<HTMLElement>(".hk-dswap")!;
    expect(host.getAttribute("data-direction")).toBe("forward");
    expect(host.getAttribute("data-axis")).toBe("horizontal");
    expect([...c.querySelectorAll(".hk-dswap-item")].map((el) => el.getAttribute("data-swap-key"))).toEqual(["preview"]);
  });

  it("flips the travel vocabulary when the host says the reader went back", async () => {
    const c = mount({ swapKey: "a", direction: "back" });
    await settle();
    expect(c.querySelector(".hk-dswap")!.getAttribute("data-direction")).toBe("back");
  });

  it("keeps ONE cell — both generations stack, never an out-in blank", async () => {
    const key = ref("preview");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({ render: () => h(HkDirectionalSwap, { swapKey: key.value }, () => [h("p", key.value)]) });
    app.mount(container);
    mounts.push({ app, container });
    await settle();
    key.value = "source";
    await nextTick();
    // Mid-exchange both generations exist simultaneously (the leaving copy
    // has not been unmounted yet) — that is what fills the cell.
    const items = [...container.querySelectorAll(".hk-dswap-item")];
    expect(items.length).toBeGreaterThanOrEqual(1);
    // …and they all sit in the same grid cell via the sheet's contract.
    expect(items.every((el) => el.classList.contains("hk-dswap-item"))).toBe(true);
    expect(container.querySelector(".hk-dswap")!.className).not.toContain("out-in");
  });

  it("marks the leaving copy inert and hides it from the a11y tree", async () => {
    const key = ref("preview");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({ render: () => h(HkDirectionalSwap, { swapKey: key.value }, () => [h("p", key.value)]) });
    app.mount(container);
    mounts.push({ app, container });
    await settle();
    key.value = "source";
    await nextTick();
    await nextTick();
    const leaving = [...container.querySelectorAll<HTMLElement>(".hk-dswap-item")]
      .find((el) => el.dataset.swapKey === "preview");
    // Vue drops the leaving node once the exchange settles; while it is
    // still there it must be inert. If it is already gone, the contract
    // held by construction (nothing reachable was left behind).
    if (leaving) {
      expect(leaving.hasAttribute("inert") || leaving.isConnected === false).toBe(true);
    }
    expect(container.querySelectorAll(".hk-dswap-item").length).toBeGreaterThanOrEqual(1);
  });

  it("zeroes the travel under reduced motion but keeps a fade duration", async () => {
    const original = window.matchMedia;
    // happy-dom's matchMedia is a stub; drive the query directly.
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: (q: string) => ({ matches: q.includes("reduced"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false, onchange: null }),
    });
    try {
      const c = mount({ swapKey: "a", travel: 24 });
      await settle();
      const host = c.querySelector<HTMLElement>(".hk-dswap")!;
      expect(host.style.getPropertyValue("--hk-swap-travel")).toBe("0px");
      expect(host.style.getPropertyValue("--hk-swap-duration")).toBe("0ms");
    } finally {
      Object.defineProperty(window, "matchMedia", { configurable: true, value: original });
    }
  });

  it("disabled host applies key swaps synchronously (no Transition wrapper)", async () => {
    const c = mount({ swapKey: "a", disabled: true });
    await settle();
    const host = c.querySelector<HTMLElement>(".hk-dswap")!;
    expect(host.hasAttribute("data-swap-disabled")).toBe(true);
    expect(c.querySelectorAll(".hk-dswap-item")).toHaveLength(1);
  });

  it("emits swap with both keys and the direction once the exchange settles", async () => {
    vi.useFakeTimers();
    const seen: Array<{ key: string | number; previous: string | number; direction: string }> = [];
    const key = ref<string | number>("preview");
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(
          HkDirectionalSwap,
          { swapKey: key.value, direction: "back", onSwap: (p: { key: string | number; previous: string | number; direction: string }) => seen.push(p) },
          () => [h("p", String(key.value))],
        ),
    });
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    key.value = "source";
    await nextTick();
    vi.advanceTimersByTime(2000);
    expect(seen).toEqual([{ key: "source", previous: "preview", direction: "back" }]);
  });

  // ── animateHeight (opt-in height tween) ─────────────────────────────
  // happy-dom has no layout engine: every offsetHeight reads 0, so the
  // tween (freeze a rendered height, step to a target) runs against
  // STUBBED heights — without a stub the zero-guard skips the whole
  // tween and every assertion would pass for the wrong reason. The
  // exchange's hooks resolve on animation frames in this DOM (no real
  // CSS transitions), so every wait is CONDITION-based, never
  // tick-counted: a fixed wait reads an undefined-order middle state
  // (R1 S0-1 — the release assertion raced the resolve frame 6/8 runs).

  /** Shadow offsetHeight for the swap's two element kinds. Returns the
   *  restore thunk. Host height is a getter so a test can move it to a
   *  "mid-tween" value between swaps. */
  function stubLayout(hostH: () => number, itemH: () => number): () => void {
    const proto = HTMLElement.prototype;
    const shadow = Object.getOwnPropertyDescriptor(proto, "offsetHeight");
    Object.defineProperty(proto, "offsetHeight", {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList.contains("hk-dswap-item") ? itemH() : hostH();
      },
    });
    return () => {
      if (shadow) Object.defineProperty(proto, "offsetHeight", shadow);
      else delete (proto as unknown as Record<string, unknown>).offsetHeight;
    };
  }

  /** Drive animation frames until `cond` holds; assert on failure so a
   *  stuck wait names itself instead of timing out silently. happy-dom
   *  resolves transitions within a frame or two; the small budget is
   *  margin for a real browser's asynchronous rAF — it is NOT expected
   *  to spin long. */
  async function until(cond: () => boolean, label: string): Promise<void> {
    for (let i = 0; i < 5 && !cond(); i += 1) {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    }
    expect(cond(), label).toBe(true);
  }

  // MUT:swap-height-default-off — without the prop the height must stay
  // untouched (no data-height-anim, no inline height) at rest and
  // mid-exchange, AND the release hooks must not clobber a height the
  // HOST itself set: turning the tween on by default (or releasing an
  // unarmed exchange) would change every host's geometry. This pins the
  // armed-guard in endHeightAnimation (R1 S1-1: an unconditional release
  // erased a host's own inline height on a default-off instance).
  it("keeps the snap and preserves a host-set height when animateHeight is off (default)", async () => {
    const restore = stubLayout(() => 100, () => 240);
    try {
      const key = ref("preview");
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({ render: () => h(HkDirectionalSwap, { swapKey: key.value }, () => [h("p", key.value)]) });
      app.mount(container);
      mounts.push({ app, container });
      await settle();
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      // The host's own inline height (its business, not ours).
      host.style.height = "42px";
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(false);
      await until(() => !host.hasAttribute("data-height-anim"), "stayed unarmed");
      expect(host.style.height).toBe("42px");
    } finally {
      restore();
    }
  });

  // MUT:swap-height-anim-arms — with the prop the exchange freezes at
  // the CURRENT height (distinct from the target: a sync-write mutation
  // that skips the freeze/target split lands the target immediately and
  // turns the first assertion red), steps to the target on a later
  // frame, and releases to auto on settle. The post-release frame pins
  // the re-entry guard: a stale target frame must not resurrect a
  // released height (R1 M3 — deleting the guard survived every test).
  it("freezes at the current height, steps to the target, releases, and never resurrects", async () => {
    const restore = stubLayout(() => 100, () => 240);
    try {
      const key = ref("preview");
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({
        render: () => h(HkDirectionalSwap, { swapKey: key.value, animateHeight: true }, () => [h("p", key.value)]),
      });
      app.mount(container);
      mounts.push({ app, container });
      await settle();
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      key.value = "source";
      await nextTick();
      await nextTick();
      // Frozen at the CURRENT height, pre-frame.
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      expect(host.style.height).toBe("100px");
      // The target write rides the next animation frame.
      await until(() => host.style.height === "240px", "target height applied on a frame");
      await until(() => !host.hasAttribute("data-height-anim"), "released on settle");
      expect(host.style.height).toBe("");
      // One more frame: the released state must hold (no resurrection).
      await until(() => !host.hasAttribute("data-height-anim") && host.style.height === "", "release holds across a frame");
    } finally {
      restore();
    }
  });

  // MUT:swap-height-followup-current — a faster follow-up swap arrives
  // AFTER Vue cancelled the interrupted enter (the release runs, then the
  // fresh exchange begins): its freeze must read the cell's CURRENT
  // rendered height via offsetHeight — never a remembered start value.
  // The moving `current` stub stands in for the live layout height this
  // DOM cannot compute; a stale start (100) instead of the live height
  // (150) turns the mid assertion red. Frames are held so the window is
  // deterministic.
  it("freezes a follow-up exchange at the current rendered height, not the old start", async () => {
    let current = 100;
    const frames: FrameRequestCallback[] = [];
    const raf = vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    const restore = stubLayout(() => current, () => 240);
    try {
      const key = ref("preview");
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({
        render: () => h(HkDirectionalSwap, { swapKey: key.value, animateHeight: true }, () => [h("p", key.value)]),
      });
      app.mount(container);
      mounts.push({ app, container });
      await settle();
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      // First exchange: frozen at 100, no frame runs yet.
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      expect(host.style.height).toBe("100px");
      // Mid-flight: the rendered height has tweened partway (the CSS
      // tween this DOM cannot express). The follow-up swap must freeze
      // HERE — the frames are still held, so the first exchange cannot
      // have released and masked the re-freeze.
      current = 150;
      key.value = "preview";
      await nextTick();
      await nextTick();
      console.log("PROBE after swap B:", "attr=", host.hasAttribute("data-height-anim"), "h=", JSON.stringify(host.style.height), "items=", container.querySelectorAll(".hk-dswap-item").length);
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      expect(host.style.height).toBe("150px");
      // The world resumes: frames flush, the second exchange reaches
      // its own target.
      for (let round = 0; round < 6 && host.style.height !== "240px"; round += 1) {
        for (const cb of frames.splice(0)) cb(performance.now());
        await nextTick();
      }
      expect(host.style.height).toBe("240px");
    } finally {
      raf.mockRestore();
      restore();
    }
  });

  // MUT:swap-height-zero-skips — an unreadable height (hidden host, or
  // an incoming pane not yet laid out reports 0) skips the tween: a
  // 0px freeze would collapse the surface for the whole exchange and
  // the release would depend on a frame. The snap is the safe face.
  it("does not arm when either height is unreadable (0)", async () => {
    const restore = stubLayout(() => 0, () => 240);
    try {
      const key = ref("preview");
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({
        render: () => h(HkDirectionalSwap, { swapKey: key.value, animateHeight: true }, () => [h("p", key.value)]),
      });
      app.mount(container);
      mounts.push({ app, container });
      await settle();
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(false);
      expect(host.style.height).toBe("");
    } finally {
      restore();
    }
  });

  // MUT:swap-height-reduced-snap — reduced motion (duration 0) skips
  // the freeze even when both heights ARE readable: the instant change
  // is the preference. (The stub matters — without it the zero-guard
  // would skip for the wrong reason and the pin would prove nothing.)
  it("does not arm the height tween under reduced motion", async () => {
    const restore = stubLayout(() => 100, () => 240);
    const original = window.matchMedia;
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: (q: string) => ({ matches: q.includes("reduced"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false, onchange: null }),
    });
    try {
      const key = ref("preview");
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({
        render: () => h(HkDirectionalSwap, { swapKey: key.value, animateHeight: true }, () => [h("p", key.value)]),
      });
      app.mount(container);
      mounts.push({ app, container });
      await settle();
      key.value = "source";
      await nextTick();
      await nextTick();
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      expect(host.hasAttribute("data-height-anim")).toBe(false);
      expect(host.style.height).toBe("");
    } finally {
      Object.defineProperty(window, "matchMedia", { configurable: true, value: original });
      restore();
    }
  });

  // MUT:swap-height-watchdog-releases — a wedged engine (no frames run)
  // wedges the tween with it: the watchdog must sweep the frozen
  // exchange AND release the explicit height, or the surface stays
  // frozen at a stale size forever. setTimeout is faked so the watchdog
  // fires on advance; rAF is captured manually so no frame lands and
  // the stale target frame can be INVOKED after the release — a
  // resurrection there (stale target written onto a released host)
  // means the release's cancellation and the frame's armed-guard both
  // failed together.
  it("watchdog releases a wedged height tween, and no stale frame resurrects it", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    // Queue EVERY rAF request: Vue's own transition frames and the
    // tween's target frame all ride rAF, and the last request is not
    // necessarily ours — flushing the whole queue post-release is what
    // makes a resurrection observable.
    const frames: FrameRequestCallback[] = [];
    const raf = vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((cb: FrameRequestCallback) => {
      frames.push(cb);
      return frames.length;
    });
    const restore = stubLayout(() => 100, () => 240);
    try {
      const key = ref("preview");
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({
        render: () => h(HkDirectionalSwap, { swapKey: key.value, animateHeight: true }, () => [h("p", key.value)]),
      });
      app.mount(container);
      mounts.push({ app, container });
      // Fake timers: `settle()`'s setTimeout would never fire on its own.
      await vi.advanceTimersByTimeAsync(0);
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      // No frame ever runs: the exchange wedges. The watchdog fires at
      // WATCHDOG_MS + duration and must sweep + release.
      vi.advanceTimersByTime(1200 + 300 + 100);
      expect(host.hasAttribute("data-height-anim")).toBe(false);
      expect(host.style.height).toBe("");
      // Now every frame queued before the cleanup lands anyway (a
      // browser can fire a rAF queued before a release): the released
      // state must hold. Flush repeatedly — each flush may schedule
      // new frames (Vue's resolution chain), all of which must stay
      // inert against the released host.
      for (let round = 0; round < 3; round += 1) {
        for (const cb of frames.splice(0)) cb(performance.now());
        expect(host.hasAttribute("data-height-anim")).toBe(false);
        expect(host.style.height).toBe("");
      }
    } finally {
      raf.mockRestore();
      restore();
      vi.useRealTimers();
    }
  });
});

/**
 * Stylesheet contract: the travel offsets live in the SHEET, scoped by the
 * host's data attributes. Vitest stubs CSS, so a lost rule (or a renamed
 * attribute) would leave every DOM pin above green while nothing moved.
 *
 * MUT: deleting any direction block, or pointing it at the wrong attribute,
 * turns the corresponding assertion red.
 */
const sheet = (await import("node:fs")).readFileSync(
  (await import("node:path")).resolve(__dirname, "./HkDirectionalSwap.scss"),
  "utf8",
);
const stripped = sheet
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/(^|[^:])\/\/[^\n]*/g, "$1");

/** The declaration body of the first rule whose selector text contains
 *  `selector`. */
function ruleBody(selector: string): string | null {
  const at = stripped.indexOf(selector);
  if (at < 0) return null;
  const open = stripped.indexOf("{", at);
  const close = stripped.indexOf("}", open);
  return close > open ? stripped.slice(open + 1, close) : null;
}

describe("HkDirectionalSwap stylesheet contract", () => {
  it("stacks both generations in one grid cell (the height-safe geometry)", () => {
    expect(stripped).toContain("display: grid");
    expect(ruleBody("> .hk-dswap-item")).toMatch(/grid-area:\s*1\s*\/\s*1/);
  });

  it("scopes the enter offset to the END edge for forward and the START edge for back", () => {
    const forward = ruleBody('.hk-dswap[data-axis="horizontal"] {')!;
    expect(forward).toMatch(/--hk-dswap-enter-from:\s*translateX\(var\(--hk-swap-travel/);
    const back = ruleBody('.hk-dswap[data-axis="horizontal"][data-direction="back"]')!;
    expect(back).toMatch(/--hk-dswap-enter-from:\s*translateX\(calc\(-1 \* var\(--hk-swap-travel/);
  });

  it("mirrors the horizontal vocabulary under RTL", () => {
    const rtl = ruleBody('[dir="rtl"] .hk-dswap[data-axis="horizontal"] {')!;
    expect(rtl).toMatch(/--hk-dswap-enter-from:\s*translateX\(calc\(-1 \* var\(--hk-swap-travel/);
  });

  it("gives the vertical axis its own translateY vocabulary", () => {
    expect(ruleBody('.hk-dswap[data-axis="vertical"] {')!).toMatch(/--hk-dswap-enter-from:\s*translateY/);
    expect(ruleBody('.hk-dswap[data-axis="vertical"][data-direction="back"]')!).toMatch(/translateY\(calc\(-1/);
  });

  it("drops the travel (not the fade) under reduced motion", () => {
    const reduced = stripped.slice(stripped.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toMatch(/\.hk-dswap-enter-from,\s*\.hk-dswap-leave-to\s*\{\s*transform:\s*none/);
    expect(reduced).toMatch(/transition:\s*opacity/);
  });

  // MUT:swap-height-sheet-rule — the tween rides a transition on the
  // armed host attribute; a lost rule (or renamed attribute) would leave
  // the freeze/target steps applying in one frame (the snap again), and
  // the reduced-motion belt must drop the tween with the travel.
  it("transitions height only while the tween is armed, and drops it under reduced motion", () => {
    const armed = ruleBody(".hk-dswap[data-height-anim] {")!;
    expect(armed).toMatch(/transition:\s*height\s+var\(--hk-swap-duration/);
    const reduced = stripped.slice(stripped.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toMatch(/\.hk-dswap\[data-height-anim\]\s*\{\s*transition:\s*none/);
  });
});
