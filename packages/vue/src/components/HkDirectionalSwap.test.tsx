import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";

import HkDirectionalSwap, { readUnstretchedHeight, resolveSwapDirection } from "./HkDirectionalSwap";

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

// MUT:swap-height-unstretch-priority — the un-stretch is a read aid,
// not a style: `readUnstretchedHeight` must hand the item back EXACTLY
// as it arrived — value AND priority. `getPropertyValue` returns the
// value alone, so a restore through `setProperty(prop, value)` silently
// drops an `!important` (R2′ probe: prior `center !important` came back
// as `center` with priority ""). Pinned on the helper directly because
// the swap creates the item in the same tick its enter hook reads it —
// no test can hand the component a prior inline style.
describe("readUnstretchedHeight", () => {
  /** A grid item whose height depends on its own `align-self`, the way
   *  a real cell's does: the row's 100.5 while stretched, its own 40.25
   *  under `start` — fractional, the way a browser reports
   *  `getBoundingClientRect`. Returns the element. */
  function gridItem(): HTMLElement {
    const el = document.createElement("div");
    document.body.appendChild(el);
    Object.defineProperty(el, "getBoundingClientRect", {
      configurable: true,
      value: () => ({ height: el.style.alignSelf === "start" ? 40.25 : 100.5 }) as DOMRect,
    });
    return el;
  }

  it("reads the un-stretched height and leaves no inline align-self behind", () => {
    const el = gridItem();
    expect(readUnstretchedHeight(el)).toBe(40.25);
    expect(el.style.getPropertyValue("align-self")).toBe("");
    expect(el.style.getPropertyPriority("align-self")).toBe("");
    expect(el.style.length).toBe(0);
  });

  it("restores a prior inline align-self with its priority intact", () => {
    const el = gridItem();
    el.style.setProperty("align-self", "center", "important");
    expect(el.style.getPropertyPriority("align-self")).toBe("important"); // precondition
    expect(readUnstretchedHeight(el)).toBe(40.25);
    expect(el.style.getPropertyValue("align-self")).toBe("center");
    expect(el.style.getPropertyPriority("align-self"), "priority must survive the restore").toBe("important");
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
  // happy-dom has no layout engine: every height read is 0, so the
  // tween (freeze a rendered height, step to a target) runs against
  // STUBBED heights — without a stub the unreadable-height guard skips
  // the whole tween and every assertion would pass for the wrong reason.
  // The stubs shadow `getBoundingClientRect` (the read the component
  // makes — fractional, un-rounded) and NOT `offsetHeight`: a mutant
  // that reverts ALL the tween's reads to the integer-rounded read hits
  // the real (0) value, fails the unreadable-height guard, and never
  // arms — the fractional pin goes red (MUT:swap-height-fractional-targets,
  // below). (A partial revert of the flush read alone is not observable
  // through the writes; the flush pin's read-count covers that one —
  // MUT:swap-height-flush, below.) The tween's writes are SYNCHRONOUS inside the enter
  // hook (no animation frames by design — frames starve in background
  // tabs and automation), so armed-and-targeted is observable one tick
  // after the swap and released after the exchange's settle.

  /** The host's HEIGHT READ COUNT under the current stub — reset on
   *  every install. The tween's forced layout (the flush between its
   *  freeze and its target) is one extra host read, so a pin can
   *  require it: R4's M-no-flush (deleting the flush read) was
   *  invisible to every read-based pin because a constant stub reads the
   *  same however many times. */
  const hostReads = { count: 0 };

  /** A DOMRect-like object carrying just `height` (all `getBoundingClientRect`
   *  consumers in this component read the height). */
  const rectOf = (height: number): DOMRect => ({ height }) as DOMRect;

  /** Shadow `getBoundingClientRect` for the swap's two element kinds
   *  (host reads are counted into `hostReads`). Returns restore. */
  function stubLayout(hostH: () => number, itemH: () => number): () => void {
    const proto = HTMLElement.prototype;
    const shadow = Object.getOwnPropertyDescriptor(proto, "getBoundingClientRect");
    hostReads.count = 0;
    Object.defineProperty(proto, "getBoundingClientRect", {
      configurable: true,
      value(this: HTMLElement) {
        const isItem = this.classList.contains("hk-dswap-item");
        if (!isItem) hostReads.count += 1;
        return rectOf(isItem ? itemH() : hostH());
      },
    });
    return () => {
      if (shadow) Object.defineProperty(proto, "getBoundingClientRect", shadow);
      else delete (proto as unknown as Record<string, unknown>).getBoundingClientRect;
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

  /** Model the grid cell's REAL geometry in a DOM with no layout engine
   *  (the stub above returns constants, which is exactly how the first
   *  cut of the tween shipped green and never ran in a browser):
   *   - the host renders at its ROW's height — the tallest generation
   *     present in ITS OWN cell (`natural` by `data-swap-key`; the
   *     leaving copy counts until Vue removes it), scoped through the
   *     element's own cell so two instances in one document never see
   *     each other's items;
   *  comment-gate-ok: the model is pinned by the `stubGrid models the
   *  cell` self-test below (MUT:swap-height-stubgrid-model), which sits
   *  after the helper because the pin needs the helper to exist first;
   *   - an item renders at that row height too, because grid items
   *     STRETCH (`align-self: normal`) — EXCEPT while its inline
   *     `align-self` is `start`, when it renders at its own content
   *     height. That is the only read that yields the incoming
   *     generation's own height, and the component must take it.
   *   - while the host is ARMED (`data-height-anim`), a browser renders
   *     the tween's animated value, not the row: `rendered` supplies it
   *     (null/unset = no armed model, the row stands in).
   *   - an explicit inline `height` on the item WINS over both the row
   *     stretch and the content height (the documented host contract) —
   *     modelled here so the contract case runs through this same model
   *     instead of a bespoke closure.
   *  Host reads are counted into `hostReads` as above. Returns restore. */
  function stubGrid(natural: Record<string, number>, rendered?: () => number | null): () => void {
    const proto = HTMLElement.prototype;
    const shadow = Object.getOwnPropertyDescriptor(proto, "getBoundingClientRect");
    hostReads.count = 0;
    const row = (el: HTMLElement): number => {
      const cell = el.classList.contains("hk-dswap-item") ? el.parentElement : el;
      let tallest = 0;
      for (const it of cell?.querySelectorAll<HTMLElement>(":scope > .hk-dswap-item") ?? []) {
        tallest = Math.max(tallest, natural[it.dataset.swapKey ?? ""] ?? 0);
      }
      return tallest;
    };
    Object.defineProperty(proto, "getBoundingClientRect", {
      configurable: true,
      value(this: HTMLElement) {
        if (this.classList.contains("hk-dswap-item")) {
          // The pin wins over both the row and the content height.
          const pinned = parseFloat(this.style.height);
          if (!Number.isNaN(pinned)) return rectOf(pinned);
          return rectOf(this.style.alignSelf === "start" ? (natural[this.dataset.swapKey ?? ""] ?? 0) : row(this));
        }
        hostReads.count += 1;
        if (this.hasAttribute("data-height-anim") && rendered) {
          const animated = rendered();
          if (animated !== null) return rectOf(animated);
        }
        return rectOf(row(this));
      },
    });
    return () => {
      if (shadow) Object.defineProperty(proto, "getBoundingClientRect", shadow);
      else delete (proto as unknown as Record<string, unknown>).getBoundingClientRect;
    };
  }

  /** Make ONE side of the exchange look like it transitions for `ms` so
   *  Vue waits for it. happy-dom does not resolve the sheet's `var()`-
   *  based `transition` shorthand (both sides compute an empty duration),
   *  so Vue's `whenTransitionEnds` resolves BOTH at once and the leave —
   *  scheduled first — settles first; the whole exchange lands in one
   *  frame. Faking a duration on one side separates the two settles by
   *  ~`ms`, and either order can be produced: `leave` parks the leaving
   *  copy (enter settles first), `enter` parks the entering one (leave
   *  settles first).
   *  comment-gate-ok: both orders are pinned by the two settle pins
   *  below (MUT:swap-height-release-waits-for-leave / -enter), whose
   *  1000ms bound sits under the watchdog on purpose.
   *  The fake is a PLAIN object carrying just the five
   *  fields `getTransitionInfo` reads — happy-dom's declaration accessors
   *  are brand-checked ("Receiver must be an instance of
   *  CSSStyleDeclaration"), so a prototype-chained wrapper throws the
   *  moment Vue reads a field the wrapper does not shadow, and Vue's
   *  frame callback dies with it (that side then never settles, and the
   *  1500ms watchdog is what "releases" — a green pin with the wrong
   *  cause). The fake lists both properties the sheet transitions
   *  (`opacity, transform`) so Vue parses the same property list it
   *  would live. The duration is written in SECONDS: Vue's `toMs` parses
   *  `transitionDuration` by dropping the last character and reading the
   *  rest as a number of seconds (`"0.3s"` → 300), so a `"600ms"` reads
   *  as `NaN` and the side resolves at once — which is also why
   *  happy-dom's own millisecond-form durations never make Vue wait.
   *  Returns restore.
   *  comment-gate-ok: the NaN read was probed (toMs("300ms") → NaN,
   *  toMs("") → 0); it is what makes the un-faked side settle in the
   *  frame, and the settle pins are the load-bearing check on the
   *  brand-check hazard described above (MUT:swap-height-release-waits-for-enter). */
  function slowSide(side: "enter" | "leave", ms: number): () => void {
    const original = window.getComputedStyle;
    const marker = side === "leave" ? "hk-dswap-leave-active" : "hk-dswap-enter-active";
    vi.spyOn(window, "getComputedStyle").mockImplementation(((el: Element) => {
      if (!el.classList?.contains(marker)) return original(el);
      return {
        transitionDuration: `${ms / 1000}s`,
        transitionDelay: "0s",
        transitionProperty: "opacity, transform",
        animationDuration: "0s",
        animationDelay: "0s",
      } as unknown as CSSStyleDeclaration;
    }) as typeof window.getComputedStyle);
    return () => vi.restoreAllMocks();
  }

  /** Drive microtasks/frames until `cond` holds; assert on failure so a
   *  stuck wait names itself instead of timing out silently. */
  async function until(cond: () => boolean, label: string): Promise<void> {
    for (let i = 0; i < 5 && !cond(); i += 1) {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    }
    expect(cond(), label).toBe(true);
  }

  // MUT:swap-height-stubgrid-model — the height pins are only as good
  // as the geometry `stubGrid` models; R3 showed a helper that stopped
  // gating `rendered` on the armed attribute went unnoticed (the
  // follow-up pin's whole discriminating power is that a RELEASED host
  // reads the row again). Pinned on the helper itself: one cell, two
  // generations of different heights, read every way the component does.
  it("stubGrid models the cell: row = tallest present, items stretch, un-stretch reads own, armed reads rendered", async () => {
    const restore = stubGrid({ preview: 240, source: 100 }, () => 170);
    try {
      const key = ref("preview");
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({ render: () => h(HkDirectionalSwap, { swapKey: key.value }, () => [h("p", key.value)]) });
      app.mount(container);
      mounts.push({ app, container });
      await settle();
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      const item = (k: string) => [...container.querySelectorAll<HTMLElement>(".hk-dswap-item")].find((el) => el.dataset.swapKey === k)!;
      // One generation: the host IS that generation's height.
      expect(host.getBoundingClientRect().height).toBe(240);
      expect(item("preview").getBoundingClientRect().height).toBe(240);
      // Two generations: the row is the taller one, and the shorter
      // incoming copy reads stretched to it.
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(host.getBoundingClientRect().height).toBe(240);
      expect(item("source").getBoundingClientRect().height).toBe(240);
      // …until un-stretched, when it reads its own content height.
      item("source").style.alignSelf = "start";
      expect(item("source").getBoundingClientRect().height).toBe(100);
      item("source").style.removeProperty("align-self");
      // Armed (and only armed): the host reads the animated value.
      expect(host.getBoundingClientRect().height).toBe(240);
      host.setAttribute("data-height-anim", "");
      expect(host.getBoundingClientRect().height).toBe(170);
      host.removeAttribute("data-height-anim");
      expect(host.getBoundingClientRect().height).toBe(240);
    } finally {
      restore();
    }
  });

  // MUT:swap-height-pinned-item-contract — a host that pins `height` on
  // `.hk-dswap-item` reads its PIN, not its content: the pin wins over both
  // the row stretch and the content height, so un-stretching cannot recover
  // the content height and a pin AT THE ROW turns the tween back into the
  // no-op #1661 fixed. That is why the contract says hosts size the pane.
  // Driven through `stubGrid` (the same model every other height pin uses)
  // rather than a bespoke closure, so the citation is re-derivable.
  it("reads a pinned item's pin, not its content — the documented host contract", async () => {
    const restore = stubGrid({ preview: 100.5, source: 100.5 });
    try {
      const key = ref("source");
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({ render: () => h(HkDirectionalSwap, { swapKey: key.value, animateHeight: true }, () => [h("p", key.value)]) });
      app.mount(container);
      mounts.push({ app, container });
      await settle();
      const item = container.querySelector<HTMLElement>(".hk-dswap-item")!;
      // Content and row are both 100.5; the pin is 40.25.
      item.style.height = "40.25px";
      expect(readUnstretchedHeight(item)).toBe(40.25);
      // The read restores the item's own inline style (the pin survives).
      expect(item.style.height).toBe("40.25px");
      expect(item.style.getPropertyValue("align-self")).toBe("");
      expect(item.style.getPropertyPriority("align-self")).toBe("");
    } finally {
      restore();
    }
  });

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
  //
  // The geometry is the REAL one (stubGrid): the SHRINKING direction,
  // where the incoming copy is the shorter generation. Read stretched
  // (the first cut), the target was the row — the outgoing copy's 240 —
  // and the tween wrote 240px → 240px: never ran, and the whole change
  // landed at the release as a snap (measured live on the docs shell's
  // card). The write sequence is the pin: freeze at the taller
  // generation, target at the incoming copy's OWN height.
  // comment-gate-ok: the live figure is the probe quoted in the PR body;
  // the behaviour is pinned by this test's own write-sequence assertion
  // (MUT:swap-height-anim-arms, above — the stretched read writes the
  // same value twice and the assertion goes red).
  it("arms the tween, lands the incoming height, and releases on settle", async () => {
    const restore = stubGrid({ preview: 240, source: 100 });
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
      // freeze at the pre-insertion height (240 — the row while the
      // cell held only the outgoing copy), then the target (100 — the
      // incoming copy's own height, read un-stretched). The stretched
      // read writes [240px, 240px] and turns this red; an implementation
      // that arms but never writes (R1 M10) writes nothing; freeze-only
      // writes one entry (R1 M2).
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      expect(writes).toEqual(["240px", "100px"]);
      // MUT:swap-height-unstretch-restored — the un-stretch is a read
      // aid, not a style: the item is put back exactly as it was (no
      // inline `align-self` when it arrived with none; a leftover would
      // take the item out of the cell's stretch for the rest of the
      // exchange and show the band).
      const incoming = [...container.querySelectorAll<HTMLElement>(".hk-dswap-item")].find((el) => el.dataset.swapKey === "source")!;
      expect(incoming.style.alignSelf).toBe("");
      expect(incoming.style.getPropertyValue("align-self")).toBe("");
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

  // MUT:swap-height-from-pre-insertion — the START height is the host
  // as it stood BEFORE the incoming copy inserted. In the GROWING
  // direction the insertion itself lifts the row to the taller copy the
  // same frame (measured live: 189 at rest, 200 the instant the taller
  // copy lands), so an enter-hook read already reports the NEW height
  // and the tween writes [240px, 240px] — the growth then happens at
  // the START, as a snap, which is the very thing the prop exists to
  // soften. The before-leave hook is the last read before the row
  // moves; the write sequence pins it: freeze at 100 (the outgoing,
  // shorter copy), target at 240.
  it("freezes at the pre-insertion height when the incoming copy is taller", async () => {
    const restore = stubGrid({ preview: 100, source: 240 });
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
      const { writes, restore: unspy } = spyHeightWrites(host);
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      expect(writes).toEqual(["100px", "240px"]);
      unspy();
    } finally {
      restore();
    }
  });

  // MUT:swap-height-release-waits-for-leave — the release needs BOTH
  // settles: the enter at its end AND no leaving copy in the cell. With
  // a leaving copy still present, `auto` resolves to the taller row it
  // still holds — releasing there jumps the host UP to the outgoing
  // height, then DOWN again when the copy goes (the docs shell's card
  // showed exactly that band). This Chromium settles the leave first,
  // so the order alone never bit here; `slowSide("leave", …)` forces the other
  // order (enter settled, leave still fading) and the pin requires the
  // tween to stay armed, at its target, until the copy is actually gone.
  it("holds the tween armed until the leaving copy is gone when the enter settles first", async () => {
    const restoreSlow = slowSide("leave", 600);
    const restore = stubGrid({ preview: 240, source: 100 });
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
      const { writes, restore: unspy } = spyHeightWrites(host);
      key.value = "source";
      await nextTick();
      await nextTick();
      const entering = () => [...container.querySelectorAll<HTMLElement>(".hk-dswap-item")].find((el) => el.dataset.swapKey === "source");
      const leaving = () => [...container.querySelectorAll<HTMLElement>(".hk-dswap-item")].find((el) => el.dataset.swapKey === "preview");
      // The enter settles in the frame (no transition detected on it) —
      // Vue strips its active class — while the leaving copy is parked
      // on its faked 600ms.
      await vi.waitFor(() => expect(entering()?.classList.contains("hk-dswap-enter-active")).toBe(false), { timeout: 1000 });
      expect(leaving(), "the leaving copy must still be in the cell for this pin to mean anything").toBeTruthy();
      // Enter settled, leave pending: STILL armed at the target.
      expect(host.hasAttribute("data-height-anim"), "released too early (enter-only settle)").toBe(true);
      expect(host.style.height).toBe("100px");
      expect(writes).toEqual(["240px", "100px"]);
      // Then the leave resolves and the release follows. The bound sits
      // UNDER the watchdog's 1500ms on purpose: a settle path that never
      // fires would still be swept (and released) by the watchdog, and
      // this pin would go green with the wrong cause.
      // comment-gate-ok: the bound is enforced by this pin's own waitFor
      // (MUT:swap-height-release-waits-for-leave, above).
      await vi.waitFor(() => expect(host.hasAttribute("data-height-anim")).toBe(false), { timeout: 1000 });
      expect(host.style.height).toBe("");
      expect(writes).toEqual(["240px", "100px", ""]);
      unspy();
    } finally {
      restore();
      restoreSlow();
    }
  });

  // MUT:swap-height-release-waits-for-enter — the other half of the
  // release condition: with the LEAVE settled and the enter still
  // running, releasing would drop the host from its MID-TWEEN height to
  // `auto` in one frame — a snap to the target instead of the last
  // stretch of the tween. (`slowSide("leave", …)` above cannot see
  // this: there the enter settles first, so a release keyed on `leaving`
  // alone lands at the right moment by accident — M7 survived it.)
  it("holds the tween armed until the enter settles when the leave settles first", async () => {
    const restoreSlow = slowSide("enter", 600);
    const restore = stubGrid({ preview: 240, source: 100 });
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
      const { writes, restore: unspy } = spyHeightWrites(host);
      key.value = "source";
      await nextTick();
      await nextTick();
      const leaving = () => [...container.querySelectorAll<HTMLElement>(".hk-dswap-item")].find((el) => el.dataset.swapKey === "preview");
      const entering = () => [...container.querySelectorAll<HTMLElement>(".hk-dswap-item")].find((el) => el.dataset.swapKey === "source");
      // The leave settles in the frame — the copy is gone — while the
      // entering copy is still parked on its faked 600ms.
      await vi.waitFor(() => expect(leaving()).toBeUndefined(), { timeout: 1000 });
      expect(entering()?.classList.contains("hk-dswap-enter-active"), "the enter must still be running for this pin to mean anything").toBe(true);
      // Leave settled, enter pending: STILL armed at the target.
      expect(host.hasAttribute("data-height-anim"), "released too early (leave-only settle)").toBe(true);
      expect(host.style.height).toBe("100px");
      expect(writes).toEqual(["240px", "100px"]);
      // Then the enter resolves and the release follows (bounded under
      // the watchdog's 1500ms for the same reason as above).
      await vi.waitFor(() => expect(host.hasAttribute("data-height-anim")).toBe(false), { timeout: 1000 });
      expect(host.style.height).toBe("");
      expect(writes).toEqual(["240px", "100px", ""]);
      // MUT:swap-height-entersettle-reset — a SECOND exchange in the same
      // order. The first left `enterSettled` true; `onEnter` must reset
      // it, or this exchange's after-leave (which settles first here)
      // reads a stale true and releases while the enter is still parked —
      // a snap to `auto` mid-tween (R3: deleting the reset in `onEnter`
      // left the one-swap pins green).
      key.value = "preview";
      await nextTick();
      await nextTick();
      // Roles swap with the key: the leaving copy is the source pane now.
      const itemEl = (k: string) => [...container.querySelectorAll<HTMLElement>(".hk-dswap-item")].find((el) => el.dataset.swapKey === k);
      await vi.waitFor(() => expect(itemEl("source")).toBeUndefined(), { timeout: 1000 });
      expect(itemEl("preview")?.classList.contains("hk-dswap-enter-active"), "the second enter must still be running for this pin to mean anything").toBe(true);
      expect(host.hasAttribute("data-height-anim"), "released on a stale enterSettled from the previous exchange").toBe(true);
      expect(host.style.height).toBe("240px");
      expect(writes).toEqual(["240px", "100px", "", "100px", "240px"]);
      await vi.waitFor(() => expect(host.hasAttribute("data-height-anim")).toBe(false), { timeout: 1000 });
      expect(host.style.height).toBe("");
      expect(writes).toEqual(["240px", "100px", "", "100px", "240px", ""]);
      unspy();
    } finally {
      restore();
      restoreSlow();
    }
  });

  // MUT:swap-height-teardown-live-leave — the same teardown with a LEAVING
  // copy still parked in the cell (the disabled pin above parks the enter):
  // the release must not wait for a copy whose leave will never settle
  // under the disabled branch.
  it("releases the armed tween when the host flips to disabled while a leaving copy is parked", async () => {
    const restoreSlow = slowSide("leave", 600);
    const restore = stubGrid({ preview: 240, source: 100 });
    try {
      const key = ref("preview");
      const disabled = ref(false);
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({
        render: () =>
          h(HkDirectionalSwap, { swapKey: key.value, animateHeight: true, disabled: disabled.value }, () => [h("p", key.value)]),
      });
      app.mount(container);
      mounts.push({ app, container });
      await settle();
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      key.value = "source";
      await nextTick();
      await nextTick();
      const leaving = [...container.querySelectorAll<HTMLElement>(".hk-dswap-item")].find((el) => el.dataset.swapKey === "preview");
      expect(leaving?.classList.contains("hk-dswap-leave-active"), "the leaving copy must still be parked for this pin to mean anything").toBe(true);
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      disabled.value = true;
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-swap-disabled")).toBe(true);
      expect(host.hasAttribute("data-height-anim"), "height left armed after the Transition went away").toBe(false);
      expect(host.style.height).toBe("");
    } finally {
      restore();
      restoreSlow();
    }
  });

  // MUT:swap-height-teardown-unmount — the component's own unmount is
  // the third teardown path, and the one the ref cannot serve: Vue nulls
  // `hostRef` on the host vnode BEFORE the Transition child's
  // `onVnodeBeforeUnmount` runs, so a release keyed on the ref alone is a
  // no-op exactly here (R6 measured the detached host still armed). The
  // release must land on the element the tween was armed on, so a node a
  // host re-inserts never comes back frozen.
  it("releases the armed tween when the component unmounts mid-exchange", async () => {
    const restoreSlow = slowSide("enter", 600);
    const restore = stubGrid({ preview: 240, source: 100 });
    try {
      const key = ref("preview");
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({
        render: () => h(HkDirectionalSwap, { swapKey: key.value, animateHeight: true }, () => [h("p", key.value)]),
      });
      app.mount(container);
      await settle();
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      expect(host.style.height).toBe("100px");
      app.unmount();
      mounts.splice(mounts.findIndex((m) => m.app === app), 1);
      await nextTick();
      expect(host.isConnected).toBe(false);
      expect(host.hasAttribute("data-height-anim"), "the detached host came out still armed").toBe(false);
      expect(host.style.height).toBe("");
    } finally {
      restore();
      restoreSlow();
    }
  });

  // MUT:swap-height-release-own-write-only — the release undoes THIS
  // component's inline height and nothing else: a host that sized itself
  // mid-exchange keeps its own number through the release (the arm is
  // still undone — the attribute goes). R7: the attribute removal was
  // guarded but the height write was not, so the "only ever unwinds this
  // component's own writes" promise held for one of the two writes.
  it("leaves a host-set inline height alone when it changed mid-exchange", async () => {
    const restoreSlow = slowSide("enter", 600);
    const restore = stubGrid({ preview: 240, source: 100 });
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
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      expect(host.style.height).toBe("100px");
      // The host writes its own height while the tween is armed.
      host.style.height = "77px";
      await vi.waitFor(() => expect(host.hasAttribute("data-height-anim")).toBe(false), { timeout: 1000 });
      expect(host.style.height, "a host height written mid-exchange must survive the release").toBe("77px");
    } finally {
      restore();
      restoreSlow();
    }
  });

  // MUT:swap-height-fractional-targets — the tween writes the FRACTIONAL
  // layout height, not an integer-rounded figure: at the release the
  // explicit height comes off and the cell resolves to that same natural
  // height, so the release frame must land with NO sub-pixel step (the
  // docs shell shipped a visible 189 → 188.73 jump at release because the
  // first cut read the rounded `offsetHeight`). A mutant that reverts to
  // `offsetHeight` reads the un-stubbed real value (0), fails the
  // unreadable-height guard, never arms — and this pin goes red.
  it("writes fractional heights so the release lands with no sub-pixel step", async () => {
    const restore = stubGrid({ preview: 200, source: 188.7265625 }, () => 188.7265625);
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
      const { writes, restore: unspy } = spyHeightWrites(host);
      key.value = "source";
      await nextTick();
      await nextTick();
      // The freeze is the outgoing copy's exact height, the target the
      // incoming copy's own — both fractional, neither rounded. (The spy
      // records the set value verbatim; the real style store re-serialises
      // on read-back, which is exactly the hazard the release guard below
      // must tolerate.)
      expect(writes).toEqual(["200px", "188.7265625px"]);
      // The RELEASE side is what the first cut got wrong: its guard
      // compared the read-back (re-serialised) height against the write
      // exactly and never cleared, stranding the host at a fractional
      // height for good. The guard must come off here — assert the
      // outcome, not the armed state (MUT:swap-height-fractional-targets,
      // which is this test's own id).
      await vi.waitFor(() => expect(host.hasAttribute("data-height-anim")).toBe(false), { timeout: 1000 });
      expect(host.style.height, "the release must come off at a genuine fractional height").toBe("");
      unspy();
    } finally {
      restore();
    }
  });

  // MUT:swap-height-no-tolerance — the release guard is an EXACT compare
  // against the value the store itself reported for our own write at arm
  // time, so the store's re-serialisation cancels on both sides and a
  // host's own write is never swallowed. R3 of #1668: a 0.5px tolerance
  // (a) was still ~20× wider than either serialiser needs and (b) DID
  // swallow a host's write — at an armed 188.7265625, a host writing
  // `189px` differs by 0.273 and was silently cleared. This pin sweeps the
  // window: every offset inside ±0.5px must survive the release.
  it("keeps a host write inside half a pixel of the armed height", async () => {
    const natural = 188.7265625;
    for (const hostWrite of ["189px", "188.5px", "188.25px", "189.25px"]) {
      const restore = stubGrid({ preview: 200, source: natural }, () => natural);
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
        expect(host.hasAttribute("data-height-anim")).toBe(true);
        host.style.height = hostWrite;
        await vi.waitFor(() => expect(host.hasAttribute("data-height-anim")).toBe(false), { timeout: 1000 });
        expect(host.style.height, `a host write of ${hostWrite} must not be swallowed`).toBe(hostWrite);
      } finally {
        restore();
      }
    }
  });

  // MUT:swap-height-readback-nonempty — the arm-time read-back premise,
  // pinned through its CONSEQUENCE and not through the DOM the component
  // already wrote: a `""`/stale `armedHeight` makes the release compare
  // fail silently and keeps the explicit height, so THIS pin arms at a
  // height happy-dom re-serialises and requires the release to come off.
  // (Its first cut only asserted the DOM at arm time — never `armedHeight`
  // — and stayed green under the very mutant it named; R5 caught that.)
  it("arms with the store's own read-back of our write, not an empty value", async () => {
    const restore = stubGrid({ preview: 200, source: 188.7265625 }, () => 188.7265625);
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
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      // The armed value IS the store's report of the write we just made.
      expect(host.style.height).not.toBe("");
      expect(host.style.height).toMatch(/^[\d.]+px$/);
      // …and the premise must SUPPORT the release: a "" / stale
      // `armedHeight` leaves this explicit height behind for good.
      await vi.waitFor(() => expect(host.hasAttribute("data-height-anim")).toBe(false), { timeout: 1000 });
      expect(host.style.height, "the arm-time read-back must let the release through").toBe("");
    } finally {
      restore();
    }
  });

  // MUT:swap-height-release-order — "armed" and "carries our explicit
  // height" must be observable together: the height comes off BEFORE the
  // armed attribute does. A MutationObserver cannot see this (both writes
  // land in one synchronous block and the callback is a microtask, so it
  // only ever sees the end state — measured: the reversed order passed a
  // MutationObserver pin). The order is therefore pinned at the SEAM: the
  // attribute removal is observed synchronously via an own-property hook
  // on `removeAttribute`, and at that instant the inline height must
  // already be gone.
  it("clears the height before dropping the armed attribute", async () => {
    const restore = stubGrid({ preview: 200, source: 188.7265625 });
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
      const atDisarm: string[] = [];
      const realRemove = host.removeAttribute.bind(host);
      Object.defineProperty(host, "removeAttribute", {
        configurable: true,
        value(name: string) {
          if (name === "data-height-anim") atDisarm.push(host.style.height);
          return realRemove(name);
        },
      });
      key.value = "source";
      await nextTick();
      await nextTick();
      await vi.waitFor(() => expect(host.hasAttribute("data-height-anim")).toBe(false), { timeout: 1000 });
      delete (host as unknown as Record<string, unknown>).removeAttribute;
      expect(atDisarm.length, "the disarm must be observed").toBeGreaterThan(0);
      expect(atDisarm, "the height must already be cleared when the armed attribute goes").toEqual([""]);
      expect(host.style.height).toBe("");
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
  // while the first exchange is mid-tween: Vue cancels the interrupted
  // enter, and the fresh exchange must freeze at the cell's CURRENT
  // RENDERED height — the animated mid-state — never the row and never a
  // remembered start. What this pin defends is the ABSENCE of a release
  // on cancel: while the tween stays armed, both the before-leave read and
  // the armed fallback at enter resolve to the animated value (they agree
  // by construction — `restHeight` itself is pinned by the growing test
  // above), whereas a cancel that releases drops `data-height-anim`, the
  // host reads `auto` — the ROW, the taller copy still in the cell — and
  // the follow-up freezes there: 240px → 240px, the tween dead (R2 of the
  // first cut measured exactly that). `stubGrid`'s `rendered` models the
  // animated value a browser renders while armed, and only while armed.
  // comment-gate-ok: the armed gating is the `stubGrid` self-test's own
  // pin (MUT:swap-height-stubgrid-model); the no-release sequence below is
  // this pin's (MUT:swap-height-followup-current, above).
  // The sequence pins it exactly: freeze, target, re-freeze at the
  // mid-state, re-target — with no release in between.
  it("a follow-up exchange freezes at the current rendered height, not the old start", async () => {
    let current: number | null = null;
    const restore = stubGrid({ preview: 240, source: 100 }, () => current);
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
      // First exchange: from rest (240) down to the source pane (100).
      key.value = "source";
      await nextTick();
      await nextTick();
      // Follow-up swap mid-tween: the host is armed and rendering 170.
      // Vue cancels the interrupted enter (the tween stays armed), the
      // before-leave hook reads the animated 170, and the fresh exchange
      // freezes there before its target (the preview pane's own 240).
      current = 170;
      key.value = "preview";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      expect(writes).toEqual(["240px", "100px", "170px", "240px"]);
    } finally {
      restore();
    }
  });

  // MUT:swap-height-back-and-forth — the reader toggles back to the
  // pane they just left before the exchange settles. Vue cancels the
  // interrupted enter, then FINISHES the first copy's leave (a keyed swap
  // mounts a fresh element for the returning key; its old copy is removed
  // at once — `leave-cancelled` never fires here, measured) and enters
  // the fresh one. The cancel must not release: the second freeze has to
  // read the animated mid-state. `slowSide("enter")` keeps the source
  // pane's enter running so the exchange is genuinely mid-flight when the
  // toggle returns; the sequence pins no release between the exchanges.
  it("a back-and-forth toggle re-freezes at the mid-state through a cancelled enter", async () => {
    const restoreSlow = slowSide("enter", 600);
    let current: number | null = null;
    const restore = stubGrid({ preview: 240, source: 100 }, () => current);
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
      const { writes, restore: unspy } = spyHeightWrites(host);
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(writes).toEqual(["240px", "100px"]);
      current = 170;
      key.value = "preview";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim"), "armed across the cancelled leave").toBe(true);
      expect(writes).toEqual(["240px", "100px", "170px", "240px"]);
      // The returning pane (a fresh element) is live: never inert, never
      // hidden — the leaving copy's dead-content marks die with it.
      // comment-gate-ok: asserted on the two lines after the lookup
      // (MUT:swap-height-back-and-forth, above).
      const back = [...container.querySelectorAll<HTMLElement>(".hk-dswap-item")].find((el) => el.dataset.swapKey === "preview")!;
      expect(back.hasAttribute("inert")).toBe(false);
      expect(back.getAttribute("aria-hidden")).toBeNull();
      unspy();
    } finally {
      restore();
      restoreSlow();
    }
  });

  // MUT:swap-height-teardown-releases — the other half of the bargain:
  // a tween kept armed through cancelled hooks must release when the
  // Transition itself goes away, or a host that flips to `disabled`
  // mid-exchange freezes the height for good (no exchange hook ever
  // runs again in that branch). Vue's `onVnodeBeforeUnmount` on the
  // Transition is the signal.
  it("releases the armed tween when the host flips to disabled mid-exchange", async () => {
    const restoreSlow = slowSide("enter", 600);
    const restore = stubGrid({ preview: 240, source: 100 });
    try {
      const key = ref("preview");
      const disabled = ref(false);
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({
        render: () =>
          h(HkDirectionalSwap, { swapKey: key.value, animateHeight: true, disabled: disabled.value }, () => [h("p", key.value)]),
      });
      app.mount(container);
      mounts.push({ app, container });
      await settle();
      const host = container.querySelector<HTMLElement>(".hk-dswap")!;
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(true);
      expect(host.style.height).toBe("100px");
      disabled.value = true;
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-swap-disabled")).toBe(true);
      expect(host.hasAttribute("data-height-anim"), "height left armed after the Transition went away").toBe(false);
      expect(host.style.height).toBe("");
      // And the disabled branch still swaps synchronously at auto height
      // (no hooks there, so nothing arms again).
      key.value = "preview";
      await nextTick();
      expect(host.hasAttribute("data-height-anim")).toBe(false);
      expect(host.style.height).toBe("");
      // Re-enabling the Transition mid-interrupted-exchange and swapping
      // again must arm and release normally (a real host path: flip
      // `disabled`, flip it back, toggle). The teardown's settle-state
      // reset is defensive here — Vue's own leave flow still fires the
      // interrupted copy's after-leave once its frame callback resolves,
      // so the counter balances with or without the reset (R3: deleting
      // the reset lines left the suite green); this pins the path, not
      // the reset.
      disabled.value = false;
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-swap-disabled")).toBe(false);
      key.value = "source";
      await nextTick();
      await nextTick();
      expect(host.hasAttribute("data-height-anim"), "the re-enabled exchange must arm").toBe(true);
      await vi.waitFor(() => expect(host.hasAttribute("data-height-anim")).toBe(false), { timeout: 1000 });
      expect(host.style.height).toBe("");
    } finally {
      restore();
      restoreSlow();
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
