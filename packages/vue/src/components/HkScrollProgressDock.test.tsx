// Scroll-progress dock: registration contract, sensing behavior, the
// HkAdminTablePage page dock, the lazy levers and the pill composition.
// Geometry is stubbed the same way the overlay-scrollbar tests do it
// (happy-dom performs no layout) — Object.defineProperties for the
// viewport's scroll numbers, spyOn for the getBoundingClientRect boxes
// the band reads. Sensing is rAF-coalesced (the dock owns its scroll
// listener), so a pass is driven by dispatching a scroll event and
// waiting one frame (flushSense) instead of the container's old
// synchronous refresh().
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, inject, nextTick, onMounted, onUnmounted, provide, reactive, ref } from "vue";

import HkScrollContainer from "./HkScrollContainer";
import { HkAdminTablePage } from "./HkAdminTablePage";
import HTable from "./HkTable";
import { HkCardList, HkListRow } from "./HkCardList";
import HkScrollProgressDock, {
  HK_SCROLL_PROGRESS_ALLOWED,
  HK_SCROLL_PROGRESS_DOCK_ACTIVE,
  HK_SCROLL_PROGRESS_REGISTRAR,
  type HkScrollProgressHandle,
  type HkScrollProgressRegistrar,
} from "./HkScrollProgressDock";
import { setLocale } from "../i18n/context";
import { __teardownMediaQueries } from "../runtime/useMediaQuery";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];
const rects: Array<ReturnType<typeof vi.spyOn>> = [];
let localeTouched = false;

/** Injectable ResizeObserver: records every instance so the unmount
 *  cleanup test can pin that the dock DISCONNECTED its observers (the
 *  house FakeResizeObserver harness, HkAuthCard precedent). */
class FakeResizeObserver implements ResizeObserver {
  static instances: FakeResizeObserver[] = [];
  observed: Element[] = [];
  /** Elements handed to unobserve — the unregister-cleanup pin reads
   *  this (S3-2 of the #1181 review: register → unregister must stop
   *  observing the departed root, not just hide the pill). */
  unobserved: Element[] = [];
  disconnected = false;

  constructor(_callback: (...args: never[]) => void) {
    FakeResizeObserver.instances.push(this);
  }
  observe(el: Element): void {
    this.observed.push(el);
  }
  unobserve(el: Element): void {
    this.unobserved.push(el);
  }
  disconnect(): void {
    this.disconnected = true;
  }
}

const originalRO = globalThis.ResizeObserver;

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  globalThis.ResizeObserver = originalRO;
  if (localeTouched) {
    localeTouched = false;
    await setLocale("en");
  }
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  for (const spy of rects.splice(0)) spy.mockRestore();
});

function mountTree(root: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => root });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

/** One rAF-coalesced sensing pass with real timers: dispatch the scroll
 *  the dock listens for, then let the animation bus drain a frame. */
async function flushSense() {
  await new Promise((resolve) => setTimeout(resolve, 60));
  await nextTick();
}

interface Scroller {
  container: HTMLElement;
  viewport: HTMLElement;
  host: HTMLElement;
  pill: () => HTMLElement | null;
  pills: () => NodeListOf<HTMLElement>;
  scopes: () => NodeListOf<HTMLElement>;
  setScrollTop: (top: number) => void;
  scrollPass: () => Promise<void>;
}

/** Mount a HkScrollContainer with an HkScrollProgressDock in its slot
 *  (the container publishes the viewport + host the dock injects).
 *  scrollTop rides a mutable cell so successive passes can move it. */
function mountScroller(
  slot: () => ReturnType<typeof h>,
  dockProps: Record<string, unknown> = {},
  scrollerProps: Record<string, unknown> = {},
): Scroller {
  let scrollTop = 0;
  const Wrapper = defineComponent({
    setup() {
      return () =>
        h(HkScrollContainer, scrollerProps, {
          default: () => h(HkScrollProgressDock, dockProps, { default: slot }),
        });
    },
  });
  const container = mountTree(h(Wrapper));
  const viewport = container.querySelector<HTMLElement>(".hk-scroll-container-viewport");
  if (!viewport) throw new Error("container did not render its viewport");
  Object.defineProperties(viewport, {
    scrollHeight: { configurable: true, get: () => 2000 },
    clientHeight: { configurable: true, get: () => 400 },
    scrollWidth: { configurable: true, get: () => 300 },
    clientWidth: { configurable: true, get: () => 300 },
    scrollLeft: { configurable: true, get: () => 0 },
    scrollTop: { configurable: true, get: () => scrollTop },
  });
  rects.push(vi.spyOn(viewport, "getBoundingClientRect").mockReturnValue({
    left: 0, top: 0, right: 300, bottom: 400, width: 300, height: 400, x: 0, y: 0,
  } as DOMRect));
  const host = container.querySelector<HTMLElement>(".hk-scroll-container");
  if (!host) throw new Error("container did not render its host");
  return {
    container,
    viewport,
    host,
    pill: () => container.querySelector<HTMLElement>(".hk-scroll-progress-dock"),
    pills: () => container.querySelectorAll<HTMLElement>(".hk-scroll-progress-dock"),
    scopes: () => container.querySelectorAll<HTMLElement>(".hk-scroll-progress-dock-scope"),
    setScrollTop: (top: number) => {
      scrollTop = top;
    },
    scrollPass: async () => {
      viewport.dispatchEvent(new Event("scroll"));
      await flushSense();
    },
  };
}

/** The two localized halves of the range sentence, in DOM order. */
function pillParts(pill: HTMLElement): string[] {
  return Array.from(pill.querySelectorAll<HTMLElement>(".hk-scroll-progress-dock-text"))
    .map((el) => el.textContent ?? "");
}

/** A minimal registered list: `rows` tr elements inside a table (the
 *  default `tbody tr` row grammar), the registrar contacted on mounted. */
function makeList(options: { rows: number; total?: number }) {
  return defineComponent({
    setup() {
      const rootRef = ref<HTMLElement | null>(null);
      const registrar = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
      onMounted(() => {
        registrar?.register({ getRoot: () => rootRef.value, getTotal: () => options.total });
      });
      return () =>
        h("div", { ref: rootRef }, [
          h("table", { class: "probe-table" }, [
            h("tbody", {}, Array.from({ length: options.rows }, (_, i) =>
              h("tr", { "data-row": String(i), key: i }, `row ${i}`),
            )),
          ]),
        ]);
    },
  });
}

/** Stub every row's rect: 40px tall, stacked from the content top, so a
 *  given scrollTop produces a deterministic first-visible row. */
function stubRows(container: HTMLElement, rows: number, scrollTop = 0) {
  container.querySelectorAll<HTMLElement>("tr").forEach((row, i) => {
    const top = i * 40 - scrollTop;
    rects.push(vi.spyOn(row, "getBoundingClientRect").mockReturnValue({
      left: 0, top, right: 100, bottom: top + 40, width: 100, height: 40, x: 0, y: top,
    } as DOMRect));
  });
}

function stubRootRect(container: HTMLElement, selector: string, top: number, bottom: number, wrapper = false) {
  // `wrapper`: stub the registered ROOT (the list's wrapper div) instead
  // of the table inside it — pickActiveProgressRoot reads the root.
  const anchor = container.querySelector<HTMLElement>(selector);
  if (!anchor) throw new Error("list root missing");
  const root = wrapper ? anchor.parentElement! : anchor;
  rects.push(vi.spyOn(root, "getBoundingClientRect").mockReturnValue({
    left: 0, top, right: 100, bottom, width: 100, height: bottom - top, x: 0, y: top,
  } as DOMRect));
}

const ROWS = 40;

