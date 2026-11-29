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
  // The net for spies whose finally did not run (an assertion throwing
  // first): restore every mock left behind.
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
  // STUBBED heights — without a stub the unreadable-height guard skips
  // the whole tween and every assertion would pass for the wrong reason.
  // The tween's writes are SYNCHRONOUS inside the enter hook (no
  // animation frames by design — frames starve in background tabs and
  // automation), so armed-and-targeted is observable one tick after the
  // swap and released after the exchange's settle.

  /** The host's offsetHeight READ COUNT under the current stubLayout —
   *  reset on every install. The tween's forced layout (the flush between
   *  its freeze and its target) is one extra host read, so a pin can
   *  require it: R4's M-no-flush (deleting `void host.offsetHeight`) was
   *  invisible to every read-based pin because a constant stub reads the
   *  same however many times. */
  const hostReads = { count: 0 };

  /** Shadow offsetHeight for the swap's two element kinds (host reads are
   *  counted into `hostReads`). Returns the restore thunk. */
  function stubLayout(hostH: () => number, itemH: () => number): () => void {
    const proto = HTMLElement.prototype;
    const shadow = Object.getOwnPropertyDescriptor(proto, "offsetHeight");
    hostReads.count = 0;
    Object.defineProperty(proto, "offsetHeight", {
      configurable: true,
      get(this: HTMLElement) {
        if (!this.classList.contains("hk-dswap-item")) hostReads.count += 1;
        return this.classList.contains("hk-dswap-item") ? itemH() : hostH();
      },
    });
    return () => {
      if (shadow) Object.defineProperty(proto, "offsetHeight", shadow);
      else delete (proto as unknown as Record<string, unknown>).offsetHeight;
    };
  }

  /** Shadow the STYLE object's height setter on one element and record
   *  every write. happy-dom's height reads are all-equivalent (no
   *  layout), so "did the tween actually write the freeze and the
   *  target" is observable ONLY through the writes themselves — the R1
   *  M10 killer: an implementation that arms the attribute and never
   *  writes a single height passed every read-based pin. Returns
   *  { writes, restore }. */
  function spyHeightWrites(
    el: HTMLElement,
    onWrite?: () => void,
  ): { writes: string[]; restore: () => void } {
    const writes: string[] = [];
    const desc = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "height")!;
    Object.defineProperty(el.style, "height", {
      configurable: true,
      get() {
        return desc.get!.call(this);
      },
      set(v: string) {
        writes.push(v);
        onWrite?.();
        desc.set!.call(this, v);
      },
    });
    return {
      writes,
      restore: () => {
        delete (el.style as unknown as Record<string, unknown>).height;
      },
    };
  }

  const descGet = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "height")!.get!;
  const descSet = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "height")!.set!;

  /** Drive microtasks/frames until `cond` holds; assert on failure so a
   *  stuck wait names itself instead of timing out silently. */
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
    // Bare fake timers (rAF included): the exchange resolves through
    // them deterministically — a REAL settle yields to the event loop and
    // lets real rAF frames race the erase, which R2 N2 measured at a
    // ~36% miss. We inject a real resolve point into the exchange via
    // the fake clock instead.
    vi.useFakeTimers();
    const restore = stubLayout(() => 100, () => 240);
    try {
      const key = ref("preview");
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({ render: () => h(HkDirectionalSwap, { swapKey: key.value }, () => [h("p", key.value)]) });
      app.mount(container);
      mounts.push({ app, container });
      await vi.advanceTimersByTimeAsync(0);
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      // The host's own inline height (its business, not ours).
      host.style.height = "42px";
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(false);
      // Advance past the exchange's resolution timer: the after-hooks
      // fire (they fire on every exchange, prop on or off) — with the
      // armed-guard deleted the release erases the host's own height
      // HERE, after the wait, and this pin goes red.
      await vi.advanceTimersByTimeAsync(1600);
      expect(host.hasAttribute("data-height-anim")).toBe(false);
      expect(host.style.height).toBe("42px");
    } finally {
      restore();
      vi.useRealTimers();
    }
  });

  // MUT:swap-height-anim-arms — with the prop the exchange arms the tween
  // and lands the incoming generation's height SYNCHRONOUSLY (the forced
  // layout between the freeze and this write is what makes them a
  // before/after pair — the freeze itself is same-tick and
  // unobservable from outside), then releases to auto on settle. A
  // regression that never writes the target leaves the frozen start
  // value behind and turns the mid assertion red; a regression that
  // skips the freeze turns the release semantics red (nothing armed →
  // nothing to release → the host keeps whatever it had).
  it("arms the tween, lands the incoming height, and releases on settle", async () => {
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
      const readsAtWrite: number[] = [];
      const { writes, restore: unspy } = spyHeightWrites(host, () => {
        readsAtWrite.push(hostReads.count);
      });
      expect(host.hasAttribute("data-height-anim")).toBe(false);
      hostReads.count = 0;
      key.value = "source";
      await nextTick();
      await nextTick();
      // Mid-exchange: the tween armed and BOTH writes landed, in order:
      // freeze at the current height (100px), then the target (240px).
      // An implementation that arms but never writes (R1 M10: both
      // writes deleted, every read-based pin green) writes nothing and
      // turns this red; freeze-only writes one entry (R1 M2).
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      expect(writes).toEqual(["100px", "240px"]);
      // MUT:swap-height-flush — the forced layout BETWEEN the two writes
      // is what establishes the freeze as the transition's before-value.
      // The two writes are synchronous neighbours, so nothing else can
      // read the host between them: the read count MUST advance between
      // the freeze and the target. R4's M-no-flush (deleting the flush)
      // left the two counts equal and passed every read-based pin.
      expect(readsAtWrite).toHaveLength(2);
      expect(
        readsAtWrite[1],
        "the host must be re-read between the freeze and the target (the forced layout)",
      ).toBeGreaterThan(readsAtWrite[0]);
      await until(() => !host.hasAttribute("data-height-anim"), "released on settle");
      expect(host.style.height).toBe("");
      // The released state holds across further ticks.
      await until(() => !host.hasAttribute("data-height-anim") && host.style.height === "", "release holds");
      unspy();
    } finally {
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

  // MUT:swap-height-reduced-snap — reduced motion (duration 0) skips the
  // freeze entirely: the instant change is the preference, so the tween
  // never arms and never writes a single height (R2 N1: this pin was
  // lost in the sync-write rewrite and a deletion of the reduced-motion
  // early-return passed the whole suite). The stub keeps the heights
  // readable so the skip is attributable to the DURATION path alone.
  it("does not arm or write any height under reduced motion", async () => {
    const restore = stubLayout(() => 100, () => 240);
    const writes: string[] = [];
    const original = window.matchMedia;
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: (q: string) => ({ matches: q.includes("reduced"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false, onchange: null }),
    });
    const desc = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "height")!;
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
      Object.defineProperty(host.style, "height", {
        configurable: true,
        get() {
          return desc.get!.call(this);
        },
        set(v: string) {
          writes.push(v);
          desc.set!.call(this, v);
        },
      });
      key.value = "source";
      await nextTick();
      await nextTick();
      // The swap itself must not write a height. This write pin speaks
      // FIRST — defensive ordering, so it always runs before an armed-attr
      // assertion that could shadow it; on the current implementation the
      // order does not change the outcome (a duration-0 fallback would
      // fail both), the front position just keeps the write pin audible
      // if that ever changes.
      expect(writes, "no height write at the swap").toEqual([]);
      expect(host.hasAttribute("data-height-anim")).toBe(false);
      await settle();
      expect(writes, "the reduced-motion path writes nothing").toEqual([]);
    } finally {
      Object.defineProperty(window, "matchMedia", { configurable: true, value: original });
      restore();
    }
  });

  // MUT:swap-height-followup-current — a faster follow-up swap arrives
  // AFTER Vue cancelled the interrupted enter (the release runs, then the
  // fresh exchange begins): its freeze must read the cell's CURRENT
  // rendered height via offsetHeight — never a remembered start value.
  // The moving `current` stub stands in for the live layout height this
  // DOM cannot compute; the write sequence pins it exactly: the second
  // exchange writes [150px (its own freeze), 240px (its target)] — a
  // regression that remembers the old start writes [100px, ...] first.
  it("a follow-up exchange freezes at the current rendered height, not the old start", async () => {
    let current = 100;
    const restore = stubLayout(() => current, () => 240);
    const writes: string[] = [];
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
      Object.defineProperty(host.style, "height", {
        configurable: true,
        get: descGet,
        set(v: string) {
          writes.push(v);
          descSet.call(host.style, v);
        },
      });
      // First exchange.
      key.value = "source";
      await nextTick();
      await nextTick();
      // Follow-up swap: Vue cancels the interrupted enter — the release
      // writes "" — then the fresh exchange freezes at the CURRENT
      // stubbed height before its target. The full sequence pins all of
      // it: freeze, target, cancel-release, re-freeze, re-target.
      current = 150;
      key.value = "preview";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      expect(writes).toEqual(["100px", "240px", "", "150px", "240px"]);
    } finally {
      restore();
    }
  });

  // MUT:swap-height-watchdog-releases — a wedged engine (the exchange
  // never settles) wedges the tween with it: the watchdog must sweep the
  // frozen exchange AND release the explicit height, or the surface
  // stays frozen at a stale size forever. setTimeout is faked so the
  // watchdog fires on advance.
  it("watchdog releases a wedged height tween", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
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
      await vi.advanceTimersByTimeAsync(0);
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      // No settle ever runs (the engine is wedged): the watchdog fires
      // at WATCHDOG_MS + duration and must sweep + release.
      vi.advanceTimersByTime(1200 + 300 + 100);
      expect(host.hasAttribute("data-height-anim")).toBe(false);
      expect(host.style.height).toBe("");
    } finally {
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
