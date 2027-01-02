import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkAuthSsoButton from "./HkAuthSsoButton";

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

describe("HkAuthSsoButton", () => {
  it("renders the label initial when no icon is given", () => {
    const c = mount(h(HkAuthSsoButton, { label: "Sign in" }));
    expect(c.querySelector(".hk-auth-sso-icon")?.textContent).toBe("S");
  });

  it("renders without throwing when a JS consumer passes a non-string label", () => {
    const c = mount(h(HkAuthSsoButton, { label: 42 } as never));
    expect(c.querySelector(".hk-auth-sso-icon")).toBeTruthy();
  });
});