describe("HkScrollProgressDock", () => {
  it("renders nothing at all when disabled (fragment passthrough)", async () => {
    const scroller = mountScroller(() => h(makeList({ rows: ROWS, total: 500 })), { disabled: true });
    await flushSense();
    expect(scroller.pill()).toBeNull();
    expect(scroller.scopes().length).toBe(0);
    // The slot content still renders (the fragment keeps no wrapper).
    expect(scroller.container.querySelector(".probe-table")).not.toBeNull();
  });

  it("answers hidden while nothing is registered", async () => {
    const scroller = mountScroller(() => h("div", { class: "bare-content" }, "content"));
    await scroller.scrollPass();
    const pill = scroller.pill();
    expect(pill).not.toBeNull();
    expect(pill!.dataset.state).toBe("hidden");
  });

  it("provides NO registrar when disabled", () => {
    // A list inside a disabled dock must resolve null (so it falls
    // through to an OUTER enabled dock, or registers nowhere). Pins the
    // gate: deleting the `if (!enabled)` early return turns this red.
    let saw: unknown = "unset";
    const Probe = defineComponent({
      setup() {
        saw = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        return () => h("div", "probe");
      },
    });
    mountScroller(() => h(Probe), { disabled: true });
    expect(saw).toBeNull();
  });

  it("teleports the pill onto the container host", async () => {
    const scroller = mountScroller(() => h("div", "content"));
    await scroller.scrollPass();
    const pill = scroller.pill()!;
    expect(pill.parentElement).toBe(scroller.host);
  });

  it("shows the active count over the registered total on scroll", async () => {
    const List = makeList({ rows: ROWS, total: 340 });
    const scroller = mountScroller(() => h(List));
    // Baseline pass: preconditions hold, no offset change yet.
    stubRows(scroller.container, ROWS, 0);
    stubRootRect(scroller.container, ".probe-table", -100, 1900);
    await scroller.scrollPass();
    expect(scroller.pill()!.dataset.state).toBe("idle");

    // A real offset change lights the pill: row 9's bottom edge lands at
    // the viewport top, so the first VISIBLE row is #11; total 340.
    scroller.setScrollTop(400);
    stubRows(scroller.container, ROWS, 400);
    await scroller.scrollPass();
    const pill = scroller.pill()!;
    expect(pill.dataset.state).toBe("active");
    expect(pillParts(pill)).toEqual(["Rows 11", "20 of 340"]);
  });

  it("renders head + arrow + tail, in that DOM order", async () => {
    const List = makeList({ rows: ROWS, total: 340 });
    const scroller = mountScroller(() => h(List));
    scroller.setScrollTop(400);
    stubRows(scroller.container, ROWS, 400);
    stubRootRect(scroller.container, ".probe-table", -100, 1900);
    await scroller.scrollPass();
    const pill = scroller.pill()!;
    const kids = Array.from(pill.children);
    expect(kids).toHaveLength(3);
    expect(kids[0]!.classList.contains("hk-scroll-progress-dock-text")).toBe(true);
    expect(kids[0]!.textContent).toBe("Rows 11");
    // The lucide glyph sits BETWEEN the two text halves (the arrow
    // replaced the range punctuation — user direction 2026-11-09).
    expect(kids[1]!.tagName.toLowerCase()).toBe("svg");
    expect(kids[1]!.classList.contains("hk-scroll-progress-dock-arrow")).toBe(true);
    expect(kids[2]!.classList.contains("hk-scroll-progress-dock-text")).toBe(true);
    expect(kids[2]!.textContent).toBe("20 of 340");
  });

  it("renders the single-row sentence whole, with NO icon", async () => {
    // Tracked in the intersecting-lists test below after list B
    // unregisters — the from===to form collapses to one text half and
    // the arrow disappears with it.
    const List = makeList({ rows: 10, total: 10 });
    const scroller = mountScroller(() => h(List));
    // Exactly ONE row inside the 0..400 band: row #4 visible at top 100,
    // rows 0-3 parked above (bottoms past the band top), rows 5-9 parked
    // below (tops past the band bottom) — the band collapses to 5..5.
    scroller.container.querySelectorAll<HTMLElement>("tr").forEach((row, i) => {
      const top = i === 4 ? 100 : i < 4 ? -1000 + i * 40 : 1000 + i * 40;
      rects.push(vi.spyOn(row, "getBoundingClientRect").mockReturnValue({
        left: 0, top, right: 100, bottom: top + 40, width: 100, height: 40, x: 0, y: top,
      } as DOMRect));
    });
    stubRootRect(scroller.container, ".probe-table", -1000, 2000);
    scroller.setScrollTop(50);
    await scroller.scrollPass();
    const pill = scroller.pill()!;
    expect(pillParts(pill)).toEqual(["Row 5 of 10"]);
    expect(pill.querySelector("svg")).toBeNull();
    expect(pill.querySelectorAll(".hk-scroll-progress-dock-text")).toHaveLength(1);
  });

  it("reads the fully-scrolled band as an end, not a mid-list numerator", async () => {
    // User report 2026-11-08: the old pill keyed on the FIRST visible
    // row, so a fully-scrolled 30-row list read "16 / 30" — never 30.
    const List = makeList({ rows: 30, total: 30 });
    const scroller = mountScroller(() => h(List));
    scroller.setScrollTop(800);
    stubRows(scroller.container, 30, 800);
    stubRootRect(scroller.container, ".probe-table", -800, 400);
    await scroller.scrollPass();
    expect(pillParts(scroller.pill()!)).toEqual(["Rows 21", "30 of 30"]);
  });

  it("keeps each locale's word order across the split (ja names the total in the head)", async () => {
    // The rangeHead/rangeTail split (2026-11-09) must not flatten word
    // order: ja carries the total in the HEAD half, ko's tail is bare,
    // zh keeps 第 {from} … {to} 条，共 {total} 条 around the arrow.
    const List = makeList({ rows: ROWS, total: 340 });
    const scroller = mountScroller(() => h(List));
    scroller.setScrollTop(400);
    stubRows(scroller.container, ROWS, 400);
    stubRootRect(scroller.container, ".probe-table", -100, 1900);
    await scroller.scrollPass();
    expect(pillParts(scroller.pill()!)).toEqual(["Rows 11", "20 of 340"]);

    localeTouched = true;
    await setLocale("ja");
    await nextTick();
    expect(pillParts(scroller.pill()!)).toEqual(["340 件中 11", "20 件目"]);

    await setLocale("zh-Hans");
    await nextTick();
    expect(pillParts(scroller.pill()!)).toEqual(["第 11", "20 条，共 340 条"]);

    await setLocale("ko");
    await nextTick();
    expect(pillParts(scroller.pill()!)).toEqual(["총 340개 중 11", "20"]);
  });

  it("counts only a sectioned HkTable's data rows, not its bands", async () => {
    // The band is a `<tr>` in the section body but not a row. The
    // table's handle `getRows` wins over the dock's `tbody tr` selector,
    // so the pill reports 2 sections x 2 rows = 4, not 6.
    const sections = [
      { key: "panel-a", label: "Panel A", rows: [{ name: "a0" }, { name: "a1" }] },
      { key: "panel-b", label: "Panel B", rows: [{ name: "b0" }, { name: "b1" }] },
    ];
    const scroller = mountScroller(() =>
      h(HTable, { columns: [{ key: "name", title: "Name" }], sections }),
    );
    stubRootRect(scroller.container, ".hk-table-host", -100, 1900);
    stubRows(scroller.container, 6, 0);
    await scroller.scrollPass();
    expect(pillParts(scroller.pill()!)).toEqual(["Rows 1", "4 of 4"]);
  });

  it("falls back to the DOM row count when the total is absent", async () => {
    const List = makeList({ rows: ROWS });
    const scroller = mountScroller(() => h(List));
    scroller.setScrollTop(400);
    stubRows(scroller.container, ROWS, 400);
    stubRootRect(scroller.container, ".probe-table", -100, 1900);
    await scroller.scrollPass();
    expect(pillParts(scroller.pill()!)).toEqual(["Rows 11", "20 of 40"]);
  });

  it("falls back to the DOM row count when the declared total went stale", async () => {
    // A total smaller than the delivered rows (a page loaded more than it
    // declared) must never let the numerator exceed the denominator.
    const List = makeList({ rows: ROWS, total: 5 });
    const scroller = mountScroller(() => h(List));
    scroller.setScrollTop(400);
    stubRows(scroller.container, ROWS, 400);
    stubRootRect(scroller.container, ".probe-table", -100, 1900);
    await scroller.scrollPass();
    expect(pillParts(scroller.pill()!)).toEqual(["Rows 11", "20 of 40"]);
  });

  it("answers hidden when the content fits without overflow", async () => {
    const List = makeList({ rows: ROWS, total: 340 });
    const scroller = mountScroller(() => h(List));
    Object.defineProperties(scroller.viewport, {
      scrollHeight: { configurable: true, get: () => 400 },
      clientHeight: { configurable: true, get: () => 400 },
    });
    stubRows(scroller.container, ROWS, 0);
    stubRootRect(scroller.container, ".probe-table", 0, 400);
    await scroller.scrollPass();
    expect(scroller.pill()!.dataset.state).toBe("hidden");
  });

  it("answers hidden inside the 1px sub-overflow tolerance band", async () => {
    // (S3-1 of the #1181 review) The overflow precondition reads
    // scrollHeight > clientHeight + 1: a 1px content bleed (borders,
    // subpixel rounding) must NOT light the pill. Pins the tolerance
    // from both sides — clientHeight + 1 stays hidden, clientHeight + 2
    // arms on the next pass.
    const List = makeList({ rows: ROWS, total: 340 });
    const scroller = mountScroller(() => h(List));
    Object.defineProperties(scroller.viewport, {
      scrollHeight: { configurable: true, get: () => 401 },
      clientHeight: { configurable: true, get: () => 400 },
    });
    stubRows(scroller.container, ROWS, 0);
    stubRootRect(scroller.container, ".probe-table", 0, 401);
    await scroller.scrollPass();
    expect(scroller.pill()!.dataset.state).toBe("hidden");

    Object.defineProperties(scroller.viewport, {
      scrollHeight: { configurable: true, get: () => 402 },
    });
    await scroller.scrollPass();
    // Same offset (no move), so the pill shows rested — but shown.
    expect(scroller.pill()!.dataset.state).not.toBe("hidden");
  });

  it("fades to idle after the idle window and re-arms on the next move", async () => {
    // The idle timer is the dock's own setTimeout — fake it together
    // with rAF so the coalesced pass still runs (the animation bus
    // drains one-shot frames through requestAnimationFrame).
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame"] });
    const List = makeList({ rows: ROWS, total: 340 });
    const scroller = mountScroller(() => h(List));
    stubRows(scroller.container, ROWS, 0);
    stubRootRect(scroller.container, ".probe-table", -100, 1900);
    scroller.viewport.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(20);
    await nextTick();
    expect(scroller.pill()!.dataset.state).toBe("idle");

    scroller.setScrollTop(400);
    stubRows(scroller.container, ROWS, 400);
    scroller.viewport.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(20);
    await nextTick();
    expect(scroller.pill()!.dataset.state).toBe("active");
    // Idle window (default 900ms): opacity fades via data-state="idle".
    vi.advanceTimersByTime(900);
    await nextTick();
    expect(scroller.pill()!.dataset.state).toBe("idle");
    // The next offset change re-arms the active state.
    scroller.setScrollTop(500);
    stubRows(scroller.container, ROWS, 500);
    scroller.viewport.dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(20);
    await nextTick();
    expect(scroller.pill()!.dataset.state).toBe("active");
  });

  it("tracks the intersecting list among several registrations", async () => {
    // List A sits fully above the viewport; list B intersects. The pill
    // describes B; once B unregisters, the nearest-above tier takes A.
    const bHandle: { fn?: () => void } = {};
    const listA = defineComponent({
      setup() {
        const registrar = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        const rootRef = ref<HTMLElement | null>(null);
        onMounted(() => registrar?.register({ getRoot: () => rootRef.value, getTotal: () => 10 }));
        return () =>
          h("div", { ref: rootRef }, [
            h("table", { class: "probe-table-a" }, [h("tbody", {}, Array.from({ length: 10 }, (_, i) => h("tr", { "data-list": "a", key: i }, `a${i}`)))]),
          ]);
      },
    });
    const listB = defineComponent({
      setup() {
        const registrar = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        const rootRef = ref<HTMLElement | null>(null);
        onMounted(() => {
          const handle = { getRoot: () => rootRef.value, getTotal: () => 20 };
          registrar?.register(handle);
          bHandle.fn = () => registrar?.unregister(handle);
        });
        return () =>
          h("div", { ref: rootRef }, [
            h("table", { class: "probe-table-b" }, [h("tbody", {}, Array.from({ length: 20 }, (_, i) => h("tr", { "data-list": "b", key: i }, `b${i}`)))]),
          ]);
      },
    });
    const scroller = mountScroller(() => h("div", [h(listA), h(listB)]));
    // A's rows live above the band; B's rows intersect it.
    scroller.container.querySelectorAll<HTMLTableRowElement>("tr").forEach((row) => {
      const above = row.dataset.list === "a";
      const top = above ? -2000 : 100;
      rects.push(vi.spyOn(row, "getBoundingClientRect").mockReturnValue({
        left: 0, top, right: 100, bottom: top + 40, width: 100, height: 40, x: 0, y: top,
      } as DOMRect));
    });
    // Roots: A above (bottom above the band's top), B intersecting.
    stubRootRect(scroller.container, ".probe-table-a", -2000, -1600, true);
    stubRootRect(scroller.container, ".probe-table-b", 100, 900, true);
    scroller.setScrollTop(100);
    await scroller.scrollPass();
    // B's rows all intersect the band, so the first visible row is #1.
    expect(pillParts(scroller.pill()!)).toEqual(["Rows 1", "20 of 20"]);

    // B leaves the registry: the nearest-above tier describes A — every
    // A row sits above the band, so the band collapses to the single
    // form (10 of 10), one text half, no arrow.
    bHandle.fn?.();
    await nextTick();
    expect(pillParts(scroller.pill()!)).toEqual(["Row 10 of 10"]);
    expect(scroller.pill()!.querySelector("svg")).toBeNull();
  });

  it("hides once the registration goes away", async () => {
    const handleBox: { fn?: () => void } = {};
    const List = defineComponent({
      setup() {
        const registrar = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        const rootRef = ref<HTMLElement | null>(null);
        onMounted(() => {
          const handle = { getRoot: () => rootRef.value, getTotal: () => 10 };
          registrar?.register(handle);
          handleBox.fn = () => registrar?.unregister(handle);
        });
        return () =>
          h("div", { ref: rootRef }, [
            h("table", {}, [h("tbody", {}, Array.from({ length: 10 }, (_, i) => h("tr", { key: i }, `r${i}`)))]),
          ]);
      },
    });
    const scroller = mountScroller(() => h(List));
    stubRows(scroller.container, 10, 0);
    stubRootRect(scroller.container, "table", -100, 1900);
    // First pass baselines the offset (no active yet); the second move
    // lights the pill.
    scroller.setScrollTop(100);
    await scroller.scrollPass();
    scroller.setScrollTop(200);
    await scroller.scrollPass();
    expect(scroller.pill()!.dataset.state).toBe("active");
    handleBox.fn?.();
    await nextTick();
    expect(scroller.pill()!.dataset.state).toBe("hidden");
  });

  it("unobserves a list root when its registration goes away", async () => {
    // (S3-2 of the #1181 review) Unregister must not just hide the pill —
    // the departed root's ResizeObserver entry has to go too, or a stale
    // observer keeps sensing a list the dock no longer knows.
    const handleBox: { fn?: () => void } = {};
    const List = defineComponent({
      setup() {
        const registrar = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        const rootRef = ref<HTMLElement | null>(null);
        onMounted(() => {
          const handle = { getRoot: () => rootRef.value, getTotal: () => 10 };
          registrar?.register(handle);
          handleBox.fn = () => registrar?.unregister(handle);
        });
        return () =>
          h("div", { ref: rootRef }, [
            h("table", {}, [h("tbody", {}, Array.from({ length: 10 }, (_, i) => h("tr", { key: i }, `r${i}`)))]),
          ]);
      },
    });
    // The fake RO is opt-in per test (see the unmount-cleanup pin): the
    // environment's RO stays otherwise.
    FakeResizeObserver.instances = [];
    globalThis.ResizeObserver = FakeResizeObserver;
    const scroller = mountScroller(() => h(List));
    stubRows(scroller.container, 10, 0);
    stubRootRect(scroller.container, "table", -100, 1900);
    await scroller.scrollPass();
    const root = scroller.container.querySelector("table")!.parentElement!;
    expect(
      FakeResizeObserver.instances.some((ro) => ro.observed.includes(root)),
      "the registered root was observed on the first pass",
    ).toBe(true);

    handleBox.fn?.();
    await nextTick();
    const unobserved = FakeResizeObserver.instances.flatMap((ro) => ro.unobserved);
    expect(unobserved, "the departed root was unobserved").toContain(root);
  });

  it("re-senses with the live selector when the prop changes at runtime", async () => {
    // (S3-4 of the #1181 review) `selector` is read on every sense pass:
    // a runtime override must take effect on the NEXT pass without a
    // remount (the prop doc's promise). The list's handle carries no
    // getRows, so the band rides the selector path.
    const List = defineComponent({
      setup() {
        const registrar = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        const rootRef = ref<HTMLElement | null>(null);
        onMounted(() => registrar?.register({ getRoot: () => rootRef.value, getTotal: () => 10 }));
        return () =>
          h("div", { ref: rootRef }, [
            h("table", {}, [h("tbody", {}, Array.from({ length: 10 }, (_, i) => h("tr", { key: i }, `r${i}`)))]),
            // The only element the overridden selector matches.
            h("div", { class: "probe-row" }, "extra"),
          ]);
      },
    });
    const dockProps = reactive<Record<string, unknown>>({ selector: "tbody tr" });
    const scroller = mountScroller(() => h(List), dockProps);
    stubRows(scroller.container, 10, 0);
    rects.push(vi.spyOn(scroller.container.querySelector(".probe-row")!, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, right: 100, bottom: 40, width: 100, height: 40, x: 0, y: 0,
    } as DOMRect));
    stubRootRect(scroller.container, "table", -100, 1900);
    await scroller.scrollPass();
    // Ten stacked rows fill the band: range form, rows 1 through 10.
    expect(pillParts(scroller.pill()!)).toEqual(["Rows 1", "10 of 10"]);

    dockProps.selector = ".probe-row";
    await scroller.scrollPass();
    // The selector now matches ONLY the extra element — the band is its.
    expect(pillParts(scroller.pill()!)).toEqual(["Row 1 of 10"]);
  });

  it("disconnects every sensor on unmount (listeners, ROs, idle timer)", async () => {
    // The unmount-cleanup pin: the dock owns its sensors now, so it must
    // return the viewport to bare — scroll listener removed, every RO it
    // created disconnected, the pending idle timer cleared.
    FakeResizeObserver.instances = [];
    globalThis.ResizeObserver = FakeResizeObserver;

    // Capture scroll listeners on the ELEMENT prototype from the start
    // (the dock attaches during mount's post flush, before any handle
    // to the viewport element exists for method spies).
    const addedScroll: Array<[EventTarget, EventListener]> = [];
    const removedScroll: Array<[EventTarget, EventListener]> = [];
    const protoAdd = HTMLElement.prototype.addEventListener;
    const protoRemove = HTMLElement.prototype.removeEventListener;
    HTMLElement.prototype.addEventListener = function (this: HTMLElement, type: string, fn: EventListenerOrEventListenerObject, opts?: boolean | AddEventListenerOptions) {
      if (type === "scroll") addedScroll.push([this, fn as EventListener]);
      return protoAdd.call(this, type, fn, opts);
    };
    HTMLElement.prototype.removeEventListener = function (this: HTMLElement, type: string, fn: EventListenerOrEventListenerObject, opts?: boolean | EventListenerOptions) {
      if (type === "scroll") removedScroll.push([this, fn as EventListener]);
      return protoRemove.call(this, type, fn, opts);
    };

    try {
      const List = makeList({ rows: ROWS, total: 340 });
      const scroller = mountScroller(() => h(List), { idle: 300 });
      stubRows(scroller.container, ROWS, 0);
      stubRootRect(scroller.container, ".probe-table", -100, 1900);
      await scroller.scrollPass();
      scroller.setScrollTop(400);
      stubRows(scroller.container, ROWS, 400);
      await scroller.scrollPass();
      expect(scroller.pill()!.dataset.state).toBe("active");

      // Capture the idle timer the dock armed (spies pass through — the
      // recorded results are the real timer ids).
      const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
      scroller.setScrollTop(500);
      stubRows(scroller.container, ROWS, 500);
      await scroller.scrollPass();
      const idleArms = setTimeoutSpy.mock.calls
        .map((call, i) => ({ call, result: setTimeoutSpy.mock.results[i] }))
        .filter(({ call }) => call[1] === 300)
        .map(({ result }) => result.value);
      expect(idleArms.length).toBeGreaterThan(0);
      const idleId = idleArms[idleArms.length - 1]!;
      setTimeoutSpy.mockRestore();

      const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");
      mounts[0].app.unmount();

      // EVERY scroll listener the stack added on this viewport came off
      // with the same function reference — the container's own sensor,
      // the overlay scrollbar's and the dock's alike.
      const onViewport = addedScroll.filter(([target]) => target === scroller.viewport);
      expect(onViewport.length).toBeGreaterThan(0);
      const removedOnViewport = new Set(
        removedScroll.filter(([target]) => target === scroller.viewport).map(([, fn]) => fn),
      );
      for (const [, fn] of onViewport) {
        expect(removedOnViewport.has(fn)).toBe(true);
      }
      // Every RO in this test (the dock's and the container's) disconnected.
      expect(FakeResizeObserver.instances.length).toBeGreaterThan(0);
      expect(FakeResizeObserver.instances.every((ro) => ro.disconnected)).toBe(true);
      // The pending idle timer was cleared — not left to fire post-unmount.
      expect(clearTimeoutSpy.mock.calls.some(([id]) => id === idleId)).toBe(true);
      clearTimeoutSpy.mockRestore();
    } finally {
      HTMLElement.prototype.addEventListener = protoAdd;
      HTMLElement.prototype.removeEventListener = protoRemove;
    }
  });
});

