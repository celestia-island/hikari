import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkCanvas from "./HkCanvas";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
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

describe("HkCanvas", () => {
  it("renders a bare canvas with the drawing-buffer attributes", () => {
    const c = mount(h(HkCanvas, { width: 320, height: 160 }));
    const canvas = c.querySelector("canvas") as HTMLCanvasElement;
    expect(canvas).not.toBeNull();
    expect(canvas.getAttribute("width")).toBe("320");
    expect(canvas.getAttribute("height")).toBe("160");
    expect(canvas.className).toBe("hk-canvas");
  });

  it("joins a host class after the library class, space-separated", () => {
    const c = mount(h(HkCanvas, { width: 64, height: 64, class: "host-canvas" }));
    const canvas = c.querySelector("canvas") as HTMLCanvasElement;
    expect(canvas.className).toBe("hk-canvas host-canvas");
  });

  it("writes the style prop verbatim and omits it when empty", () => {
    const styled = mount(
      h(HkCanvas, { width: 10, height: 10, style: "background:#0d1117" }),
    );
    // happy-dom normalizes the attribute's whitespace; the VALUE is what the
    // verbatim write puts on the element.
    expect((styled.querySelector("canvas") as HTMLElement).style.background).toBe(
      "#0d1117",
    );
    const plain = mount(h(HkCanvas, { width: 10, height: 10 }));
    expect((plain.querySelector("canvas") as HTMLElement).hasAttribute("style")).toBe(false);
  });

  it("draws nothing itself: no context call, no fallback content", () => {
    // The component is a box, not a renderer: the element it mounts is empty
    // and carries no aria fallback. The host owns every pixel drawn into it.
    const c = mount(h(HkCanvas, { width: 32, height: 32 }));
    const canvas = c.querySelector("canvas") as HTMLCanvasElement;
    expect(canvas.childNodes.length).toBe(0);
    expect(canvas.getAttribute("aria-label")).toBeNull();
  });
});
