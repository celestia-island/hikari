/**
 * Behaviour pins for `HkSurfaceHost` — the host half of the surface contract.
 *
 * The SSR suite (`HkSurfaceHost.ssr.test.tsx`) proves the host renders on a
 * server and produces the parity dump. THIS file proves the four things that
 * make it a HOST rather than a renderer, each of which was a chest-application
 * decision before the component was upstreamed:
 *
 *   MUT:surface-on-action — the injected `onAction` is the action sink, and it
 *     receives the event name with its context RESOLVED against the local
 *     data model (not the pointers);
 *   MUT:surface-patches — the reply's patches reach the page;
 *   MUT:surface-is-gone — a failure the host calls "gone" renders the expired card,
 *     and any other failure reaches `onError` (never swallowed);
 *   MUT:surface-revision — a revision mismatch renders the error card and no frame.
 *
 * Mounted with the same `createApp` + happy-dom helper the rest of this suite
 * uses: `@vue/test-utils` is deliberately not a dependency of this package.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  h,
  nextTick,
  ref,
  type App,
  type VNode,
} from "vue";

import { SURFACE_CATALOG_REVISION } from "../generated/CatalogRevision";
import type { ComponentNodeView } from "../generated/ComponentNodeView";
import type { SurfaceMessage } from "../generated/SurfaceMessage";
import { HkSurfaceHost, type SurfaceActionContext } from "./HkSurfaceHost";

const here = dirname(fileURLToPath(import.meta.url));
const FIXTURE = join(here, "../../../surface/fixtures/batch1.surface.json");

type OpenSurface = Extract<SurfaceMessage, { type: "openSurface" }>;

function fixture(): OpenSurface {
  return JSON.parse(readFileSync(FIXTURE, "utf-8")) as OpenSurface;
}

const mounts: Array<{ app: App; container: HTMLElement }> = [];

function mount(node: VNode): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

afterEach(() => {
  while (mounts.length) {
    const { app, container } = mounts.pop()!;
    app.unmount();
    container.remove();
  }
});

interface HostOverrides {
  onAction?: (event: string, context: SurfaceActionContext) => unknown;
  isGone?: (error: unknown) => boolean;
  onError?: (error: unknown) => void;
}

function mountHost(overrides: HostOverrides = {}, surface: OpenSurface = fixture()): HTMLElement {
  return mount(
    h(HkSurfaceHost, {
      surface,
      onAction: (overrides.onAction ?? (() => {})) as never,
      isGone: overrides.isGone,
      onError: overrides.onError,
    }),
  );
}

/** Click one node seat and let the async action settle. */
async function click(container: HTMLElement, id: string): Promise<void> {
  const element = container.querySelector(`[data-surface-node="${id}"]`) as HTMLElement | null;
  expect(element, `node ${id} must be mounted`).not.toBeNull();
  element!.click();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/** The nodes the fixture ships, for the "every seat reaches the page" pin. */
function seats(surface: OpenSurface): string[] {
  return (surface.components as ComponentNodeView[]).map((node) => node.id);
}

describe("HkSurfaceHost", () => {
  it("renders every node of the fixture with its seat", () => {
    const surface = fixture();
    const container = mountHost({}, surface);
    expect(container.querySelector(".hk-surface")).not.toBeNull();
    for (const id of seats(surface)) {
      expect(container.querySelector(`[data-surface-node="${id}"]`), `seat ${id}`).not.toBeNull();
    }
  });

  it("sends the event name and the RESOLVED context through onAction", async () => {
    // The fixture's "create" button points at /draft/name, which is "".
    const onAction = vi.fn(() => Promise.resolve([]));
    const container = mountHost({ onAction });

    await click(container, "create");

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledWith("create_channel", { name: "" });
  });

  it("passes null for a pointer with no value rather than omitting the key", async () => {
    const surface = fixture();
    const components = surface.components.map((node) =>
      node.kind === "button" && node.id === "create"
        ? { ...node, action: { event: "create_channel", context: { absent: "/nowhere/at/all" } } }
        : node,
    );
    const onAction = vi.fn(() => Promise.resolve([]));
    const container = mountHost({ onAction }, { ...surface, components });

    await click(container, "create");

    // The key set is what the producer defined; a missing key would read as
    // "the client never had this field".
    // MUT:surface-action-context-key-dropped
    expect(onAction).toHaveBeenCalledWith("create_channel", { absent: null });
  });

  it("folds the reply's patches into the page", async () => {
    const surface = fixture();
    const create = surface.components.find((node) => node.id === "create")!;
    // BOTH patch kinds: the component upsert is what an observer can SEE, and
    // it is the half this test used to leave unasserted — its name said
    // "patches", its only assertion was the confirmation tick, so dropping
    // `applyPatches` entirely left it green (measured).
    //
    // The comment does NOT say "in the same tick": that timing is not
    // observable here. Queueing the fold on `nextTick` commits in the same Vue
    // batch, so a vnode-update count stays at two either way (measured), and
    // the claim was withdrawn from this file and from the component contract
    // rather than shipped unpinned. What is pinned is that the patches reach
    // the page.
    // MUT:surface-patches drops the fold and reds this.
    const onAction = vi.fn(() =>
      Promise.resolve([
        {
          type: "patchComponents" as const,
          surfaceId: surface.surfaceId,
          upserts: [{ ...create, label: "Create channel!" } as typeof create],
          removals: [],
        },
        {
          type: "patchData" as const,
          surfaceId: surface.surfaceId,
          set: { "/draft/name": "east" },
          removals: [],
        },
      ]),
    );
    const container = mountHost({ onAction });
    expect(container.querySelector('[data-surface-node="create"]')!.textContent).toBe(
      "Create channel",
    );

    await click(container, "create");

    const patched = container.querySelector('[data-surface-node="create"]')!;
    expect(patched.textContent).toContain("Create channel!");
    expect(patched.textContent).toContain("✓");
  });

  it("turns a failure the host calls gone into the expired card", async () => {
    const onError = vi.fn();
    const container = mountHost({
      onAction: () => Promise.reject(new Error("surface 4231 expired")),
      isGone: (error) => /expired/.test(String(error)),
      onError,
    });

    await click(container, "create");

    expect(container.querySelector(".hk-surface-expired")).not.toBeNull();
    expect(container.querySelector(".hk-surface")).toBeNull();
    // An expiry is not an error: it has its own surface.
    expect(onError).not.toHaveBeenCalled();
  });

  it("sends every other failure to onError, never swallowing it", async () => {
    const onError = vi.fn();
    const boom = new Error("the network went away");
    const container = mountHost({
      onAction: () => Promise.reject(boom),
      isGone: () => false,
      onError,
    });

    await click(container, "create");

    expect(onError).toHaveBeenCalledWith(boom);
    // The block itself is still valid — a transport failure must not hide
    // behind a rebuild prompt.
    expect(container.querySelector(".hk-surface-expired")).toBeNull();
    expect(container.querySelector(".hk-surface")).not.toBeNull();
  });

  it("refuses a revision it was not compiled against, with no frame", () => {
    const container = mountHost({}, { ...fixture(), catalogRevision: "hikari-surface@0.0.0" });
    expect(container.querySelector(".hk-surface-error")).not.toBeNull();
    expect(container.textContent).toContain("Catalog revision mismatch");
    expect(container.textContent).toContain(SURFACE_CATALOG_REVISION);
    expect(container.querySelector(".hk-surface")).toBeNull();
  });

  it("shows a dangling child id instead of rendering a blank", () => {
    const surface = fixture();
    const components = surface.components.map((node) =>
      node.kind === "column" && node.id === "root"
        ? { ...node, children: [...node.children, "ghost"] }
        : node,
    );
    const container = mountHost({}, { ...surface, components });
    expect(container.textContent).toContain("Unknown node");
    expect(container.textContent).toContain("ghost");
  });

  it("shows a cycle instead of recursing forever", () => {
    // Two nodes that claim EACH OTHER: neither is a root, so the host falls
    // back to the first node and the cycle guard fires on the way down. (A
    // self-claiming `root` would also claim itself, but the fixture's other
    // nodes still hold it as a child, so it stays a root and the guard would
    // never be reached.)
    // MUT:surface-cycle-guard-dropped
    const surface = fixture();
    const components = surface.components.map((node) => {
      if (node.kind === "column" && node.id === "root") {
        return { ...node, children: ["loop-a"] };
      }
      return node;
    });
    components.push(
      { kind: "column", id: "loop-a", gap: "none", align: "start", children: ["loop-b"] },
      { kind: "column", id: "loop-b", gap: "none", align: "start", children: ["loop-a"] },
    );
    const container = mountHost({}, { ...surface, components: components as never });
    expect(container.textContent).toContain("Node cycle");
  });

  it("re-renders when the surface PROP is swapped", async () => {
    // A host swaps the whole surface (another row, another conversation)
    // without unmounting. Without a watcher the refs keep the old node table
    // and the page silently shows the previous surface.
    const first = fixture();
    const second = {
      ...fixture(),
      surfaceId: "surface-second",
      components: [
        { kind: "card" as const, id: "only", title: "Second surface", padded: true, children: [] },
      ],
    };

    const container = document.createElement("div");
    document.body.appendChild(container);
    const surfaceRef = ref(first);
    const app = createApp({
      render: () => h(HkSurfaceHost, { surface: surfaceRef.value, onAction: () => {} }),
    });
    app.mount(container);
    mounts.push({ app, container });

    expect(container.querySelector('[data-surface-node="head"]')).not.toBeNull();
    expect(container.querySelector('[data-surface-id="surface-batch1"]')).not.toBeNull();

    surfaceRef.value = second as never;
    await nextTick();

    // The new tree, not the old one.
    expect(container.querySelector('[data-surface-node="head"]')).toBeNull();
    expect(container.querySelector('[data-surface-node="only"]')).not.toBeNull();
    expect(container.textContent).toContain("Second surface");
    expect(container.querySelector('[data-surface-id="surface-second"]')).not.toBeNull();
  });

  it("renders a NAMED icon through HkIcon, not the default glyph", () => {
    const surface = fixture();
    const components = surface.components.map((node) =>
      node.kind === "emptyState" ? { ...node, icon: "table" } : node,
    );
    const container = mountHost({}, { ...surface, components } as never);
    expect(container.querySelector(".hk-empty-icon")).not.toBeNull();
    expect(container.querySelector('.hk-empty-icon .lucide-table')).not.toBeNull();
  });

  it("renders a SECOND root in wire order", () => {
    // The contract ships a flat list; the roots are derived from it and must
    // come out in the same order on both sides. The fixture carries a second
    // root (`aside`), so the seats appear in wire order after `root`.
    const surface = fixture();
    const container = mountHost({}, surface);
    const tops = [...container.querySelector(".hk-surface")!.children]
      .map((child) => child.getAttribute("data-surface-node"))
      .filter(Boolean);
    expect(tops).toEqual(["root", "aside", "empty-default"]);
  });

  it("clears the confirmation timer on unmount", async () => {
    // `runAction` arms a 1200ms timer that writes `confirmedId`. Unmounted
    // mid-flight it would keep a real callback alive into a destroyed scope,
    // so `onUnmounted` clears it.
    //
    // Counting ALL pending timers cannot distinguish armed from unarmed — Vue
    // schedules one of its own on mount, so the count is 1 either way (this
    // test passed in the full suite and failed under `-t`, which is how the
    // reviewer caught it). Spy on the CONFIRMATION timer specifically.
    //
    // The spy must go in AFTER `useFakeTimers()`, which replaces `setTimeout`
    // itself; installing it before would be overwritten.
    vi.useFakeTimers();
    const fakeSetTimeout = globalThis.setTimeout;
    const fakeClearTimeout = globalThis.clearTimeout;
    const armed: unknown[] = [];
    const cleared = new Set<unknown>();
    globalThis.setTimeout = ((handler: never, delay?: number, ...rest: never[]) => {
      const id = fakeSetTimeout(handler, delay, ...rest);
      if (delay === 1200) armed.push(id);
      return id;
    }) as typeof globalThis.setTimeout;
    globalThis.clearTimeout = ((id?: never) => {
      if (id !== undefined) cleared.add(id);
      return fakeClearTimeout(id);
    }) as typeof globalThis.clearTimeout;

    try {
      const onAction = vi.fn(() => Promise.resolve([]));
      const container = mountHost({ onAction });
      const button = container.querySelector(
        '[data-surface-node="create"]',
      ) as HTMLElement | null;
      expect(button).not.toBeNull();
      button!.click();
      await vi.advanceTimersByTimeAsync(0);

      // Exactly one confirmation timer was armed by the action.
      expect(armed.length).toBe(1);
      const confirmation = armed[0];
      expect(cleared.has(confirmation)).toBe(false);

      const { app, container: mounted } = mounts.pop()!;
      app.unmount();
      mounted.remove();

      // Teardown cleared THAT timer, not merely "the count changed".
      expect(cleared.has(confirmation)).toBe(true);
    } finally {
      globalThis.setTimeout = fakeSetTimeout;
      globalThis.clearTimeout = fakeClearTimeout;
      vi.useRealTimers();
    }
  });

  it("clears the confirmation timer when the surface PROP is swapped", async () => {
    // The timer belongs to the OLD surface. Left armed across a swap it would
    // fire on the new one and mark it confirmed — the same class of bug the
    // unmount test covers, through the other teardown path.
    vi.useFakeTimers();
    const fakeSetTimeout = globalThis.setTimeout;
    const fakeClearTimeout = globalThis.clearTimeout;
    const armed: unknown[] = [];
    const cleared = new Set<unknown>();
    globalThis.setTimeout = ((handler: never, delay?: number, ...rest: never[]) => {
      const id = fakeSetTimeout(handler, delay, ...rest);
      if (delay === 1200) armed.push(id);
      return id;
    }) as typeof globalThis.setTimeout;
    globalThis.clearTimeout = ((id?: never) => {
      if (id !== undefined) cleared.add(id);
      return fakeClearTimeout(id);
    }) as typeof globalThis.clearTimeout;

    try {
      const first = fixture();
      const second = {
        ...fixture(),
        surfaceId: "surface-second",
        components: [
          { kind: "card" as const, id: "only", title: "Second", padded: true, children: [] },
        ],
      };
      const surfaceRef = ref(first);
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({
        render: () => h(HkSurfaceHost, { surface: surfaceRef.value, onAction: () => {} }),
      });
      app.mount(container);
      mounts.push({ app, container });

      const button = container.querySelector(
        '[data-surface-node="create"]',
      ) as HTMLElement | null;
      expect(button).not.toBeNull();
      button!.click();
      await vi.advanceTimersByTimeAsync(0);

      expect(armed.length).toBe(1);
      const confirmation = armed[0];
      expect(cleared.has(confirmation)).toBe(false);

      surfaceRef.value = second as never;
      await nextTick();

      // The old surface's confirmation did not survive the swap.
      expect(cleared.has(confirmation)).toBe(true);
    } finally {
      globalThis.setTimeout = fakeSetTimeout;
      globalThis.clearTimeout = fakeClearTimeout;
      vi.useRealTimers();
    }
  });

  it("keeps the icon BOX at the 32 rung, not the svg attribute", () => {
    // Regression guard for review round 3: "fixing" the width attribute from
    // 32 to 24 was done by changing the SIZE CHANNEL, which shrank the visible
    // box from 32px to 24px. The box is what must stay 32.
    const surface = fixture();
    const container = mountHost({}, surface);
    const box = container.querySelector(".hk-empty-icon .hk-icon");
    expect(box).not.toBeNull();
    expect(box!.className).toContain("hk-icon-32");
  });

  it("renders the svg as the box's DIRECT child", () => {
    // The Rust primitive used to add a `display:contents` host between the box
    // and the svg, shifting every descendant path. The Vue side must stay flat
    // so the two trees stay comparable.
    const container = mountHost({}, fixture());
    const box = container.querySelector(".hk-empty-icon .hk-icon");
    expect(box!.firstElementChild?.tagName.toLowerCase()).toBe("svg");
  });

  it("fires the filterBar action from the reset verb, not from a field click", async () => {
    // The `action` is the bar's RESET verb. Wiring it as a root `onClick`
    // meant a click on any FIELD fired it, while the component's own Reset
    // button was already wired correctly — the surface dispatched on the
    // wrong gesture, and `disabled` did not gate it.
    //
    // MUT: reverting the filterBar case to `...actionable` makes the first
    // expectation fail with ["reset_filters"].
    const events: string[] = [];
    const surface: OpenSurface = {
      type: "openSurface",
      surfaceId: "s",
      catalogRevision: SURFACE_CATALOG_REVISION,
      components: [
        {
          kind: "filterBar",
          id: "f",
          mode: "inline",
          activeCount: 1,
          disabled: false,
          children: [],
          action: { event: "reset_filters", context: {} },
        },
      ] as ComponentNodeView[],
      data: {},
    };
    const container = mountHost(
      { onAction: (event: string) => { events.push(event); } },
      surface,
    );
    const fields = container.querySelector(".hk-filter-bar-fields") as HTMLElement;
    expect(fields, "the bar must render its fields slot").not.toBeNull();
    fields.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(events).toEqual([]);

    const reset = [...container.querySelectorAll("button")].find(
      (button) => button.textContent?.trim() === "Reset",
    );
    expect(reset, "the bar must render its Reset verb").toBeTruthy();
    reset!.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(events).toEqual(["reset_filters"]);
  });

  it("refuses a filterBar/popover node by name, like the Rust renderer does", () => {
    // The Rust side answers `RenderError::UnsupportedKind { kind:
    // "filterBar/popover" }` (render_tests.rs pins it). Until round 6 the TSX
    // refusal below was real but pinned by nothing on this side — a host that
    // silently rendered the inline bar for a `popover` node would have passed
    // every test. The popover panel goes through `<Teleport>`, which an SSR
    // document cannot hold, so both halves refuse by name.
    //
    // MUT: `if (node.mode !== "inline")` -> `if (false)` renders the inline
    // bar instead of the error card and fails both expectations.
    const surface: OpenSurface = {
      type: "openSurface",
      surfaceId: "s",
      catalogRevision: SURFACE_CATALOG_REVISION,
      components: [
        {
          kind: "filterBar",
          id: "f",
          mode: "popover",
          activeCount: 0,
          disabled: false,
          children: [],
        } as unknown as ComponentNodeView,
      ],
      data: {},
    };
    const container = mountHost({ onAction: () => {} }, surface);
    expect(container.querySelector(".hk-filter-bar-fields"), "no inline bar").toBeNull();
    const title = container.querySelector(".hk-surface-error-title");
    expect(title?.textContent, "refused with the generic title").toBe("Unsupported component");
    expect(
      container.querySelector(".hk-surface-error-detail")?.textContent,
      "the detail names the refused kind by its wire value",
    ).toBe("kind=filterBar/popover node=f");
  });
  it("fires the pager action from a page button, never from the bar itself, and carries the target page", async () => {
    // The `action` is a PAGE REQUEST: it rides the component's own emits (the
    // page button's `update:page`), NOT a root onClick on the bar. Wiring the
    // old shape (`...actionable`) onto the nav root would dispatch on ANY
    // click (a square, an arrow, the read-out) with NO page payload; the
    // contract's `page` value is the control's own, resolved by the button
    // that was pressed.
    //
    // MUT: reverting the pager case to `...actionable` makes the first two
    // expectations fail (the bar click fires with an empty context) and the
    // third fails with `context: {}` instead of `{ page: 4 }`.
    const calls: Array<{ event: string; context: SurfaceActionContext }> = [];
    const surface: OpenSurface = {
      type: "openSurface",
      surfaceId: "s",
      catalogRevision: SURFACE_CATALOG_REVISION,
      components: [
        {
          kind: "pager",
          id: "pages",
          page: 2,
          pageCount: 5,
          disabled: false,
          size: "medium",
          showTotal: false,
          showSizer: false,
          siblings: 1,
          children: [],
          action: { event: "go_to_page", context: {} },
        },
      ] as ComponentNodeView[],
      data: {},
    };
    const container = mountHost(
      {
        onAction: (event: string, context: SurfaceActionContext) => {
          calls.push({ event, context });
        },
      },
      surface,
    );
    const bar = container.querySelector("nav.hk-pagination") as HTMLElement;
    expect(bar, "the bar must render as a nav landmark").not.toBeNull();

    // A click on the bar itself (the read-out area) is NOT the gesture.
    (bar as HTMLElement).click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls).toEqual([]);

    // The page-3 request travels through its own square (the window on page
    // 2 of 5 renders 1–3 plus the last-page anchor).
    const three = [...container.querySelectorAll(".hk-pagination-pages button")].find(
      (button) => button.textContent?.trim() === "3",
    ) as HTMLButtonElement | undefined;
    expect(three, "page 3 must be one of the rendered squares").toBeTruthy();
    three!.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls).toEqual([{ event: "go_to_page", context: { page: 3 } }]);

    // The next arrow requests page + 1 with the same payload shape.
    (container.querySelector(".hk-pagination-next") as HTMLButtonElement).click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls[1]).toEqual({ event: "go_to_page", context: { page: 3 } });
  });

  it("fires the table action from the row's own ⋯ trigger and the loadMore action from its button", async () => {
    // Round 4 moved the table action off the root `onClick` (where any click on
    // a header or a checkbox fired it) and onto the component's `manage` /
    // `reorder` emits; round 6 found that move pinned by nothing — reverting to
    // `...actionable` left every test green. The loadMore emit was never pinned
    // either. Both fire through the COMPONENT's own control here.
    //
    // MUT: restoring `...actionable` on the table case makes the first
    // expectation fail (the header click fires); dropping `onLoadMore` makes
    // the second fail.
    const events: string[] = [];
    const surface: OpenSurface = {
      type: "openSurface",
      surfaceId: "s",
      catalogRevision: SURFACE_CATALOG_REVISION,
      components: [
        {
          kind: "table",
          id: "t",
          columns: [{ key: "name", title: "Name" }],
          manageable: true,
          rows: [{ key: "r1", cells: ["Inlet"], actions: "on" }],
          action: { event: "open_row", context: {} },
        },
        {
          kind: "loadMore",
          id: "l",
          state: "idle",
          shown: 2,
          total: 19,
          action: { event: "load_more", context: {} },
          children: [],
        },
      ] as ComponentNodeView[],
      data: {},
    };
    const container = mountHost(
      { onAction: (event: string) => { events.push(event); } },
      surface,
    );
    // A header click is NOT the gesture: the action must stay silent.
    const header = container.querySelector("th") as HTMLElement;
    header.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(events).toEqual([]);
    const trigger = container.querySelector(
      "td.hk-table-manage-cell button[aria-label]",
    ) as HTMLElement | null;
    expect(trigger, "the manage cell must carry its ⋯ trigger").toBeTruthy();
    trigger!.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(events).toEqual(["open_row"]);

    const more = [...container.querySelectorAll("button")].find(
      (button) => /load more/i.test(button.textContent ?? ""),
    );
    expect(more, "the tail must render its load-more verb").toBeTruthy();
    more!.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(events).toEqual(["open_row", "load_more"]);
  });
});