describe("HkScrollProgressDock laziness levers", () => {
  /** Standalone harness: no container anywhere, so the dock must be
   *  handed a viewport to sense anything at all. */
  function mountStandalone(slot: () => ReturnType<typeof h>, dockProps: Record<string, unknown> = {}, provideAllowed?: boolean) {
    const Wrapper = defineComponent({
      setup() {
        if (provideAllowed !== undefined) provide(HK_SCROLL_PROGRESS_ALLOWED, provideAllowed);
        return () => h(HkScrollProgressDock, dockProps, { default: slot });
      },
    });
    return mountTree(h(Wrapper));
  }

  it("is lazy with no viewport anywhere (no provide, no pill, slot intact)", () => {
    let saw: unknown = "unset";
    let dockActive: unknown = "unset";
    const Probe = defineComponent({
      setup() {
        saw = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        dockActive = inject(HK_SCROLL_PROGRESS_DOCK_ACTIVE, false);
        return () => h("div", { class: "probe-standalone" }, "probe");
      },
    });
    const c = mountStandalone(() => h(Probe));
    expect(saw).toBeNull();
    // No dock activity marker over the subtree — an outer dock (if a
    // host ever adds one above) must not stand down for this lazy dock.
    expect(dockActive).toBe(false);
    expect(c.querySelector(".hk-scroll-progress-dock-scope")).toBeNull();
    expect(c.querySelector(".hk-scroll-progress-dock")).toBeNull();
    expect(c.querySelector(".probe-standalone")!.textContent).toBe("probe");
  });

  it("senses an explicitly handed viewport when standalone", async () => {
    let scrollTop = 0;
    const vp = document.createElement("div");
    document.body.appendChild(vp);
    Object.defineProperties(vp, {
      scrollHeight: { configurable: true, get: () => 2000 },
      clientHeight: { configurable: true, get: () => 400 },
      scrollTop: { configurable: true, get: () => scrollTop },
    });
    rects.push(vi.spyOn(vp, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, right: 300, bottom: 400, width: 300, height: 400, x: 0, y: 0,
    } as DOMRect));
    const List = makeList({ rows: ROWS, total: 340 });
    const c = mountStandalone(() => h(List), { viewport: vp });
    stubRows(c, ROWS, 0);
    stubRootRect(c, ".probe-table", -100, 1900);
    vp.dispatchEvent(new Event("scroll"));
    await flushSense();
    const pill = c.querySelector<HTMLElement>(".hk-scroll-progress-dock");
    expect(pill).not.toBeNull();
    // No host to teleport to: the pill renders IN PLACE inside the dock
    // scope (the consumer positions the scope).
    expect(pill!.closest(".hk-scroll-progress-dock-scope")).not.toBeNull();
    scrollTop = 400;
    stubRows(c, ROWS, 400);
    vp.dispatchEvent(new Event("scroll"));
    await flushSense();
    expect(pill!.dataset.state).toBe("active");
    expect(pillParts(pill!)).toEqual(["Rows 11", "20 of 340"]);
    vp.remove();
  });

  it("goes lazy when the shell master switch says not allowed", () => {
    let saw: unknown = "unset";
    const Probe = defineComponent({
      setup() {
        saw = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        return () => h("div", "probe");
      },
    });
    const c = mountStandalone(() => h(Probe), {}, false);
    expect(saw).toBeNull();
    expect(c.querySelector(".hk-scroll-progress-dock-scope")).toBeNull();
    expect(c.querySelector(".hk-scroll-progress-dock")).toBeNull();
  });

  it("stands a nested dock down: the outer dock serves, one pill total", async () => {
    // The static anti-double-pill rule: the enabled outer dock provides
    // DOCK_ACTIVE over its subtree; the inner dock injects it at setup
    // and goes inert (no provide, no pill). Lists under the inner dock
    // fall through to the outer registrar — one serving dock, one pill.
    const seen: unknown[] = [];
    const Probe = defineComponent({
      setup() {
        const registrar = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        const nested = inject(HK_SCROLL_PROGRESS_DOCK_ACTIVE, false);
        onMounted(() => {
          registrar?.register({ getRoot: () => null, getTotal: () => 7 });
          seen.push({ registrar, nested });
        });
        return () => h("div", "probe");
      },
    });
    const scroller = mountScroller(() =>
      h("div", [
        h(Probe),
        h(HkScrollProgressDock, { disabled: true }, { default: () => h(Probe) }),
        h(HkScrollProgressDock, {}, { default: () => h(Probe) }),
      ]),
    );
    await scroller.scrollPass();
    expect(seen.length).toBe(3);
    // (a) directly under the outer dock, (b) under an inner DISABLED
    // dock, (c) under an inner ENABLED dock — ALL resolve to the outer
    // dock's registrar identity: the disabled inner provides nothing and
    // the nested enabled inner stood down (its DOCK_ACTIVE marker true).
    for (const entry of seen) {
      expect((entry as { registrar: unknown }).registrar).not.toBeNull();
      expect((entry as { registrar: unknown }).registrar).toBe((seen[0] as { registrar: unknown }).registrar);
    }
    expect((seen[2] as { nested: unknown }).nested).toBe(true);
    // Exactly ONE pill element exists (the inner dock rendered none).
    expect(scroller.pills().length).toBe(1);
    // And exactly one scope (the inner dock left no wrapper behind).
    expect(scroller.scopes().length).toBe(1);
  });

  it("lets an explicit bounded inner dock take over its subtree", async () => {
    const seen: unknown[] = [];
    const Probe = defineComponent({
      setup() {
        const registrar = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        onMounted(() => seen.push(registrar));
        return () => h("div", "probe");
      },
    });
    const scroller = mountScroller(() =>
      h("div", [
        h(Probe),
        h(HkScrollProgressDock, { takeover: true }, { default: () => h(Probe) }),
      ]),
    );
    await nextTick();
    expect(seen).toHaveLength(2);
    expect(seen[0]).not.toBeNull();
    expect(seen[1]).not.toBeNull();
    // The inner list no longer falls through to the document/page registrar.
    expect(seen[1]).not.toBe(seen[0]);
    expect(scroller.scopes()).toHaveLength(2);
    expect(scroller.pills()).toHaveLength(2);
  });

  it("never lets takeover bypass the shell master switch", async () => {
    // MUT:takeover-shell-switch — `takeover` only overrides the NESTED dock
    // rule; the face-level allowed switch stays absolute. Dropping the
    // `shellAllowed &&` term would light a pill in a shell that forbade it.
    const seen: unknown[] = [];
    const Probe = defineComponent({
      setup() {
        const registrar = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        const nested = inject(HK_SCROLL_PROGRESS_DOCK_ACTIVE, false);
        onMounted(() => seen.push({ registrar, nested }));
        return () => h("div", "probe");
      },
    });
    const Forbidden = defineComponent({
      setup() {
        provide(HK_SCROLL_PROGRESS_ALLOWED, false);
        return () =>
          // Inside a container so the dock HAS a viewport to sense: without
          // one it goes lazy before the switch is even read, which would
          // mask the mutation.
          h(HkScrollContainer, {}, {
            default: () =>
              h("div", [h(Probe), h(HkScrollProgressDock, { takeover: true }, { default: () => h(Probe) })]),
          });
      },
    });
    const container = mountTree(h(Forbidden));
    await nextTick();
    expect(seen).toHaveLength(2);
    // Neither the outer dock nor the takeover dock provides anything.
    for (const entry of seen) {
      expect((entry as { registrar: unknown }).registrar).toBeNull();
      expect((entry as { nested: unknown }).nested).toBe(false);
    }
    expect(container.querySelector(".hk-scroll-progress-dock")).toBeNull();
    expect(container.querySelector(".hk-scroll-progress-dock-scope")).toBeNull();
  });
});

