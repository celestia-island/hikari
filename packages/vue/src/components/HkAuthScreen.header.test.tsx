import { describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkAuthScreen from "./HkAuthScreen";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

describe("HkAuthScreen header slot", () => {
  it("renders the header element when the slot has content", () => {
    const c = mount(h(HkAuthScreen, null, { header: () => h("b", "brand") }));
    expect(c.querySelector(".hk-auth-screen-header")).not.toBeNull();
    expect(c.querySelector(".hk-auth-screen-header b")?.textContent).toBe("brand");
  });

  it("MUT:empty-header-wrapper — a slot that renders nothing leaves NO header element", () => {
    // erp's UserShell passes a header slot whose anonymous posture renders
    // empty (#410): `slots.header && …` only checks the slot was PROVIDED,
    // so `.hk-auth-screen-header` survived with its margins and held a
    // zero-height box in the anonymous stage.
    const c = mount(h(HkAuthScreen, null, { header: () => [] }));
    expect(c.querySelector(".hk-auth-screen-header")).toBeNull();
  });

  it("no header slot at all leaves no header element either", () => {
    const c = mount(h(HkAuthScreen, null, {}));
    expect(c.querySelector(".hk-auth-screen-header")).toBeNull();
  });
});
