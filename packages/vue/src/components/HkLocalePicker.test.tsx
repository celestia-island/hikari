import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import { HkLocalePicker } from "./HkLocalePicker";

/** Repo test convention: raw createApp + container queries, no @vue/test-utils. */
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

const locales = [{ code: "zh", label: "中文" }];

describe("HkLocalePicker", () => {
  it("renders the current locale uppercased on the trigger", () => {
    const c = mount(h(HkLocalePicker, { locales, currentLocale: "zh" }));
    expect(c.querySelector("button")?.textContent).toContain("ZH");
  });

  it("renders without throwing when a JS consumer passes a non-string currentLocale", () => {
    const c = mount(h(HkLocalePicker, { locales, currentLocale: 42 } as never));
    expect(c.querySelector("button")).toBeTruthy();
  });
});
