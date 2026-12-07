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
 *      shell's HkScrollContainer viewport — the redirect target of the
 *      natural-scroll arbiter (the pointer-parked-on-sidebar ruling).
 *   2. STAGE mode provides NOTHING: canvas faces own their scrolling and
 *      no arbiter may second-guess it.
 *   3. HkAdminShell — the thin wrapper — inherits the scope with zero
 *      extra code (provide/inject through the composition).
 *   4. END-TO-END: a real HkSidebar in the shell's sidebar slot, a wheel
 *      dispatched over its body while the primary has scroll range — the
 *      primary is scrolled by the converted pixel distance and the event
 *      is preventDefaulted (the panel skipped).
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
      if (geom[key] !== undefined) Object.defineProperty(el, key, { configurable: true, value: geom[key] });
    }
  }

  function dispatchWheel(target: HTMLElement, deltaY: number): WheelEvent {
    const event = new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY });
    target.dispatchEvent(event);
    return event;
  }

  it("a wheel over the sidebar body drives the primary and stops the panel", () => {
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

    // The primary has scroll range and is mid-content: the gesture over
    // the panel must land on the primary, converted to pixels.
    pinGeometry(viewport, { scrollTop: 100, scrollHeight: 1000, clientHeight: 500 });
    const scrollBy = vi.fn();
    (viewport as unknown as { scrollBy: unknown }).scrollBy = scrollBy;

    const event = dispatchWheel(body, 120);
    expect(event.defaultPrevented, "the panel's native scroll was suppressed").toBe(true);
    expect(scrollBy).toHaveBeenCalledWith({ top: 120, behavior: "auto" });

    // The fallback ruling: primary exhausted downward → the event falls
    // back to the panel (native), untouched by the arbiter.
    pinGeometry(viewport, { scrollTop: 500, scrollHeight: 1000, clientHeight: 500 });
    scrollBy.mockClear();
    const fallback = dispatchWheel(body, 120);
    expect(fallback.defaultPrevented).toBe(false);
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
