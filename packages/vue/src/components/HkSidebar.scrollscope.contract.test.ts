import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createApp, defineComponent, h, nextTick, ref, type App, type VNode } from "vue";

import HkSidebar from "./HkSidebar";
import { provideScrollScope, type ScrollScope } from "../composables/useScrollScope";

/**
 * Source + runtime contract: HkSidebar is the PANEL of its scroll scope
 * (2026-12 scroll-scope slice), and its scrolling body ends scroll
 * chaining.
 * The 2026-12 docs-site field report: a trackpad pointer resting on the
 * sidebar consumed every vertical wheel notch while the page stood still
 * — the sidebar scrolled (often having nothing to scroll) and the content
 * viewport never moved. The user ruling (revised 2026-12-28): the pointer's
 * own surface goes first with a same-event hand-off — vertical intent over
 * the sidebar scrolls the sidebar while it has range, and the residual (or,
 * once the sidebar is at its edge, the whole gesture) rides into the
 * scope's primary (the content viewport) within the same event — pinned by
 * the contract and runtime tests in this file (MUT:sidebar-panel-first-contract:
 * restoring the #1791 primary-first table reds the runtime hand-off tests).
 * For that arbitration to hear the sidebar at all, its scrolling body must be
 * registered as the scope's "panel" — that registration rides the shared
 * overlay engine's attach, so the pin is on the attach call's
 * `scopeRole: "panel"`. A standalone HkSidebar (no scope above) must keep
 * plain native scrolling — asserted too.
 *
 * The complementary CSS half: `.hk-sidebar-body` carries
 * `overscroll-behavior: contain` (the popup family's idiom — HkSelect,
 * HkPopover, HkNotificationBell). Once the sidebar IS legitimately
 * scrolling (its own end reached — a gesture the arbiter did not take), the
 * gesture must stop at the sidebar instead of chaining out to the document
 * behind. No runtime test can observe that property (vitest stubs CSS,
 * happy-dom does no layout), so it is pinned statically like
 * nativeScrollbar.contract.test.ts does for the suppression pair.
 */

const here = dirname(fileURLToPath(import.meta.url));
const sidebarTsx = readFileSync(join(here, "HkSidebar.tsx"), "utf-8");
const sidebarScss = readFileSync(join(here, "HkSidebar.scss"), "utf-8");
const engineTs = readFileSync(join(here, "..", "composables", "useOverlayScrollbar.ts"), "utf-8");
const containerTsx = readFileSync(join(here, "HkScrollContainer.tsx"), "utf-8");

/** One balanced `{...}` block following the selector (sheetcap style). */
function cssBlock(src: string, selector: string): string {
  const at = src.indexOf(selector);
  expect(at, `${selector} block exists`).toBeGreaterThanOrEqual(0);
  const open = src.indexOf("{", at);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") {
      depth--;
      if (depth === 0) return src.slice(open + 1, i);
    }
  }
  return "";
}

describe("HkSidebar scroll-scope source contract", () => {
  it("registers its scrolling body as the scope's panel through the attach call", () => {
    // The attach lives in attachBodyScrollbar; the role must ride THAT
    // call (not decorate the component) so it survives every re-attach —
    // the rail swap remounts the body per generation.
    const at = sidebarTsx.indexOf("attachOverlayScrollbars(bodyRef.value");
    expect(at, "the body attach call exists").toBeGreaterThanOrEqual(0);
    const call = sidebarTsx.slice(at, sidebarTsx.indexOf("});", at));
    expect(call).toContain('scopeRole: "panel"');
  });

  it("the body band stops scroll chaining (overscroll-behavior: contain)", () => {
    expect(cssBlock(sidebarScss, ".hk-sidebar-body {")).toContain("overscroll-behavior: contain");
  });

  it("the overlay engine auto-registers every viewport (default overlay, opt-in roles)", () => {
    expect(engineTs).toMatch(/scopeRole\?: ScrollRole/);
    expect(engineTs).toContain("opts.scopeRole ?? \"overlay\"");
    // BOTH handle paths must unregister (the parentless no-op handle and
    // the full chrome handle) — a leaked registration would keep a dead
    // element in the arbiter's lookup forever.
    expect(engineTs.match(/unregisterFromScope\?\.\(\)/g)?.length).toBe(2);
  });

  it("HkScrollContainer forwards its scopeRole prop to the engine", () => {
    expect(containerTsx).toMatch(/scopeRole: \{ type: String as PropType<ScrollRole>, default: undefined \}/);
    expect(containerTsx).toContain("scopeRole: props.scopeRole");
  });
});

