import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h } from "vue";

import HkSelectionGrid, { type SelectionGridItem } from "./HkSelectionGrid";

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

const MARK =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M2 2h20v20H2z"/></svg>';

describe("HkSelectionGrid brand logos", () => {
  it("renders the supplied brand mark instead of the generic icon", () => {
    const items: SelectionGridItem[] = [
      { id: "deepseek", title: "DeepSeek", icon: FakeIcon, logo: { svg: MARK, name: "DeepSeek" } },
    ];
    const c = mount(h(HkSelectionGrid, { items }));
    const item = c.querySelector(".hk-selection-grid-item") as HTMLElement;
    const logo = item.querySelector(".hk-selection-grid-logo") as HTMLElement;
    expect(logo).toBeTruthy();
    expect(logo.getAttribute("aria-hidden")).toBe("true");
    expect(logo.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(item.querySelector("[data-fake-icon]")).toBeNull();
    expect(item.querySelector(".hk-selection-grid-name")?.textContent).toBe("DeepSeek");
  });

  it("keeps the icon path for items without a mark", () => {
    const items: SelectionGridItem[] = [{ id: "irc", title: "IRC", icon: FakeIcon }];
    const c = mount(h(HkSelectionGrid, { items }));
    expect(c.querySelector(".hk-selection-grid-logo")).toBeNull();
    expect(c.querySelector("[data-fake-icon]")).toBeTruthy();
  });

  it("falls back to the letter when a supplied mark is not renderable", () => {
    const items: SelectionGridItem[] = [
      { id: "broken", title: "Broken", logo: { svg: "<svg><script>x</script></svg>", name: "Broken" } },
    ];
    const c = mount(h(HkSelectionGrid, { items }));
    const logo = c.querySelector(".hk-selection-grid-logo") as HTMLElement;
    expect(logo.querySelector("svg")).toBeNull();
    expect(logo.querySelector(".hk-brand-mark-fallback")?.textContent).toBe("B");
  });
});
