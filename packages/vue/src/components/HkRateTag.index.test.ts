// AI-generated: developed with the DeepSeek Harness agent (model GLM 5.3 Flash); human-directed.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkRateTag from "./HkRateTag";

interface Mounted {
  app: ReturnType<typeof createApp>;
  container: HTMLElement;
}

const mounts: Mounted[] = [];
const componentDir = resolve(dirname(fileURLToPath(import.meta.url)));

function mountRate(bytesPerSecond: number): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render() {
      return h(HkRateTag, { bytesPerSecond });
    },
  });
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

/**
 * Package-surface pin for HkRateTag plus the ±Infinity half of
 * the clamp contract. The index cannot be imported in vitest
 * (it transitively reaches the gitignored jco transpile output
 * under src/wasm — see .gitignore:52), so the surface is pinned
 * the same way the scss contract is: exact-source-text. The pin
 * requires the export line to appear EXACTLY ONCE and verbatim,
 * so a re-pointed alias (e.g. HkDateTag as HRateTag) goes red.
 */
describe("HkRateTag package surface", () => {
  it("exports the rate tag component as HRateTag from the package index", () => {
    const indexSrc = readFileSync(resolve(componentDir, "../index.ts"), "utf8");
    const lines = indexSrc.split("\n").filter((line) => line.includes("as HRateTag"));
    expect(lines).toEqual([
      'export { HkRateTag as HRateTag } from "./components/HkRateTag";',
    ]);
  });

  it.each([Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "clamps non-finite input %f to the deterministic 0 B value",
    (input) => {
      const container = mountRate(input);
      expect(container.querySelectorAll(".hk-rate-tag > span").length).toBe(3);
      expect(container.querySelector(".hk-rate-tag__value")?.textContent).toBe("0 B");
      expect(container.querySelector(".hk-rate-tag__sep")?.textContent).toBe("/");
      expect(container.querySelector(".hk-rate-tag__unit")?.textContent).toBe("s");
    },
  );
});