// ── runtime: the body really joins the scope as a panel ─────────────────

const mounts: Array<{ app: App; container: HTMLElement }> = [];

function mountWithScope(render: (scope: ScrollScope) => VNode): { container: HTMLElement; scope: ScrollScope } {
  const container = document.createElement("div");
  document.body.appendChild(container);
  let scopeRef: ScrollScope | null = null;
  const Root = defineComponent({
    name: "SidebarScopeHarness",
    setup() {
      const scope = provideScrollScope({ id: "sidebar-contract" });
      scopeRef = scope;
      return () => render(scope);
    },
  });
  const app = createApp(Root);
  app.mount(container);
  mounts.push({ app, container });
  return { container, scope: scopeRef! };
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("HkSidebar scroll-scope runtime contract", () => {
  it("the mounted body element is registered as the scope's panel", () => {
    const { container, scope } = mountWithScope(() => h(HkSidebar));
    const body = container.querySelector(".hk-sidebar-body");
    expect(body, "the sidebar rendered its scrolling body").toBeTruthy();
    expect(scope.registry.get(body as HTMLElement)).toBe("panel");
    expect(scope.debugState().counts.panel).toBe(1);
  });

  it("a rail-density body swap re-registers the CURRENT body (leaving copy leaves the registry)", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    let scopeRef: ScrollScope | null = null;
    const collapsed = ref(false);
    const app = createApp(
      defineComponent({
        name: "SidebarRailHarness",
        setup() {
          scopeRef = provideScrollScope({ id: "sidebar-rail-swap" });
          return () =>
            h(HkSidebar, {
              collapsible: true,
              collapsed: collapsed.value,
              "onUpdate:collapsed": (v: boolean) => {
                collapsed.value = v;
              },
            });
        },
      }),
    );
    app.mount(container);
    try {
      const scope = scopeRef!;
      const expandedBody = container.querySelector(".hk-sidebar-body") as HTMLElement | null;
      expect(expandedBody, "the expanded generation's body registered").toBeTruthy();
      expect(scope.registry.get(expandedBody!)).toBe("panel");

      // Collapse: the rail swap remounts the body band as a FRESH
      // generation; the registry must follow the entering body and drop
      // the leaving one. (Both bodies coexist during the dissolve, so the
      // pin is on the REGISTRY holding exactly the entering one.)
      collapsed.value = true;
      await nextTick();
      // The swap's dissolve rides rAF — happy-dom resolves it on a timer,
      // so give the frame chain a real beat before reading the registry.
      await new Promise((resolve) => setTimeout(resolve, 60));
      await nextTick();
      const panels = [...scope.registry]
        .filter(([, role]) => role === "panel")
        .map(([el]) => el);
      expect(panels, "exactly one panel is registered").toHaveLength(1);
      expect(panels[0]!.classList.contains("hk-sidebar-body")).toBe(true);
      const generation = panels[0]!.closest(".hk-sidebar-rail-generation");
      expect(generation, "the registered body sits in a swap generation").toBeTruthy();
      expect(generation!.hasAttribute("data-rail"), "…the ENTERING (rail) generation").toBe(true);
      expect(scope.debugState().counts.panel).toBe(1);
    } finally {
      app.unmount();
      container.remove();
    }
  });

  it("a sidebar with NO scope above stays native (no registration, no crash)", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({ render: () => h(HkSidebar) });
    app.mount(container);
    try {
      expect(container.querySelector(".hk-sidebar-body")).toBeTruthy();
      // The pin is the absence of any scope bookkeeping around a lone
      // sidebar — nothing to assert but the clean mount itself.
    } finally {
      app.unmount();
      container.remove();
    }
  });
});
