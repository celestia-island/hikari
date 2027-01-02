import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import HkTokenInput, { compactTokenCount } from "./HkTokenInput";

/**
 * HkTokenInput contract pins. Every case below locks a behaviour the
 * component documents in comments but nothing enforced — the unset
 * gesture (2026-11-11 user report), the no-flicker intermediate rule
 * ("1e" commits nothing), and the decimal compaction table hosts
 * build legends on.
 *
 * (Repo test convention: raw createApp + container queries, no
 * @vue/test-utils dependency.)
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

interface Emitted {
  values: Array<number | null>;
}

function mountField(props: Record<string, unknown> = {}, track = false) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const emitted: Emitted = { values: [] };
  const Handler = defineComponent({
    setup() {
      return () =>
        h(HkTokenInput, {
          "onUpdate:modelValue": (v: number | null) => {
            if (track) emitted.values.push(v);
          },
          ...props,
        } as never);
    },
  });
  const app = createApp(Handler);
  app.mount(container);
  mounts.push({ app, container });
  return { container, emitted };
}

function valueButton(c: HTMLElement): HTMLButtonElement {
  const b = c.querySelector<HTMLButtonElement>(".hk-token-input-value");
  expect(b, "the value segment renders").toBeTruthy();
  return b!;
}

/** HkModal mounts its window content on a later macrotask, so opening
 *  the editor needs a real timer, not just microtasks. */
async function settleAfterClick() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 150));
  await nextTick();
}

async function typeIntoEditorInput(value: string) {
  const input = document.body.querySelector<HTMLInputElement>(
    ".hk-token-editor input",
  );
  expect(input, "the precision editor's numeric input is open").toBeTruthy();
  input!.value = value;
  input!.dispatchEvent(new Event("input", { bubbles: true }));
  await nextTick();
  await nextTick();
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("compactTokenCount", () => {
  it("compacts magnitudes on the documented decimal table", () => {
    expect(compactTokenCount(null)).toBe("");
    expect(compactTokenCount(NaN)).toBe("");
    expect(compactTokenCount(Infinity)).toBe("");
    expect(compactTokenCount(0)).toBe("0");
    expect(compactTokenCount(750)).toBe("750");
    expect(compactTokenCount(999)).toBe("999");
    expect(compactTokenCount(1000)).toBe("1K");
    expect(compactTokenCount(128000)).toBe("128K");
    expect(compactTokenCount(1500000)).toBe("1.5M");
    expect(compactTokenCount(1000000000)).toBe("1B");
  });

  it("rounds compaction to two decimals", () => {
    expect(compactTokenCount(1234)).toBe("1.23K");
    expect(compactTokenCount(1234567)).toBe("1.23M");
  });

  it("passes negatives through unchanged (current contract)", () => {
    // Not a documented feature — pinned so a future guard is a conscious
    // change, not a silent one.
    expect(compactTokenCount(-5)).toBe("-5");
  });
});

describe("HkTokenInput display", () => {
  it("renders an em dash for the unset value", () => {
    const { container } = mountField({ modelValue: null });
    expect(valueButton(container).textContent).toBe("—");
  });

  it("compacts in auto units", () => {
    const { container } = mountField({ modelValue: 1500000 });
    expect(valueButton(container).textContent).toBe("1.5M");
  });

  it("respects a fixed unit", () => {
    const { container } = mountField({ modelValue: 1500, unit: "K" });
    expect(valueButton(container).textContent).toBe("1.5K");
  });

  it("lets a custom format win over compaction", () => {
    const { container } = mountField({
      modelValue: 1500000,
      format: (v: number | null) => "T:" + v,
    });
    expect(valueButton(container).textContent).toBe("T:1500000");
  });

  it("mirrors the display into the segment accessible name", () => {
    const { container } = mountField({ modelValue: 128000 });
    const b = valueButton(container);
    expect(b.getAttribute("aria-haspopup")).toBe("dialog");
    expect(b.getAttribute("aria-label")).toContain("128K");
  });
});

describe("HkTokenInput precision editor", () => {
  it("opens with the value re-expressed in the seeded unit", async () => {
    const { container } = mountField({ modelValue: 1500000 });
    valueButton(container).dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settleAfterClick();
    const input = document.body.querySelector<HTMLInputElement>(
      ".hk-token-editor input",
    );
    expect(input, "the editor opens").toBeTruthy();
    expect(input!.value).toBe("1.5");
  });

  it("commits nothing for a transiently unparseable intermediate", async () => {
    const { container, emitted } = mountField({ modelValue: 1500, unit: "K" }, true);
    valueButton(container).dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settleAfterClick();

    await typeIntoEditorInput("1e");
    expect(emitted.values, '"1e" must not flicker a commit').toEqual([]);

    await typeIntoEditorInput("2");
    expect(emitted.values).toEqual([2000]);
  });

  it("unsets only when the field is deliberately emptied", async () => {
    const { container, emitted } = mountField({ modelValue: 1500, unit: "K" }, true);
    valueButton(container).dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settleAfterClick();

    await typeIntoEditorInput(" ");
    expect(emitted.values).toEqual([null]);
  });

  it("live-commits the unit-scaled absolute", async () => {
    const { container, emitted } = mountField({ modelValue: 1500, unit: "K" }, true);
    valueButton(container).dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settleAfterClick();

    await typeIntoEditorInput("2.5");
    expect(emitted.values).toEqual([2500]);
  });
});
