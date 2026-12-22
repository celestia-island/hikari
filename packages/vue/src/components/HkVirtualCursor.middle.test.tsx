/**
 * The OPTIONAL middle lobe of HkVirtualCursor.
 *
 * The two-lobe pill is the default (most phone flows only need left and
 * right); HkVirtualMousePad follow mode turns the third lobe on because
 * its contract is the three-button set. The ownership rule is the same
 * one the outer lobes enforce: a lobe never presses a bit another
 * surface already holds, and releases only what it pressed.
 * MUT:cursor-middle-no-steal.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkVirtualCursor from "./HkVirtualCursor";
import { MASK_LEFT, MASK_MIDDLE } from "./remoteInputTypes";

const apps: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

interface Press {
  mask: number;
  down: boolean;
}

function mountCursor(props: Record<string, unknown> = {}): { container: HTMLElement; presses: Press[] } {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const presses: Press[] = [];
  const app = createApp({
    render: () =>
      h(HkVirtualCursor, {
        x: 10,
        y: 20,
        viewport: { width: 100, height: 100 },
        onPress: (mask: number, down: boolean) => presses.push({ mask, down }),
        ...props,
      }),
  });
  apps.push(app);
  app.mount(container);
  return { container, presses };
}

function need<T extends ParentNode>(root: ParentNode, selector: string): Element {
  const el = root.querySelector(selector);
  if (!el) throw new Error(`missing ${selector}`);
  return el;
}

afterEach(() => {
  while (apps.length) apps.pop()?.unmount();
  while (containers.length) containers.pop()?.remove();
});

describe("HkVirtualCursor middle lobe", () => {
  it("stays out of the default two-lobe pill", () => {
    const mounted = mountCursor();
    const lobes = [...mounted.container.querySelectorAll("[data-lobe]")].map((el) => el.getAttribute("data-lobe"));
    expect(lobes).toEqual(["left", "right"]);
  });

  it("renders the third seat when asked for and presses the middle bit", () => {
    const mounted = mountCursor({ middle: true });
    const lobes = [...mounted.container.querySelectorAll("[data-lobe]")].map((el) => el.getAttribute("data-lobe"));
    expect(lobes).toEqual(["left", "middle", "right"]);
    const middle = need(mounted.container, '[data-lobe="middle"]');
    expect(middle.textContent).toBe("M");
    middle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    expect(mounted.presses).toEqual([{ mask: MASK_MIDDLE, down: true }]);
    middle.dispatchEvent(new Event("pointerleave", { bubbles: true }));
    expect(mounted.presses).toEqual([
      { mask: MASK_MIDDLE, down: true },
      { mask: MASK_MIDDLE, down: false },
    ]);
  });

  it("never takes over a middle bit another surface holds", () => {
    const mounted = mountCursor({ middle: true, buttons: MASK_MIDDLE | MASK_LEFT });
    const middle = need(mounted.container, '[data-lobe="middle"]');
    middle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    middle.dispatchEvent(new Event("pointerleave", { bubbles: true }));
    expect(mounted.presses, "no press was taken over, none was released").toEqual([]);
  });

  it("unmounting releases a middle lobe still held here", () => {
    const mounted = mountCursor({ middle: true });
    const middle = need(mounted.container, '[data-lobe="middle"]');
    middle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    while (apps.length) apps.pop()?.unmount();
    expect(mounted.presses).toEqual([
      { mask: MASK_MIDDLE, down: true },
      { mask: MASK_MIDDLE, down: false },
    ]);
  });
});
