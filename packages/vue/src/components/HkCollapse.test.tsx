import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import HkCollapse from "./HkCollapse";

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

describe("HkCollapse", () => {
  it("starts closed by default: clamped body, collapsed class, unrotated chevron", () => {
    const c = mount(h(HkCollapse, {}, { default: () => h("p", "Body") }));
    const content = c.querySelector(".hk-collapse-content") as HTMLElement;
    expect(content.className).toContain("hk-collapse-collapsed");
    expect(content.style.maxHeight).toBe("0px");
    expect(content.style.opacity).toBe("0");
    const arrow = c.querySelector(".hk-collapse-arrow") as HTMLElement;
    expect(arrow.style.transform).toContain("rotate(0deg)");
  });

  it("expanded seeds the open state", () => {
    const c = mount(h(HkCollapse, { expanded: true }, { default: () => h("p", "Body") }));
    const content = c.querySelector(".hk-collapse-content") as HTMLElement;
    expect(content.className).toContain("hk-collapse-expanded");
    expect(content.style.maxHeight).toBe("1000px");
    expect(content.style.opacity).toBe("1");
    const arrow = c.querySelector(".hk-collapse-arrow") as HTMLElement;
    expect(arrow.style.transform).toContain("rotate(90deg)");
  });

  it("a header press toggles the state and reports the NEW value", async () => {
    const onExpand = vi.fn();
    const c = mount(
      h(HkCollapse, { onExpand }, { default: () => h("p", "Body") }),
    );
    const header = c.querySelector(".hk-collapse-header") as HTMLElement;
    header.click();
    await nextTick();
    const content = c.querySelector(".hk-collapse-content") as HTMLElement;
    expect(content.className).toContain("hk-collapse-expanded");
    expect(content.style.maxHeight).toBe("1000px");
    expect(onExpand).toHaveBeenNthCalledWith(1, true);
    header.click();
    await nextTick();
    expect(content.className).toContain("hk-collapse-collapsed");
    expect(content.style.maxHeight).toBe("0px");
    expect(onExpand).toHaveBeenNthCalledWith(2, false);
  });

  it("works without an onExpand handler (nothing throws)", async () => {
    const c = mount(h(HkCollapse, {}, { default: () => h("p", "Body") }));
    (c.querySelector(".hk-collapse-header") as HTMLElement).click();
    await nextTick();
    expect(
      (c.querySelector(".hk-collapse-content") as HTMLElement).className,
    ).toContain("hk-collapse-expanded");
  });

  it("duration flows into the content transition and the chevron rotation", () => {
    const c = mount(
      h(HkCollapse, { expanded: true, duration: 600 }, { default: () => h("p", "Body") }),
    );
    const content = c.querySelector(".hk-collapse-content") as HTMLElement;
    expect(content.style.transition).toContain("600ms");
    const arrow = c.querySelector(".hk-collapse-arrow") as HTMLElement;
    expect(arrow.style.transition).toContain("600ms");
  });

  it("animated: false drops the transition but keeps the state switch instant", () => {
    const c = mount(
      h(HkCollapse, { expanded: true, animated: false }, { default: () => h("p", "Body") }),
    );
    const content = c.querySelector(".hk-collapse-content") as HTMLElement;
    expect(content.style.transition).toBe("");
    expect(content.style.maxHeight).toBe("1000px");
    expect(content.style.opacity).toBe("1");
  });

  it("renders the children twice: header slot AND body — the source's documented duplication", () => {
    const c = mount(h(HkCollapse, {}, { default: () => h("p", { class: "dup-probe" }, "Body") }));
    const copies = c.querySelectorAll(".dup-probe");
    expect(copies.length).toBe(2);
    expect(copies[0].closest(".hk-collapse-header-content")).not.toBeNull();
    expect(copies[1].closest(".hk-collapse-inner")).not.toBeNull();
  });

  it("appends the class prop to the outer root", () => {
    const c = mount(h(HkCollapse, { class: "host-collapse" }, { default: () => h("p", "x") }));
    const root = c.querySelector(".hk-collapse") as HTMLElement;
    expect(root.className).toContain("host-collapse");
    expect(root.className).toContain("hk-collapse");
  });
});
