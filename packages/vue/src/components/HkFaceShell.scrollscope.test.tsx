import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, ref, type App, type VNode } from "vue";

// HkFaceShell's own suite stubs the drawer at its module path (teleports +
// animation); these tests are desktop-only so the drawer never mounts, but
// the stub keeps the mounted tree identical in shape to HkFaceShell.test.tsx.
vi.mock("./HkDrawer", async (importOriginal) => {
  const { defineComponent, h } = await import("vue");
  const HDrawerStub = defineComponent({
    name: "HDrawer",
    props: { modelValue: { type: Boolean, default: false } },
    setup(props, { slots }) {
      return () => (props.modelValue ? h("div", { class: "drawer-stub" }, slots.default?.()) : null);
    },
  });
  return { default: HDrawerStub };
});

import { HkFaceShell } from "./HkFaceShell";
import { HkAdminShell } from "./HkAdminShell";
import HkSidebar from "./HkSidebar";
import { useScrollScope, type ScrollScope } from "../composables/useScrollScope";

/**
 * HkFaceShell provides the composed view's scroll SCOPE (2026-12
 * scroll-scope slice). What this file pins:
 *
 *   1. DOCUMENT mode (default) provides a scope whose PRIMARY is the
 *      shell's HkScrollContainer viewport — the natural-scroll arbiter's
 *      relay/taker once the pointer's panel (the sidebar body) runs out of
 *      range toward the gesture (the 2026-12-28 pointer-surface-first ruling).
 *   2. STAGE mode provides NOTHING: canvas faces own their scrolling and
 *      no arbiter may second-guess it.
 *   3. HkAdminShell — the thin wrapper — inherits the scope with zero
 *      extra code (provide/inject through the composition).
 *   4. END-TO-END: a real HkSidebar in the shell's sidebar slot, a wheel
 *      dispatched over its body — a body WITH range scrolls the sidebar
 *      first (preventDefaulted, the viewport untouched unless the residual
 *      relays), and an EXHAUSTED body hands the gesture to the viewport.
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

/** A content-slot probe: captures whatever scope the shell above provides. */
function makeProbe(captured: { scopes: Array<ScrollScope | null> }) {
  return defineComponent({
    name: "ScopeProbe",
    setup() {
      captured.scopes.push(useScrollScope());
      return () => h("div", { class: "probe-content" }, "CONTENT");
    },
  });
}

function mountShell(node: () => VNode): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("HkFaceShell scroll scope — document mode", () => {
  it("provides a scope whose primary IS the shell's content viewport", () => {
    const captured = { scopes: [] as Array<ScrollScope | null> };
    const container = mountShell(() =>
      h(HkFaceShell, { navTitle: "Navigation" }, { content: () => h(makeProbe(captured)) }),
    );
    expect(captured.scopes).toHaveLength(1);
    const scope = captured.scopes[0]!;
    expect(scope, "document mode provides a scope").not.toBeNull();
    expect(scope.debugState().id).toBe("hk-face-shell");
    const viewport = container.querySelector(".hk-scroll-container-viewport");
    expect(viewport, "the shell rendered its content viewport").toBeTruthy();
    expect(scope.debugState().primary).toBe(viewport);
    expect(scope.debugState().counts.primary).toBe(1);
  });
});

describe("HkFaceShell scroll scope — stage mode", () => {
  it("provides NOTHING: a stage face owns its scrolling", () => {
    const captured = { scopes: [] as Array<ScrollScope | null> };
    mountShell(() =>
      h(HkFaceShell, { contentMode: "stage", navTitle: "Navigation" }, { content: () => h(makeProbe(captured)) }),
    );
    expect(captured.scopes).toHaveLength(1);
    expect(captured.scopes[0], "stage mode injects no scope").toBeNull();
  });
});

