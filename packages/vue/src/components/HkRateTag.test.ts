import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkRateTag from "./HkRateTag";

interface Mounted {
  app: ReturnType<typeof createApp>;
  container: HTMLElement;
}

const mounts: Mounted[] = [];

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

describe("HkRateTag segments", () => {
  it("renders exactly three spans: value, sep, unit", () => {
    const container = mountRate(1_048_576 * 1.2);
    const spans = container.querySelectorAll(".hk-rate-tag > span");
    expect(spans.length).toBe(3);
    expect(spans[0]!.className).toBe("hk-rate-tag__value");
    expect(spans[1]!.className).toBe("hk-rate-tag__sep");
    expect(spans[2]!.className).toBe("hk-rate-tag__unit");
  });

  it("renders 1.2 MiB/s for 1_048_576 * 1.2 (formatBytes, no rescale)", () => {
    const container = mountRate(1_048_576 * 1.2);
    expect(container.querySelector(".hk-rate-tag__value")?.textContent).toBe("1.2 MiB");
    expect(container.querySelector(".hk-rate-tag__sep")?.textContent).toBe("/");
    expect(container.querySelector(".hk-rate-tag__unit")?.textContent).toBe("s");
  });

  it("renders sub-kibibyte rates as whole bytes: 999 -> 999 B /s", () => {
    const container = mountRate(999);
    expect(container.querySelector(".hk-rate-tag__value")?.textContent).toBe("999 B");
  });

  it.each([0, -5, Number.NaN])(
    "clamps non-finite / negative input %s to the deterministic 0 B value",
    (input) => {
      const container = mountRate(input);
      // The three-segment line still renders — never hides itself.
      expect(container.querySelectorAll(".hk-rate-tag > span").length).toBe(3);
      expect(container.querySelector(".hk-rate-tag__value")?.textContent).toBe("0 B");
      expect(container.querySelector(".hk-rate-tag__sep")?.textContent).toBe("/");
      expect(container.querySelector(".hk-rate-tag__unit")?.textContent).toBe("s");
    },
  );
});