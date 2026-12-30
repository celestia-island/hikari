import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h } from "vue";

import { HkSectionHeader } from "./HkSectionHeader";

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

const FakeIcon = defineComponent({
  name: "FakeIcon",
  props: { size: { type: [Number, String], default: 24 } },
  setup: (props) => () => h("svg", { "data-fake-icon": "", width: props.size, height: props.size }),
});

describe("HkSectionHeader", () => {
  it("renders an h3 title by default with the count beside it", () => {
    const c = mount(h(HkSectionHeader, { title: "Token Usage", count: "12 total" }));
    const title = c.querySelector("h3.hk-section-header-title") as HTMLElement;
    expect(title).toBeTruthy();
    expect(title.textContent).toContain("Token Usage");
    expect(c.querySelector(".hk-section-header-count")?.textContent).toBe("12 total");
  });

  it("honors the level prop for the document outline", () => {
    const c = mount(h(HkSectionHeader, { title: "T", level: "h2" }));
    expect(c.querySelector("h2.hk-section-header-title")).toBeTruthy();
    const c2 = mount(h(HkSectionHeader, { title: "T", level: "div" }));
    expect(c2.querySelector("h2, h3")).toBeNull();
    expect(c2.querySelector(".hk-section-header-title")).toBeTruthy();
  });

  it("renders description under the row and actions right-aligned in the row", () => {
    const c = mount(
      h(HkSectionHeader, { title: "T", description: "one-liner" }, {
        actions: () => h("button", { class: "probe-action" }, "Export"),
      }),
    );
    expect(c.querySelector(".hk-section-header-description")?.textContent).toBe("one-liner");
    expect(c.querySelector(".hk-section-header-row .hk-section-header-actions .probe-action")).toBeTruthy();
  });

  it("renders the leading icon inside the row", () => {
    const c = mount(h(HkSectionHeader, { title: "T", icon: FakeIcon }));
    expect(c.querySelector(".hk-section-header-row .hk-section-header-icon svg[data-fake-icon]")).toBeTruthy();
  });

  it("applies variant and dense classes", () => {
    const c = mount(h(HkSectionHeader, { title: "T", variant: "micro", dense: true }));
    const root = c.querySelector(".hk-section-header") as HTMLElement;
    expect(root.className).toContain("hk-section-header-micro");
    expect(root.className).toContain("hk-section-header-dense");
    const c2 = mount(h(HkSectionHeader, { title: "T", variant: "mono" }));
    expect((c2.querySelector(".hk-section-header") as HTMLElement).className).toContain("hk-section-header-mono");
  });

  it("renders the standard add verb with the title as its accessible name", () => {
    const seen: number[] = [];
    const c = mount(h(HkSectionHeader, {
      title: "Mirror URL templates",
      variant: "micro",
      add: true,
      onAdd: () => seen.push(1),
    }));
    const add = c.querySelector<HTMLButtonElement>("[data-hk-section-add]")!;
    expect(add).toBeTruthy();
    expect(add.getAttribute("aria-label")).toBe("Mirror URL templates");
    expect(add.classList.contains("hk-icon-button-24")).toBe(true);
    expect(add.classList.contains("hk-icon-button-ghost")).toBe(true);
    expect(add.disabled).toBe(false);
    add.click();
    expect(seen).toHaveLength(1);
  });

  it("honors addDisabled and the addLabel override", () => {
    const c = mount(h(HkSectionHeader, {
      title: "T",
      add: true,
      addDisabled: true,
      addLabel: "Add mirror",
    }));
    const add = c.querySelector<HTMLButtonElement>("[data-hk-section-add]")!;
    expect(add.disabled).toBe(true);
    expect(add.getAttribute("aria-label")).toBe("Add mirror");
  });

  it("does not emit add while addDisabled gates the verb", () => {
    const seen: number[] = [];
    const c = mount(h(HkSectionHeader, {
      title: "T",
      add: true,
      addDisabled: true,
      onAdd: () => seen.push(1),
    }));
    (c.querySelector<HTMLButtonElement>("[data-hk-section-add]")!).click();
    expect(seen).toHaveLength(0);
  });

  it("renders the add verb before the custom actions cluster items", () => {
    const c = mount(
      h(HkSectionHeader, { title: "T", add: true }, {
        actions: () => h("button", { class: "probe-action" }, "Export"),
      }),
    );
    const cluster = c.querySelector(".hk-section-header-actions")!;
    const children = Array.from(cluster.children);
    expect(children[0]!.matches("[data-hk-section-add]")).toBe(true);
    expect(children[1]!.classList.contains("probe-action")).toBe(true);
  });

  it("renders no add button (and no actions cluster) without add or actions", () => {
    const c = mount(h(HkSectionHeader, { title: "T" }));
    expect(c.querySelector("[data-hk-section-add]")).toBeNull();
    expect(c.querySelector(".hk-section-header-actions")).toBeNull();
    const c2 = mount(h(HkSectionHeader, { title: "T" }, {
      actions: () => h("button", { class: "probe-action" }),
    }));
    expect(c2.querySelector("[data-hk-section-add]")).toBeNull();
    expect(c2.querySelector(".hk-section-header-actions .probe-action")).toBeTruthy();
  });
});
