import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick } from "vue";

import HkVirtualTree from "./HkVirtualTree";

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

const DATA = [
  {
    id: "app",
    title: "App",
    disabled: false,
    children: [
      { id: "app-api", title: "API", disabled: false, children: [] },
      { id: "app-worker", title: "Worker", disabled: false, children: [] },
    ],
  },
  { id: "docs", title: "Docs", disabled: false, children: [] },
];

describe("HkVirtualTree", () => {
  it("renders the viewport shell with the height string verbatim", () => {
    const c = mount(h(HkVirtualTree, { data: DATA }));
    const root = c.querySelector(".hk-virtual-tree") as HTMLElement;
    expect(root).not.toBeNull();
    expect(root.style.height).toBe("400px");
    const viewport = c.querySelector(".hk-virtual-tree-viewport") as HTMLElement;
    expect(viewport.style.overflowY).toBe("auto");
  });

  it("sizes the spacer to rows × itemHeight (flattened, parents before children)", () => {
    const c = mount(h(HkVirtualTree, { data: DATA, itemHeight: 32 }));
    // 4 flattened rows × 32px.
    const spacer = c.querySelector(".hk-virtual-tree-viewport > div") as HTMLElement;
    expect(spacer.style.height).toBe("128px");
  });

  it("pins rows by their flattened index and indents by depth × 24px", () => {
    const c = mount(
      h(HkVirtualTree, { data: DATA, itemHeight: 32, overscan: 5 }),
    );
    const rows = [...c.querySelectorAll("[data-key]")];
    expect(rows.map((r) => r.getAttribute("data-key"))).toEqual([
      "app",
      "app-api",
      "app-worker",
      "docs",
    ]);
    const root = rows[0] as HTMLElement;
    const child = rows[1] as HTMLElement;
    expect(root.style.top).toBe("0px");
    expect(root.style.paddingLeft).toBe("0px");
    expect(child.style.top).toBe("32px");
    expect(child.style.paddingLeft).toBe("24px");
    expect(child.style.height).toBe("32px");
  });

  it("renders only the window plus overscan for a tall tree", () => {
    const data = Array.from({ length: 100 }, (_, i) => ({
      id: `row-${i}`,
      title: `Row ${i}`,
      disabled: false,
      children: [],
    }));
    const c = mount(h(HkVirtualTree, { data, itemHeight: 32 }));
    // Default: 400px window → ceil(400/32)=13 visible + 5 overscan below → 18.
    expect(c.querySelectorAll("[data-key]").length).toBe(18);
    const spacer = c.querySelector(".hk-virtual-tree-viewport > div") as HTMLElement;
    expect(spacer.style.height).toBe("3200px");
  });

  it("a disabled row carries the disabled class on the row itself", () => {
    const data = [{ id: "off", title: "Off", disabled: true, children: [] }];
    const c = mount(h(HkVirtualTree, { data }));
    const row = c.querySelector('[data-key="off"]') as HTMLElement;
    expect(row.className).toContain("hk-tree-node-disabled");
    expect(row.className).toContain("hk-virtual-tree");
  });

  it("scrolling the viewport advances the window and reports scrollTop", async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({
      id: `row-${i}`,
      title: `Row ${i}`,
      disabled: false,
      children: [],
    }));
    const seen: number[] = [];
    const c = mount(h(HkVirtualTree, { data, itemHeight: 32, onScroll: (t) => seen.push(t) }));
    const viewport = c.querySelector(".hk-virtual-tree-viewport") as HTMLElement;
    Object.defineProperty(viewport, "scrollTop", { value: 320, configurable: true });
    viewport.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(seen).toEqual([320]);
    // start = floor(320/32) = 10; the overscan pads it to rows 5..28, so the
    // first painted row is the upper overscan pad, not the window head.
    const first = c.querySelector("[data-key]") as HTMLElement;
    expect(first.getAttribute("data-key")).toBe("row-5");
  });

  it("appends the class prop to the root", () => {
    const c = mount(h(HkVirtualTree, { data: DATA, class: "host-vt" }));
    expect((c.querySelector(".hk-virtual-tree") as HTMLElement).className).toBe(
      "hk-virtual-tree host-vt",
    );
  });

  it("an empty tree renders the shell and a zero-height spacer", () => {
    const c = mount(h(HkVirtualTree, { data: [] }));
    expect(c.querySelector(".hk-virtual-tree")).not.toBeNull();
    expect(c.querySelectorAll("[data-key]").length).toBe(0);
    const spacer = c.querySelector(".hk-virtual-tree-viewport > div") as HTMLElement;
    expect(spacer.style.height).toBe("0px");
  });
});