describe("HkAdminShell inherits the scope", () => {
  it("the admin face's content sits under the same scope with zero extra code", () => {
    const captured = { scopes: [] as Array<ScrollScope | null> };
    const container = mountShell(() =>
      h(HkAdminShell, { navTitle: "Navigation" }, { content: () => h(makeProbe(captured)) }),
    );
    const scope = captured.scopes[0]!;
    expect(scope, "the wrapper composes FaceShell's provide").not.toBeNull();
    expect(scope.debugState().primary).toBe(container.querySelector(".hk-scroll-container-viewport"));
  });
});
describe("the arbiter end-to-end inside the shell", () => {
  /** Geometry overrides for happy-dom (no layout engine). */
  function pinGeometry(el: HTMLElement, geom: { scrollTop?: number; scrollHeight?: number; clientHeight?: number }) {
    for (const key of ["scrollTop", "scrollHeight", "clientHeight"] as const) {
      if (geom[key] !== undefined) {
        // Writable: HkSidebar's rail-swap watcher restores `scrollTop` on the
        // body asynchronously after mount; a read-only pin would reject that.
        Object.defineProperty(el, key, { configurable: true, writable: true, value: geom[key] });
      }
    }
  }

  function dispatchWheel(target: HTMLElement, deltaY: number): WheelEvent {
    const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY });
    target.dispatchEvent(event);
    return event;
  }

  /** Mount the shell with a real HkSidebar and spies on both scrollers: the
   *  content viewport starts mid-content (400px down / 100px up), the sidebar
   *  body's geometry is pinned per test. */
  function mountSidebarShell() {
    const captured = { scopes: [] as Array<ScrollScope | null> };
    const container = mountShell(() =>
      h(
        HkFaceShell,
        { navTitle: "Navigation" },
        {
          sidebar: () => h(HkSidebar),
          content: () => h(makeProbe(captured)),
        },
      ),
    );
    const scope = captured.scopes[0]!;
    const viewport = container.querySelector(".hk-scroll-container-viewport") as HTMLElement;
    const body = container.querySelector(".hk-sidebar-body") as HTMLElement;
    expect(scope.registry.get(body)).toBe("panel");
    pinGeometry(viewport, { scrollTop: 100, scrollHeight: 1000, clientHeight: 500 });
    const scrollBy = vi.fn();
    (viewport as unknown as { scrollBy: unknown }).scrollBy = scrollBy;
    const bodyScrollBy = vi.fn();
    (body as unknown as { scrollBy: unknown }).scrollBy = bodyScrollBy;
    return { scope, viewport, body, scrollBy, bodyScrollBy };
  }

  // MUT:shell-e2e-panel-first — under the #1791 primary-first table this
  // gesture drove the viewport and left the sidebar body alone; only the
  // 2026-12-28 table scrolls the pointer's sidebar first, so restoring the
  // old table reds this test.
  it("a wheel over a sidebar body WITH range scrolls the sidebar first and leaves the viewport put", () => {
    const { body, scrollBy, bodyScrollBy } = mountSidebarShell();
    // Sidebar body: 300px window over 1000px content, parked mid-way — 500px
    // of downward room. The pointer's own surface takes the 120px gesture.
    pinGeometry(body, { scrollTop: 200, scrollHeight: 1000, clientHeight: 300 });
    const event = dispatchWheel(body, 120);
    expect(event.defaultPrevented, "the sidebar's native scroll was replaced").toBe(true);
    expect(bodyScrollBy).toHaveBeenCalledWith({ top: 120, behavior: "auto" });
    expect(scrollBy, "the content viewport stays put while the sidebar absorbs").not.toHaveBeenCalled();
  });

  it("the sidebar's residual relays into the viewport within the SAME event", () => {
    const { body, scrollBy, bodyScrollBy } = mountSidebarShell();
    // Sidebar body down room = 1000 − 300 − 620 = 80: a 300px gesture gives
    // the sidebar 80 and hands the 220px residual to the viewport.
    pinGeometry(body, { scrollTop: 620, scrollHeight: 1000, clientHeight: 300 });
    const event = dispatchWheel(body, 300);
    expect(event.defaultPrevented).toBe(true);
    expect(bodyScrollBy).toHaveBeenCalledWith({ top: 80, behavior: "auto" });
    expect(scrollBy).toHaveBeenCalledWith({ top: 220, behavior: "auto" });
  });

  it("an EXHAUSTED sidebar body hands the gesture to the viewport (sidebar.scrollBy untouched)", () => {
    const { body, scrollBy, bodyScrollBy } = mountSidebarShell();
    // Sidebar body at its bottom edge (down room 0): the primary takes the
    // whole 120px converted distance.
    pinGeometry(body, { scrollTop: 700, scrollHeight: 1000, clientHeight: 300 });
    const event = dispatchWheel(body, 120);
    expect(event.defaultPrevented).toBe(true);
    expect(scrollBy).toHaveBeenCalledWith({ top: 120, behavior: "auto" });
    expect(bodyScrollBy).not.toHaveBeenCalled();
  });

  it("a wheel directly over the primary viewport stays native", () => {
    const { viewport, scrollBy, bodyScrollBy } = mountSidebarShell();
    const event = dispatchWheel(viewport, 120);
    expect(event.defaultPrevented).toBe(false);
    expect(scrollBy).not.toHaveBeenCalled();
    expect(bodyScrollBy).not.toHaveBeenCalled();
  });
});
