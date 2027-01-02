import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkLogo from "./HkLogo";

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

describe("HkLogo", () => {
  it("renders the alt initial for a string alt", () => {
    const c = mount(h(HkLogo, { alt: "yuzu" }));
    expect(c.querySelector(".hk-logo-initial")?.textContent).toBe("Y");
  });

  it("renders without throwing when a JS consumer passes a non-string alt", () => {
    // W795 S3-1 class: prop checks are DEV-only; junk must not throw at
    // render time.
    const c = mount(h(HkLogo, { alt: 42 } as never));
    expect(c.querySelector(".hk-logo-initial")).toBeTruthy();
  });
});