describe("HkAdminTablePage scroll-progress dock", () => {
  it("demotes to the outer registrar with progressDock:false", async () => {
    // The page's own dock is default-on and would shadow an outer
    // registrar (it IS the nearest provider) — the manual-registrar
    // harness below therefore runs the page DEMOTED (`progressDock:
    // false`), which is also the escape hatch a host uses to fall
    // through to its own dock. The default-on path is pinned by the
    // "mounts its own dock" test.
    const registered: Array<{ getRoot: () => HTMLElement | null; getTotal: () => number | undefined }> = [];
    const unregistered: unknown[] = [];
    const registrar: HkScrollProgressRegistrar = {
      register: (handle) => registered.push(handle),
      unregister: (handle) => unregistered.push(handle),
    };
    const Provider = defineComponent({
      setup() {
        provide(HK_SCROLL_PROGRESS_REGISTRAR, registrar);
        return () =>
          h(HkAdminTablePage, {
            title: "T",
            rows: [{ name: "a" }, { name: "b" }],
            columns: [{ key: "name", title: "Name" }],
            total: 99,
            progressDock: false,
          });
      },
    });
    const container = mountTree(h(Provider));
    expect(registered.length).toBe(1);
    expect(registered[0].getTotal()).toBe(99);
    // The table card is the row root — the element containing the rows.
    expect(registered[0].getRoot()).not.toBeNull();
    expect(registered[0].getRoot()!.contains(container.querySelector("table"))).toBe(true);

    // Unmount unregisters the SAME handle.
    mounts[0].app.unmount();
    expect(unregistered.length).toBe(1);
    expect(unregistered[0]).toBe(registered[0]);
  });

  it("mounts its own dock by default: the table registers with IT", () => {
    // The list large-component uses the dock directly (user direction
    // 2026-11-09): a probe INSIDE the page body must reach the page
    // dock's registrar. The page rides a container (the real admin
    // grammar) — the dock needs a viewport to sense, and it must be the
    // page's own dock that serves (the container publishes no registrar).
    let saw: unknown = "unset";
    const Probe = defineComponent({
      setup() {
        saw = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        return () => h("div", "probe");
      },
    });
    const container = mountTree(h(HkScrollContainer, {}, {
      default: () => h(HkAdminTablePage, {
        title: "T",
        rows: [{ name: "a" }],
        columns: [{ key: "name", title: "Name" }],
      }, {
        body: () => h("div", [h(Probe)]),
      }),
    }));
    expect(saw).not.toBeNull();
    // Exactly ONE dock scope: the page's own (the container adds none).
    expect(container.querySelectorAll(".hk-scroll-progress-dock-scope").length).toBe(1);

    // progressDock:false demotes the dock — the probe injects nothing.
    let sawOff: unknown = "unset";
    const ProbeOff = defineComponent({
      setup() {
        sawOff = inject(HK_SCROLL_PROGRESS_REGISTRAR, null);
        return () => h("div", "probe");
      },
    });
    const off = mountTree(h(HkScrollContainer, {}, {
      default: () => h(HkAdminTablePage, {
        title: "T",
        rows: [{ name: "a" }],
        columns: [{ key: "name", title: "Name" }],
        progressDock: false,
      }, {
        body: () => h("div", [h(ProbeOff)]),
      }),
    }));
    expect(sawOff).toBeNull();
    expect(off.querySelector(".hk-scroll-progress-dock-scope")).toBeNull();
  });

  it("renders its rows into the container viewport's pill end-to-end", async () => {
    // The real provide/inject path: the page's dock injects the
    // container's viewport + host, the table registers with the page
    // dock, and the pill's denominator is the page's declared total
    // (not the delivered rows).
    const instance = ref<{ refresh: () => void } | null>(null);
    let scrollTop = 0;
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(HkScrollContainer, { ref: instance as never }, {
            default: () =>
              h(HkAdminTablePage, {
                title: "T",
                rows: Array.from({ length: 30 }, (_, i) => ({ name: `r${i}` })),
                columns: [{ key: "name", title: "Name" }],
                total: 500,
              }),
          });
      },
    });
    const container = mountTree(h(Wrapper));
    const viewport = container.querySelector<HTMLElement>(".hk-scroll-container-viewport")!;
    Object.defineProperties(viewport, {
      scrollHeight: { configurable: true, get: () => 4000 },
      clientHeight: { configurable: true, get: () => 400 },
      scrollWidth: { configurable: true, get: () => 300 },
      clientWidth: { configurable: true, get: () => 300 },
      scrollLeft: { configurable: true, get: () => 0 },
      scrollTop: { configurable: true, get: () => scrollTop },
    });
    rects.push(vi.spyOn(viewport, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, right: 300, bottom: 400, width: 300, height: 400, x: 0, y: 0,
    } as DOMRect));
    // The list root is HkTable's own host element — the table
    // self-registers (the page only forwards the total).
    const table = container.querySelector("table");
    expect(table).not.toBeNull();
    const cardHost = container.querySelector<HTMLElement>(".hk-table-host")!;
    expect(cardHost.contains(table!)).toBe(true);
    rects.push(vi.spyOn(cardHost, "getBoundingClientRect").mockReturnValue({
      left: 0, top: -200, right: 300, bottom: 3800, width: 300, height: 4000, x: 0, y: -200,
    } as DOMRect));
    container.querySelectorAll<HTMLElement>("tbody tr").forEach((row, i) => {
      const top = i * 40 - 200;
      rects.push(vi.spyOn(row, "getBoundingClientRect").mockReturnValue({
        left: 0, top, right: 300, bottom: top + 40, width: 300, height: 40, x: 0, y: top,
      } as DOMRect));
    });
    scrollTop = 200;
    viewport.dispatchEvent(new Event("scroll"));
    await flushSense();
    const pill = container.querySelector<HTMLElement>(".hk-scroll-progress-dock");
    expect(pill).not.toBeNull();
    // First visible row #6 over the DECLARED total — the delivered rows
    // (30) never override the page's server count.
    expect(pillParts(pill!)).toEqual(["Rows 6", "15 of 500"]);
  });
});


