// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";

import HkVirtualKeyboard from "./HkVirtualKeyboard";

/**
 * SSR gate for the virtual keyboard. The node environment here means
 * `window` and `document` do not exist, so a setup-time listener
 * registration cannot pass by accident: it throws `ReferenceError:
 * window is not defined` before the render produces a byte.
 */
describe("HkVirtualKeyboard SSR", () => {
  it("renders every layout without a DOM", async () => {
    for (const layout of ["native", "virtual", "gaming"] as const) {
      const app = createSSRApp({
        render: () => h(HkVirtualKeyboard, { layout }),
      });
      const html = await renderToString(app);
      expect(html, layout).toContain("hk-virtual-keyboard");
    }
  });

  it("renders platform, chordMode and controlled zones without a DOM", async () => {
    const app = createSSRApp({
      render: () =>
        h(HkVirtualKeyboard, {
          layout: "virtual",
          platform: "macos",
          chordMode: true,
          zones: ["function"],
        }),
    });
    const html = await renderToString(app);
    expect(html).toContain("hk-virtual-keyboard");
    expect(html).toContain("Command");
    expect(html).toContain('data-zone="function"');
  });
});
