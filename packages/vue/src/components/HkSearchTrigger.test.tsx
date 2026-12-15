import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, ref, type App } from "vue";

import HkSearchTrigger from "./HkSearchTrigger";

const apps: App[] = [];
const containers: HTMLElement[] = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  apps.push(app);
  containers.push(container);
  return container;
}

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  document.body.innerHTML = "";
});

function triggerButton(container: HTMLElement): HTMLButtonElement {
  const btn = container.querySelector<HTMLButtonElement>("button[aria-haspopup='dialog']");
  expect(btn).not.toBeNull();
  return btn!;
}

function searchField(): HTMLInputElement | null {
  return document.querySelector<HTMLInputElement>(".hk-search-input-field");
}

/** A host that actually BINDS the keyword two-way — the trigger's
 * commit guard compares against `modelValue`, so a static prop would
 * swallow every commit after the first (exactly the bug a v-model host
 * never sees). */
function mountBound(props: Record<string, unknown> = {}) {
  const commits: string[] = [];
  const state = ref("");
  const Host = {
    setup() {
      return () =>
        h(HkSearchTrigger, {
          ...props,
          modelValue: state.value,
          "onUpdate:modelValue": (v: string) => {
            state.value = v;
            commits.push(v);
          },
        });
    },
  };
  const c = mount(h(Host as never));
  return { c, commits, state };
}

describe("HkSearchTrigger", () => {
  it("renders the header-chrome trigger with an accessible name", () => {
    const c = mount(h(HkSearchTrigger, { modelValue: "" }));
    const btn = triggerButton(c);
    expect(btn.getAttribute("aria-label")).toBe("Search");
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    // No keyword → no active dot.
    expect(c.querySelector(".hk-corner-badge--dot")).toBeNull();
  });

  it("an active keyword shows the dot", () => {
    const c = mount(h(HkSearchTrigger, { modelValue: "stale" }));
    expect(c.querySelector(".hk-corner-badge--dot")).not.toBeNull();
  });

  it("click opens the panel with the input focused", async () => {
    const c = mount(h(HkSearchTrigger, { modelValue: "" }));
    triggerButton(c).click();
    await new Promise((r) => setTimeout(r, 20));
    const input = searchField();
    expect(input).not.toBeNull();
    // The panel input receives focus on open.
    expect(document.activeElement).toBe(input);
  });

  it("typing commits debounced; clearing commits immediately", async () => {
    vi.useFakeTimers();
    try {
      const { c, commits } = mountBound({ debounce: 200 });
      triggerButton(c).click();
      await vi.advanceTimersByTimeAsync(10);
      const input = searchField()!;
      input.value = "al";
      input.dispatchEvent(new Event("input"));
      await vi.advanceTimersByTimeAsync(50);
      expect(commits).toEqual([]);
      await vi.advanceTimersByTimeAsync(200);
      expect(commits).toEqual(["al"]);

      // Clearing is immediate — no debounced dot-lag.
      input.value = "";
      input.dispatchEvent(new Event("input"));
      expect(commits).toEqual(["al", ""]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("drafts shorter than minLength never commit (panel edits are free)", async () => {
    vi.useFakeTimers();
    try {
      const { c, commits } = mountBound({ minLength: 3, debounce: 50 });
      triggerButton(c).click();
      await vi.advanceTimersByTimeAsync(10);
      const input = searchField()!;
      input.value = "ab";
      input.dispatchEvent(new Event("input"));
      await vi.advanceTimersByTimeAsync(120);
      expect(commits).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("Enter commits immediately, skipping the debounce", async () => {
    vi.useFakeTimers();
    try {
      const { c, commits } = mountBound({ debounce: 5000 });
      triggerButton(c).click();
      await vi.advanceTimersByTimeAsync(10);
      const input = searchField()!;
      input.value = "ledger";
      input.dispatchEvent(new Event("input"));
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      expect(commits).toEqual(["ledger"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("renders the results slot under the field with the live draft", async () => {
    const state = ref("");
    const picked: string[] = [];
    const Host = {
      setup() {
        return () =>
          h(
            HkSearchTrigger,
            {
              modelValue: state.value,
              "onUpdate:modelValue": (v: string) => {
                state.value = v;
              },
            },
            {
              results: (scope: { draft: string; close: () => void }) =>
                h(
                  "button",
                  {
                    class: "probe-result",
                    onClick: () => {
                      picked.push(scope.draft);
                      scope.close();
                    },
                  },
                  "match:" + scope.draft,
                ),
            },
          );
      },
    };
    const c = mount(h(Host as never));
    triggerButton(c).click();
    await new Promise((r) => setTimeout(r, 0));
    // The panel mounted with the field and the host's results region.
    const region = document.querySelector(".hk-search-trigger-results");
    expect(region).not.toBeNull();
    const field = searchField()!;
    field.value = "yodo";
    field.dispatchEvent(new Event("input"));
    await new Promise((r) => setTimeout(r, 0));
    // The slot re-renders from the LOCAL draft (not the committed prop).
    const result = document.querySelector<HTMLButtonElement>(".probe-result")!;
    expect(result.textContent).toContain("yodo");
    // Picking routes the draft to the host and closes the panel.
    result.click();
    expect(picked).toEqual(["yodo"]);
    // The close rides the surface machine's leave motion — settle it
    // before asserting the panel (and its results region) is gone.
    await new Promise((r) => setTimeout(r, 400));
    expect(document.querySelector(".hk-search-trigger-results")).toBeNull();
  });

  it("renders no results region without the slot (unchanged shape)", async () => {
    const { c } = mountBound();
    triggerButton(c).click();
    await new Promise((r) => setTimeout(r, 0));
    expect(searchField()).not.toBeNull();
    expect(document.querySelector(".hk-search-trigger-results")).toBeNull();
  });

  it("a pending debounced commit lands even after the panel closes", async () => {
    vi.useFakeTimers();
    try {
      const { c, commits } = mountBound({ debounce: 30_000 });
      triggerButton(c).click();
      await vi.advanceTimersByTimeAsync(10);
      const input = searchField()!;
      input.value = "gpu";
      input.dispatchEvent(new Event("input"));
      await vi.advanceTimersByTimeAsync(50);
      expect(commits).toEqual([]);
      // Close with the debounce still pending — the trigger flushes the
      // draft (the popover tears the input, and its timer, down).
      triggerButton(c).click();
      expect(commits).toEqual(["gpu"]);
    } finally {
      vi.useRealTimers();
    }
  });
});