describe("HkCardList scroll-progress registration", () => {
  it("registers its list root, rows and total with the provided registrar", async () => {
    const registered: Array<{ getRoot: () => HTMLElement | null; getTotal: () => number | undefined; getRows?: () => readonly Element[] | undefined }> = [];
    const unregistered: unknown[] = [];
    const registrar: HkScrollProgressRegistrar = {
      register: (handle) => registered.push(handle),
      unregister: (handle) => unregistered.push(handle),
    };
    const Provider = defineComponent({
      setup() {
        provide(HK_SCROLL_PROGRESS_REGISTRAR, registrar);
        return () =>
          h(HkCardList, { total: 42 }, {
            default: () => [
              h(HkListRow, { key: "a", title: "a" }),
              h(HkListRow, { key: "b", title: "b" }),
              // A non-row child (a bare div a host slipped in) must not
              // count as a data row — getRows filters to .hk-list-row.
              h("div", { key: "spacer", class: "h-2" }),
            ],
          });
      },
    });
    const container = mountTree(h(Provider));
    expect(registered.length).toBe(1);
    expect(registered[0].getTotal()).toBe(42);
    // The list element is the row root — the element containing the rows.
    const root = registered[0].getRoot()!;
    expect(root).not.toBeNull();
    expect(root.classList.contains("hk-card-list")).toBe(true);
    expect(root.querySelectorAll(".hk-list-row")).toHaveLength(2);
    // getRows hands the pill the HkListRow children only (the spacer
    // div is excluded) — the section-band precision HkTable carries,
    // mirrored for card lists.
    const rows = registered[0].getRows!();
    expect(rows).toBeDefined();
    expect(rows!).toHaveLength(2);
    expect(rows!.every((el) => el.classList.contains("hk-list-row"))).toBe(true);

    // Unmount unregisters the SAME handle.
    mounts[0].app.unmount();
    expect(unregistered.length).toBe(1);
    expect(unregistered[0]).toBe(registered[0]);
  });

  it("keeps the handle honest across the empty-slot lifecycle (rows→empty→rows)", async () => {
    // The list element unmounts when the empty slot renders: the handle
    // must read a NULL root (the pill's hidden precondition — never a
    // stale detached element), and a re-render must recover a fresh
    // connected list under the SAME handle.
    const registered: Array<HkScrollProgressHandle> = [];
    const registrar: HkScrollProgressRegistrar = {
      register: (handle) => registered.push(handle),
      unregister: () => {},
    };
    const hasRows = ref(true);
    const Provider = defineComponent({
      setup() {
        provide(HK_SCROLL_PROGRESS_REGISTRAR, registrar);
        return () =>
          h(HkCardList, { total: 9 }, {
            default: () => (hasRows.value ? [h(HkListRow, { key: "a", title: "a" })] : []),
            empty: () => h("div", {}, "empty"),
          });
      },
    });
    mountTree(h(Provider));
    const handle = registered[0]!;
    expect(handle.getRoot()).not.toBeNull();
    expect(handle.getRows!()).toHaveLength(1);

    // Rows → empty: the ref clears with the element (no stale root).
    hasRows.value = false;
    await nextTick();
    expect(handle.getRoot()).toBeNull();
    expect(handle.getRows!()).toHaveLength(0);
    expect(handle.getTotal()).toBe(9); // the prop stays live

    // Empty → rows: the same handle recovers a fresh connected list.
    hasRows.value = true;
    await nextTick();
    const root = handle.getRoot()!;
    expect(root).not.toBeNull();
    expect(root.isConnected).toBe(true);
    expect(root.classList.contains("hk-card-list")).toBe(true);
    expect(handle.getRows!()).toHaveLength(1);
  });

  it("renders its rows into the container viewport's pill end-to-end", async () => {
    // The real provide/inject path: a card list inside a dock-in-
    // container registers itself, and the pill's denominator is the
    // list's declared total (not the delivered rows) — the same
    // end-to-end contract the table page carries.
    const list = h(HkCardList, {
      total: 500,
    }, {
      default: () => Array.from({ length: 30 }, (_, i) =>
        h(HkListRow, { key: i, title: `r${i}` })),
    });
    let scrollTop = 0;
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(HkScrollContainer, {}, { default: () => h(HkScrollProgressDock, {}, { default: () => list }) });
      },
    });
    const container = mountTree(h(Wrapper));
    const viewport = container.querySelector<HTMLElement>(".hk-scroll-container-viewport")!;
    Object.defineProperties(viewport, {
      scrollHeight: { configurable: true, get: () => 4000 },
      clientHeight: { configurable: true, get: () => 400 },
      scrollWidth: { configurable: true, get: () => 300 },
      clientWidth: { configurable: true, get: () => 300 },
      scrollLeft: { configurable: true, get: () => 0 },
      scrollTop: { configurable: true, get: () => scrollTop },
    });
    rects.push(vi.spyOn(viewport, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, right: 300, bottom: 400, width: 300, height: 400, x: 0, y: 0,
    } as DOMRect));
    const listRoot = container.querySelector<HTMLElement>(".hk-card-list")!;
    expect(listRoot).not.toBeNull();
    rects.push(vi.spyOn(listRoot, "getBoundingClientRect").mockReturnValue({
      left: 0, top: -200, right: 300, bottom: 3800, width: 300, height: 4000, x: 0, y: -200,
    } as DOMRect));
    container.querySelectorAll<HTMLElement>(".hk-list-row").forEach((row, i) => {
      const top = i * 40 - 200;
      rects.push(vi.spyOn(row, "getBoundingClientRect").mockReturnValue({
        left: 0, top, right: 300, bottom: top + 40, width: 300, height: 40, x: 0, y: top,
      } as DOMRect));
    });
    scrollTop = 200;
    viewport.dispatchEvent(new Event("scroll"));
    await flushSense();
    const pill = container.querySelector<HTMLElement>(".hk-scroll-progress-dock");
    expect(pill).not.toBeNull();
    // First visible row #6 over the DECLARED total — the delivered 30
    // rows never override the list's server count.
    expect(pillParts(pill!)).toEqual(["Rows 6", "15 of 500"]);
  });
});


// ── Jump surface (user direction 2026-11-30) ─────────────────────────
// The pill is a real trigger now: hover/click opens a popover (mobile:
// sheet) with the band, a scrub slider and a row field; the pill
// captures its own clicks (no pass-through to the rows underneath).
describe("HkScrollProgressDock jump surface", () => {
  /** Like mountScroller, but the viewport's scrollTop is SETTABLE (the
   *  jump executor writes it — strict-mode assignment throws on a
   *  getter-only override) and the helpers target the teleported
   *  popover panel. Geometry stubs mirror stubRows/stubRootRect but
   *  re-derive from the CURRENT scroll cell on every call. */
  function mountInteractive(rowsCount: number, total?: number) {
    let top = 0;
    let lastScrollTo: { top?: number; behavior?: string } | null = null;
    const List = makeList({ rows: rowsCount, total });
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(HkScrollContainer, {}, {
            default: () => h(HkScrollProgressDock, {}, { default: () => h(List) }),
          });
      },
    });
    const container = mountTree(h(Wrapper));
    const viewport = container.querySelector<HTMLElement>(".hk-scroll-container-viewport");
    if (!viewport) throw new Error("container did not render its viewport");
    Object.defineProperties(viewport, {
      scrollHeight: { configurable: true, get: () => 2000 },
      clientHeight: { configurable: true, get: () => 400 },
      scrollWidth: { configurable: true, get: () => 300 },
      clientWidth: { configurable: true, get: () => 300 },
      scrollLeft: { configurable: true, get: () => 0, set: () => {} },
      scrollTop: {
        configurable: true,
        get: () => top,
        set: (v: number) => {
          top = v;
        },
      },
      // The jump executor lands through `vp.scrollTo({ top })` (the
      // container's own jump shape); happy-dom's builtin is a no-op. The
      // last call's options are captured so tests can assert the
      // BEHAVIOR argument too (R4: `"instant"` had no pin — a dropped
      // behavior arg stayed green).
      scrollTo: {
        configurable: true,
        writable: true,
        value: (options: { top?: number; behavior?: string }) => {
          lastScrollTo = options;
          if (options && typeof options.top === "number") top = options.top;
        },
      },
      // The offset walk (layoutOffset) starts at the frame itself — pin
      // its layout position so `laidOffsetWithin(row, vp)` sums
      // deterministically instead of reading happy-dom defaults.
      offsetTop: { configurable: true, get: () => 0 },
      offsetLeft: { configurable: true, get: () => 0 },
      offsetParent: { configurable: true, get: () => null },
    });
    rects.push(vi.spyOn(viewport, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, right: 300, bottom: 400, width: 300, height: 400, x: 0, y: 0,
    } as DOMRect));
    return {
      container,
      viewport,
      top: () => top,
      lastScrollTo: () => lastScrollTo,
      pill: () => {
        const pill = container.querySelector<HTMLElement>(".hk-scroll-progress-dock");
        if (!pill) throw new Error("pill missing");
        return pill;
      },
      panel: () => document.querySelector<HTMLElement>(".hk-scroll-progress-dock-jump"),
      dialog: () => document.querySelector<HTMLElement>(".hk-popover-panel"),
      field: () => document.querySelector<HTMLInputElement>(".hk-scroll-progress-dock-jump .hk-number-input-field"),
      go: () => document.querySelector<HTMLButtonElement>(".hk-scroll-progress-dock-jump .hk-btn"),
      slider: () => document.querySelector<HTMLElement>(".hk-scroll-progress-dock-jump .hk-slider"),
      /** 40px rows stacked from the content top; the registered root
       *  (the list's wrapper div) spans the whole content. The offset
       *  chain (row → viewport, layout space) rides the SAME numbers so
       *  `laidOffsetWithin` — the jump executor's primary path — reads
       *  the zoom-1 truth happy-dom's non-layout cannot produce. */
      stubGeometry(cur: number) {
        container.querySelectorAll<HTMLElement>("tr").forEach((row, i) => {
          const rtop = i * 40 - cur;
          rects.push(vi.spyOn(row, "getBoundingClientRect").mockReturnValue({
            left: 0, top: rtop, right: 100, bottom: rtop + 40, width: 100, height: 40, x: 0, y: rtop,
          } as DOMRect));
          Object.defineProperties(row, {
            offsetTop: { configurable: true, get: () => i * 40 },
            offsetLeft: { configurable: true, get: () => 0 },
            offsetParent: { configurable: true, get: () => viewport },
          });
        });
        const table = container.querySelector<HTMLElement>(".probe-table");
        if (!table) throw new Error("probe table missing");
        rects.push(vi.spyOn(table.parentElement!, "getBoundingClientRect").mockReturnValue({
          left: 0, top: -cur, right: 100, bottom: 2000 - cur, width: 100, height: 2000, x: 0, y: -cur,
        } as DOMRect));
      },
      /** The zoom split layoutGeometry documents: drawn boxes scale by
       *  `k` (transforms/zoom), the offset chain does not. Rows drawn at
       *  three× but LAID OUT at 40px — the jump must land by layout
       *  math, so the drawn boxes are decoys.
       *  MUT:zoom-naive (naive drawn-box math lands 1320 where 440 is
       *  correct — replayed red by author and R3/R5). */
      stubGeometryZoomed(cur: number, k: number) {
        this.stubGeometry(cur);
        container.querySelectorAll<HTMLElement>("tr").forEach((row, i) => {
          const rtop = (i * 40 - cur) * k;
          rects.push(vi.spyOn(row, "getBoundingClientRect").mockReturnValue({
            left: 0, top: rtop, right: 100 * k, bottom: rtop + 40 * k, width: 100 * k, height: 40 * k, x: 0, y: rtop,
          } as DOMRect));
        });
      },
      async scrollPass() {
        viewport.dispatchEvent(new Event("scroll"));
        await flushSense();
      },
      async openByClick() {
        this.pill().click();
        await flushSense();
      },
    };
  }

  it("is a real trigger: role, aria wiring, and it keeps its own clicks", async () => {
    const sc = mountInteractive(40, 340);
    sc.stubGeometry(0);
    await sc.scrollPass();
    const pill = sc.pill();
    expect(pill.getAttribute("role")).toBe("button");
    expect(pill.getAttribute("tabindex")).toBe("0");
    expect(pill.getAttribute("aria-haspopup")).toBe("dialog");
    expect(pill.getAttribute("aria-expanded")).toBe("false");
    expect(pill.getAttribute("aria-label")).toBe("Jump to row");
    // The old bug shape: the pill was pointer-events:none, so a click on
    // it LANDED on the row underneath (an app copy-toast fired from a
    // pill click). Two layers pin the fix: (a) the pill is a hit target
    // at all — the `pointer-events: auto` SCSS text pin (happy-dom does
    // not lay out, so that layer is textual); (b) the pill's own click
    // handler stops propagation, asserted here against the pill's
    // PARENT — the teleport HOST, the first ancestor a pill click can
    // actually reach (the row is never an ancestor of the teleported
    // pill, so a row-listener canary would be vacuous — R3 M4).
    // MUT:M4 (R3 replay: stopPropagation removed → this red)
    const host = pill.parentElement!;
    const hostClick = vi.fn();
    host.addEventListener("click", hostClick);
    pill.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(hostClick).not.toHaveBeenCalled();
    expect(pill.getAttribute("aria-expanded")).toBe("true");
    // The jump panel mounts in the overlay root (the popover's
    // teleport), never inside the list.
    // comment-gate-ok: placement is owned by HkPopover's own teleport
    // contract (its rootzoom/aboveChrome tests); this assert pins only
    // the dock-side containment, no dock mutation reaches it.
    expect(sc.panel()).not.toBeNull();
    expect(sc.container.contains(sc.panel()!)).toBe(false);
    host.removeEventListener("click", hostClick);
  });

  it("does not open on a synthesized pointerenter without hover capability", async () => {
    // The touch contract: a touch pointer's synthesized pointerenter
    // must NOT open the panel — touch opens through click, which pins;
    // a hover-opened sheet would fight its own synthetic leave. NOTE:
    // happy-dom's matchMedia answers TRUE for every query, so the
    // touch-like environment must be stubbed explicitly, not assumed
    // (R3 M12: the negative side of this gate had no pin).
    __teardownMediaQueries();
    const mqlSpy = vi.spyOn(window, "matchMedia").mockImplementation((() => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia);
    try {
      const sc = mountInteractive(40, 340);
      sc.stubGeometry(0);
      await sc.scrollPass();
      const pill = sc.pill();
      pill.dispatchEvent(new PointerEvent("pointerenter"));
      await nextTick();
      expect(pill.getAttribute("aria-expanded")).toBe("false");
      expect(sc.panel()).toBeNull();
      // The tap itself still opens (pinned): the touch open path.
      pill.click();
      await flushSense();
      expect(pill.getAttribute("aria-expanded")).toBe("true");
    } finally {
      __teardownMediaQueries();
      mqlSpy.mockRestore();
    }
  });

  it("re-checks ownership when the band moves under an open unpinned panel", async () => {
    // R3 2026-11-30: a scroll / list reload can strand the pointer off
    // both surfaces without any enter/leave — the band watch re-arms
    // the ownership check so the surface does not linger ownerless.
    // MUT:M10b (R3: watch body voided → this red; replayed by author)
    __teardownMediaQueries();
    const mqlSpy = vi.spyOn(window, "matchMedia").mockImplementation(((query: string) => ({
      matches: query === "(hover: hover) and (pointer: fine)",
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia);
    try {
      const sc = mountInteractive(40, 340);
      sc.stubGeometry(0);
      await sc.scrollPass();
      const pill = sc.pill();
      pill.dispatchEvent(new PointerEvent("pointerenter"));
      await nextTick();
      expect(pill.getAttribute("aria-expanded")).toBe("true");
      // The pointer travels into the panel (cancelling the open-edge
      // timer) and then content moves under it — no leave ever fires.
      sc.dialog()!.dispatchEvent(new MouseEvent("mouseenter"));
      sc.viewport.scrollTop = 400;
      sc.stubGeometry(400);
      await sc.scrollPass();
      await new Promise((resolve) => setTimeout(resolve, 220));
      expect(pill.getAttribute("aria-expanded")).toBe("false");
    } finally {
      __teardownMediaQueries();
      mqlSpy.mockRestore();
    }
  });

  it("jumps via the row field + Go button and closes on commit", async () => {
    const sc = mountInteractive(40, 340);
    sc.stubGeometry(0);
    await sc.scrollPass();
    await sc.openByClick();
    const input = sc.field();
    expect(input).not.toBeNull();
    input!.value = "12";
    input!.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    sc.go()!.click();
    await nextTick();
    // Row 12's top edge at the viewport top: scrollTop = (12-1)*40.
    expect(sc.top()).toBe(11 * 40);
    // The commit closes the surface so the destination is visible.
    expect(sc.pill().getAttribute("aria-expanded")).toBe("false");
  });

  it("Enter in the panel commits the field value too", async () => {
    const sc = mountInteractive(40, 340);
    sc.stubGeometry(0);
    await sc.scrollPass();
    await sc.openByClick();
    sc.field()!.value = "7";
    sc.field()!.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    sc.panel()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await nextTick();
    expect(sc.top()).toBe(6 * 40);
    expect(sc.pill().getAttribute("aria-expanded")).toBe("false");
  });

  it("clamps the jump to the loaded rows (a declared total is not scrollable yet)", async () => {
    const sc = mountInteractive(40, 500);
    sc.stubGeometry(0);
    await sc.scrollPass();
    await sc.openByClick();
    sc.field()!.value = "400";
    sc.field()!.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    sc.go()!.click();
    await nextTick();
    // Row 400 does not exist: the jump parks at the last loaded row.
    // MUT:M3 (R3: clamp removed → this red)
    expect(sc.top()).toBe(39 * 40);
  });

  it("jumps in layout space: a drawn-box zoom must not scale the landing", async () => {
    // The wheel audit (2026-11-30): the drawn-box delta is `k` times too
    // large at root zoom `k` — the family's layoutGeometry doc states it
    // verbatim, and HkScrollContainer.scrollToElement targets the layout
    // offset for exactly this reason. Rows DRAWN at 3× but LAID OUT at
    // 40px: the landing must be the layout number (the drawn boxes are
    // decoys — the naive `scrollTop += drawn delta` writes 1320 here).
    const sc = mountInteractive(40, 340);
    sc.stubGeometryZoomed(0, 3);
    await sc.scrollPass();
    await sc.openByClick();
    sc.field()!.value = "12";
    sc.field()!.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    sc.go()!.click();
    await nextTick();
    expect(sc.top()).toBe(11 * 40);
    // The landing is instant, not "auto": a bare dict falls back to the
    // used `scroll-behavior`, which a consumer stylesheet could set to
    // smooth — that would animate the scrub's every tick.
    expect(sc.lastScrollTo()?.behavior).toBe("instant");
  });

  it("falls back to the drawn-box math when the offset chain cannot be summed", async () => {
    // An offset walk that cannot be summed (an undefined offset in the
    // chain — layoutGeometry's `<svg>` boundary analogue) must engage the
    // drawn-box fallback, not drop the jump. At zoom 1 the fallback lands
    // the same number the primary path would (R2 2026-11-30: this path
    // had no pin — a +999999 poison stayed green).
    const sc = mountInteractive(40, 340);
    // A non-zero starting offset makes the pin a FORMULA pin, not just a
    // branch pin (R4): at zoom 1 primary and fallback land identically,
    // but only the real drawn-box formula — current offset PLUS the
    // drawn delta — lands 440 from a 137 start. A fallback that ignores
    // the current offset (absolute rect.top) lands 303; the +999999
    // poison lands 1000576. Both mutants must read red here.
    sc.viewport.scrollTop = 137;
    sc.stubGeometry(137);
    sc.container.querySelectorAll<HTMLElement>("tr").forEach((row) => {
      Object.defineProperty(row, "offsetTop", { configurable: true, get: () => undefined });
    });
    await sc.scrollPass();
    await sc.openByClick();
    sc.field()!.value = "12";
    sc.field()!.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    sc.go()!.click();
    await nextTick();
    expect(sc.top()).toBe(11 * 40);
    // MUT:fallback-nan (poisoning the fallback with +999999 → this red)
  });

  it("jumps live while the slider scrubs and keeps the panel open", async () => {
    const sc = mountInteractive(40, 40);
    sc.stubGeometry(0);
    await sc.scrollPass();
    await sc.openByClick();
    const track = sc.slider();
    expect(track).not.toBeNull();
    rects.push(vi.spyOn(track!, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 0, right: 200, bottom: 18, width: 200, height: 18, x: 0, y: 0,
    } as DOMRect));
    track!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 100, pointerId: 1, pointerType: "mouse" }));
    window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1 }));
    await nextTick();
    // The scrub jumped the band (mid-rail press of a 40-row list lands
    // past the first row) and the panel is STILL open — the drag is the
    // travel; dismissing it under the pointer would fight the gesture.
    expect(sc.top()).toBeGreaterThan(0);
    expect(sc.pill().getAttribute("aria-expanded")).toBe("true");
  });

  it("Escape closes the pinned panel", async () => {
    const sc = mountInteractive(40, 340);
    sc.stubGeometry(0);
    await sc.scrollPass();
    await sc.openByClick();
    expect(sc.pill().getAttribute("aria-expanded")).toBe("true");
    sc.dialog()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await nextTick();
    expect(sc.pill().getAttribute("aria-expanded")).toBe("false");
  });

  it("Space toggles the panel from the keyboard too", async () => {
    const sc = mountInteractive(40, 340);
    sc.stubGeometry(0);
    await sc.scrollPass();
    sc.pill().dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    await nextTick();
    expect(sc.pill().getAttribute("aria-expanded")).toBe("true");
    expect(sc.panel()).not.toBeNull();
    // The keyboard path pins (like click): a second toggle closes.
    sc.pill().dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    await nextTick();
    expect(sc.pill().getAttribute("aria-expanded")).toBe("false");
  });

  it("leaves no panel behind when unmounted while open", async () => {
    const sc = mountInteractive(40, 340);
    sc.stubGeometry(0);
    await sc.scrollPass();
    await sc.openByClick();
    expect(sc.panel()).not.toBeNull();
    mounts[0].app.unmount();
    await nextTick();
    // The popover's unmount cleanup (registry handle, overlay panel)
    // must release with the pill — no dead jump panel may survive it.
    expect(document.querySelector(".hk-scroll-progress-dock-jump")).toBeNull();
    expect(document.querySelector(".hk-popover-panel")).toBeNull();
  });

  it("closes a hover-opened panel that has no pointer owner (no leave event)", async () => {
    // R2 2026-11-30: the flag-only ownership check admitted an "open,
    // no owner" state — the open edge armed nothing, so a panel whose
    // pointer vanished without a leave event (content shifted under a
    // stationary pointer) lingered until the next click. The open edge
    // arms the ownership check now, and the freshness gate keeps stale
    // flags from claiming ownership.
    __teardownMediaQueries();
    const mqlSpy = vi.spyOn(window, "matchMedia").mockImplementation(((query: string) => ({
      matches: query === "(hover: hover) and (pointer: fine)",
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia);
    try {
      const sc = mountInteractive(40, 340);
      sc.stubGeometry(0);
      await sc.scrollPass();
      const pill = sc.pill();
      pill.dispatchEvent(new PointerEvent("pointerenter"));
      await nextTick();
      expect(pill.getAttribute("aria-expanded")).toBe("true");
      // No leave ever fires: the grace elapses with no owner and the
      // panel closes itself.
      await new Promise((resolve) => setTimeout(resolve, 220));
      expect(pill.getAttribute("aria-expanded")).toBe("false");
    } finally {
      __teardownMediaQueries();
      mqlSpy.mockRestore();
    }
  });

  it("opens as a bottom sheet on mobile viewports", async () => {
    const prevWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    try {
      const sc = mountInteractive(40, 340);
      sc.stubGeometry(0);
      await sc.scrollPass();
      await sc.openByClick();
      const dialog = sc.dialog()!;
      expect(dialog.classList.contains("hk-is-sheet")).toBe(true);
      // The sheet carries a scrim (tap to dismiss); the anchored panel
      // has none.
      expect(document.querySelector(".hk-popover-scrim")).not.toBeNull();
    } finally {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: prevWidth });
    }
  });

  it("hover opens immediately, survives the pill↔panel trip, closes on leave", async () => {
    // Reset the shared matchMedia registry, then stub hover-capable for
    // THIS test (the pill's useMediaQuery("(hover: hover)…") reads it at
    // setup; happy-dom's default answer is false = touch-like).
    __teardownMediaQueries();
    const mqlSpy = vi.spyOn(window, "matchMedia").mockImplementation(((query: string) => ({
      matches: query === "(hover: hover) and (pointer: fine)",
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia);
    try {
      const sc = mountInteractive(40, 340);
      sc.stubGeometry(0);
      await sc.scrollPass();
      const pill = sc.pill();
      // Enter: opens IMMEDIATELY (no delay), unpinned.
      pill.dispatchEvent(new PointerEvent("pointerenter"));
      await nextTick();
      expect(pill.getAttribute("aria-expanded")).toBe("true");
      expect(sc.panel()).not.toBeNull();
      // Leaving the pill starts the grace; entering the panel cancels
      // it — the pointer trip pill→panel never closes the surface.
      // MUT:M14 (panel enter without cancelHoverGrace → this red)
      pill.dispatchEvent(new PointerEvent("pointerleave"));
      sc.dialog()!.dispatchEvent(new MouseEvent("mouseenter"));
      await new Promise((resolve) => setTimeout(resolve, 220));
      expect(pill.getAttribute("aria-expanded")).toBe("true");
      // Leaving both surfaces closes after the grace.
      sc.dialog()!.dispatchEvent(new MouseEvent("mouseleave"));
      await new Promise((resolve) => setTimeout(resolve, 220));
      expect(pill.getAttribute("aria-expanded")).toBe("false");
    } finally {
      __teardownMediaQueries();
      mqlSpy.mockRestore();
    }
  });
});

// ── SCSS contract (textual pins — happy-dom does not lay out) ────────
// The house style pins sheet claims with readFileSync probes
// (HkButton.test.tsx icon-only precedent): these guard the paint
// decisions the DOM tests cannot see.
const scss = readFileSync(join(__dirname, "HkScrollProgressDock.scss"), "utf-8").replace(/\r\n/g, "\n");

describe("HkScrollProgressDock SCSS contract", () => {
  it("hides by display:none, never just transparency", () => {
    const hidden = scss.match(/&\[data-state="hidden"\]\s*{[^}]*}/)?.[0] ?? "";
    expect(hidden, "hidden-state rule must exist").toBeTruthy();
    expect(hidden).toContain("display: none");
  });

  it("fades via a 200ms opacity transition on the pill itself", () => {
    const rule = scss.match(/\.hk-scroll-progress-dock\s*{[^}]*}/)?.[0] ?? "";
    expect(rule, "pill rule must exist").toBeTruthy();
    expect(rule).toContain("transition: opacity 200ms ease");
    // The pill is the jump surface's trigger (2026-11-30): it captures
    // its own clicks — the old decorative pass-through let them land on
    // whatever row sat underneath (an app copy-toast fired from a pill
    // click) — and hover must be able to surface it at all.
    // TEXT PIN (happy-dom does not lay out): the behavioral layer of
    // this contract is pinned by the host-listener click test in the
    // jump-surface describe, not here.
    // MUT:M1 (R3: `pointer-events: auto` line deleted → this pin red)
    expect(rule).toContain("pointer-events: auto");
    expect(rule).toContain("cursor: pointer");
  });

  it("reveals the idle pill on hover, keyboard focus and an open panel", () => {
    // Idle is opacity 0 but must stay findable: the trigger affordance
    // works without a prior scroll. (The combined selector is matched
    // directly — the pill rule slice stops at its first nested block.)
    const reveal = scss.match(/&:hover,\s*&:focus-visible,\s*&\.is-open\s*{[^}]*}/)?.[0] ?? "";
    expect(reveal, "hover/focus/open reveal rule must exist").toBeTruthy();
    expect(reveal).toContain("opacity: 1");
    expect(scss).toContain("&:focus-visible {\n    outline: 2px solid var(--hi-border-color-focus");
  });

  it("carries the jump panel styles (strip width, sheet-agnostic body)", () => {
    const panel = scss.match(/\.hk-scroll-progress-dock-jump\s*{[^}]*}/)?.[0] ?? "";
    expect(panel, "jump panel rule must exist").toBeTruthy();
    expect(panel).toContain("width: 264px");
    // The mobile sheet spans the viewport: the strip width AND its
    // viewport clamp must both reset under `.hk-is-sheet` (the
    // HkNotificationBell #1333 round-2 precedent — a surviving clamp
    // shrinks the sheet body into a centred block with dead bands).
    const sheet = scss.match(/\.hk-is-sheet &\s*{[^}]*}/)?.[0] ?? "";
    expect(sheet, "sheet override rule must exist").toBeTruthy();
    expect(sheet).toContain("max-width: none");
    expect(scss).toContain(".hk-scroll-progress-dock-jump-position");
    expect(scss).toContain(".hk-scroll-progress-dock-jump-row");
  });

  it("hangs bottom-center with the safe-area inset and the autotag z-tier", () => {
    const rule = scss.match(/\.hk-scroll-progress-dock\s*{[^}]*}/)?.[0] ?? "";
    expect(rule).toContain("position: absolute");
    expect(rule).toContain("left: 50%");
    expect(rule).toContain("max(var(--space-10), env(safe-area-inset-bottom, 0px))");
    expect(rule).toContain("z-index: 6");
  });

  it("steps the ink up one token (2xs -> xs) with matching padding", () => {
    // User direction 2026-11-09: the sentence was too small — one token
    // up, still a small dock (deliberately NOT text-sm).
    const rule = scss.match(/\.hk-scroll-progress-dock\s*{[^}]*}/)?.[0] ?? "";
    expect(rule).toContain("font-size: var(--text-xs, 0.75rem)");
    expect(rule).not.toContain("--text-2xs");
    expect(rule).toContain("padding: var(--space-4) var(--space-10)");
    // The pill is a flex row now: text halves and the arrow on one line.
    expect(rule).toContain("display: inline-flex");
    expect(rule).toContain("align-items: center");
    expect(rule).toContain("gap: var(--space-2)");
    expect(rule).toContain("white-space: nowrap");
  });

  it("keeps letter-spacing on the text halves only (the arrow never tracks)", () => {
    const pillRule = scss.match(/\.hk-scroll-progress-dock\s*{[^}]*}/)?.[0] ?? "";
    expect(pillRule).not.toContain("letter-spacing");
    const textRule = scss.match(/\.hk-scroll-progress-dock-text\s*{[^}]*}/)?.[0] ?? "";
    expect(textRule).toContain("letter-spacing: 0.04em");
  });

  it("sizes the arrow at 1em and flips it under RTL", () => {
    const arrow = scss.match(/\.hk-scroll-progress-dock-arrow\s*{[^}]*}/)?.[0] ?? "";
    expect(arrow).toContain("width: 1em");
    expect(arrow).toContain("height: 1em");
    const rtl = scss.match(/\[dir="rtl"\] \.hk-scroll-progress-dock-arrow\s*{[^}]*}/)?.[0] ?? "";
    expect(rtl, "RTL flip rule must exist").toBeTruthy();
    expect(rtl).toContain("transform: scaleX(-1)");
  });

  it("wraps the slot in a display:contents scope", () => {
    const scope = scss.match(/\.hk-scroll-progress-dock-scope\s*{[^}]*}/)?.[0] ?? "";
    expect(scope, "scope rule must exist").toBeTruthy();
    expect(scope).toContain("display: contents");
  });

  it("drops the fade entirely under prefers-reduced-motion", () => {
    const reduced = scss.match(/@media \(prefers-reduced-motion: reduce\)\s*{[^}@]*{[^}]*}\s*}/)?.[0] ?? "";
    expect(reduced, "reduced-motion block must exist").toBeTruthy();
    expect(reduced).toContain("transition: none");
  });
});
