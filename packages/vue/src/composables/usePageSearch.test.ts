// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { createApp, defineComponent, h, nextTick, ref, type App, type VNode } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PageActionSlot, provideActionBar, useActionBar } from "./useActionBar";
import { usePageCreateAction } from "./usePageCreateAction";
import {
  usePageSearch,
  type UsePageSearchOptions,
  type UsePageSearchReturn,
} from "./usePageSearch";

/**
 * The search contract of the page-chrome grammar (`design/page-chrome.md`):
 * a page's search is ONE `HkSearchTrigger` in the Search slot of the
 * header's top-right cluster — between the create and the refresh — owning
 * one keyword namespace. The trigger decides HOW search behaves (draft
 * panel, debounce, clear); the page reads WHAT matched through the returned
 * trimmed `search`.
 *
 * Same harness as usePageCreateAction.test.ts: real mounts under a
 * stand-in for HkAdminShell (no mock of the modules under test). The
 * trigger's panel is a teleported popover, so the input is read from
 * `document` (the HkSearchTrigger.test.tsx shape).
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
}

/** Mount `content` under a stand-in for HkAdminShell; the page component is
 *  built ONCE by the caller (see usePageCreateAction.test.ts). */
function mountUnderShell(content: () => VNode): HTMLElement {
  const Shell = defineComponent({
    name: "ProbeShell",
    setup() {
      const bar = provideActionBar();
      return () => [
        h("div", { class: "probe-view" }, content()),
        h("div", { class: "probe-actions" }, bar.actions.value.flatMap((render) => render())),
      ];
    },
  });
  return mountRoot(() => h(Shell));
}

function mountRoot(content: () => VNode): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ setup: () => content });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

/** Build ONE search page and hand its keyword model to the test. */
function searchPage(options?: UsePageSearchOptions, onModel?: (model: UsePageSearchReturn) => void) {
  return defineComponent({
    name: "SearchPage",
    setup() {
      const model = usePageSearch(options);
      onModel?.(model);
      return () => h("div", { class: "page-body" }, "page");
    },
  });
}

function actionButtons(container: HTMLElement): HTMLButtonElement[] {
  return Array.from(container.querySelectorAll<HTMLButtonElement>(".probe-actions button"));
}

/** The cluster read left to right, by accessible name. */
function labels(container: HTMLElement): Array<string | null> {
  return actionButtons(container).map((button) => button.getAttribute("aria-label"));
}

function trigger(container: HTMLElement): HTMLButtonElement {
  const button = container.querySelector<HTMLButtonElement>(
    ".probe-actions button[aria-haspopup='dialog']",
  );
  expect(button, "the search trigger is registered").not.toBeNull();
  return button!;
}

function searchField(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>(".hk-search-input-field");
  expect(input, "the keyword panel is open").not.toBeNull();
  return input!;
}

/** Let the page's registration reach the shell, then open the keyword
 *  panel and hand back its input (real timers). */
async function openPanel(container: HTMLElement): Promise<HTMLInputElement> {
  await settle();
  trigger(container).click();
  await settle();
  return searchField();
}

/** The same on a fake clock: the tests advance the timers by hand. */
async function openPanelFake(container: HTMLElement): Promise<HTMLInputElement> {
  await vi.advanceTimersByTimeAsync(10);
  trigger(container).click();
  await vi.advanceTimersByTimeAsync(10);
  return searchField();
}

function typeInto(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event("input"));
}

/** The trigger's active-keyword dot (an active keyword shows it). */
function activeDot(container: HTMLElement): Element | null {
  return container.querySelector(".hk-corner-badge--dot");
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  document.body.innerHTML = "";
});

describe("usePageSearch", () => {
  it("takes the Search slot — between a create registered after it and a window opener registered before it", async () => {
    // Call order: the window opener, search, then the create LAST; the rank
    // table seats the cluster [create | primary][search][window] whatever the order.
    // The Refresh slot this pin used to ride is retired (2026-12-03), so the
    // right-hand neighbour is the Window slot instead.
    // MUT:search-in-window-slot
    const view = defineComponent({
      name: "OrderedPage",
      setup() {
        useActionBar().setActions(
          () => [h("button", { "aria-label": "Credentials" }, "Credentials")],
          PageActionSlot.Window,
        );
        usePageSearch();
        usePageCreateAction({ label: "Add", onCreate: () => {} });
        return () => h("div", { class: "page-body" }, "page");
      },
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(labels(container)).toEqual(["Add", "Search", "Credentials"]);
  });

  it("registers hikari's HkSearchTrigger under the localized name, and honours a label override", async () => {
    // MUT:search-label-override-ignored
    const plain = searchPage();
    const custom = searchPage({ label: "Filter rows" });
    const plainContainer = mountUnderShell(() => h(plain));
    const customContainer = mountUnderShell(() => h(custom));
    await settle();
    expect(trigger(plainContainer).closest(".hk-search-trigger")).not.toBeNull();
    expect(trigger(plainContainer).getAttribute("aria-label")).toBe("Search");
    expect(trigger(customContainer).getAttribute("aria-label")).toBe("Filter rows");
  });

  it("forwards the placeholder to the panel's input", async () => {
    // MUT:placeholder-passthrough-dropped
    const view = searchPage({ placeholder: "Find a row" });
    const container = mountUnderShell(() => h(view));
    const input = await openPanel(container);
    expect(input.getAttribute("placeholder")).toBe("Find a row");
  });

  it("commits a typed keyword into the model after the debounce, and serves it trimmed", async () => {
    // MUT:search-submit-dropped MUT:search-untrimmed
    vi.useFakeTimers();
    try {
      let model!: UsePageSearchReturn;
      const view = searchPage(undefined, (m) => {
        model = m;
      });
      const container = mountUnderShell(() => h(view));
      expect(model.search.value).toBe("");
      await openPanelFake(container);
      typeInto(searchField(), "  ledger ");
      // Still inside the trigger's own 300 ms debounce.
      await vi.advanceTimersByTimeAsync(50);
      expect(model.keyword.value).toBe("");
      await vi.advanceTimersByTimeAsync(400);
      expect(model.keyword.value).toBe("  ledger ");
      expect(model.search.value).toBe("ledger");
      expect(activeDot(container)).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("honours the debounce the page asked for", async () => {
    // MUT:debounce-passthrough-dropped — a dropped pass-through falls back
    // to the trigger's own 300 ms, and "ab" would still be uncommitted here.
    vi.useFakeTimers();
    try {
      let model!: UsePageSearchReturn;
      const view = searchPage({ debounce: 40 }, (m) => {
        model = m;
      });
      const container = mountUnderShell(() => h(view));
      await openPanelFake(container);
      typeInto(searchField(), "ab");
      await vi.advanceTimersByTimeAsync(20);
      expect(model.keyword.value).toBe("");
      await vi.advanceTimersByTimeAsync(40);
      expect(model.keyword.value).toBe("ab");
    } finally {
      vi.useRealTimers();
    }
  });

  it("honours the minLength the page asked for", async () => {
    // MUT:minlength-passthrough-dropped
    vi.useFakeTimers();
    try {
      let model!: UsePageSearchReturn;
      const view = searchPage({ minLength: 3, debounce: 50 }, (m) => {
        model = m;
      });
      const container = mountUnderShell(() => h(view));
      await openPanelFake(container);
      typeInto(searchField(), "ab");
      await vi.advanceTimersByTimeAsync(200);
      expect(model.keyword.value).toBe("");
    } finally {
      vi.useRealTimers();
    }
  });

  it("clearing the field resets the model — keyword, trimmed search and the active dot", async () => {
    // Enter commits at once; emptying the field is a first-class commit of
    // an empty keyword. MUT:clear-keeps-model
    vi.useFakeTimers();
    try {
      let model!: UsePageSearchReturn;
      const view = searchPage(undefined, (m) => {
        model = m;
      });
      const container = mountUnderShell(() => h(view));
      await openPanelFake(container);
      const input = searchField();
      typeInto(input, "ledger");
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
      expect(model.keyword.value).toBe("ledger");
      expect(model.search.value).toBe("ledger");
      // The dot is the trigger's read of the model, painted on the shell's
      // next pass.
      await vi.advanceTimersByTimeAsync(10);
      expect(activeDot(container)).not.toBeNull();

      typeInto(input, "");
      expect(model.keyword.value).toBe("");
      expect(model.search.value).toBe("");
      await vi.advanceTimersByTimeAsync(10);
      expect(activeDot(container)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("seeds the model from `initial`", async () => {
    let model!: UsePageSearchReturn;
    const view = searchPage({ initial: "  gpu " }, (m) => {
      model = m;
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(model.keyword.value).toBe("  gpu ");
    expect(model.search.value).toBe("gpu");
    expect(activeDot(container)).not.toBeNull();
  });

  it("shows a keyword the HOST writes to the model on the trigger", async () => {
    // The model is two-way: a host write re-renders the trigger.
    // MUT:model-prop-frozen
    let model!: UsePageSearchReturn;
    const view = searchPage(undefined, (m) => {
      model = m;
    });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(activeDot(container)).toBeNull();

    model.keyword.value = "stale";
    await settle();
    expect(activeDot(container)).not.toBeNull();

    model.keyword.value = "";
    await settle();
    expect(model.search.value).toBe("");
    expect(activeDot(container)).toBeNull();
  });

  it("hides the trigger while visible() is false and brings it back when it flips", async () => {
    // The closed gate emits NOTHING: the cluster is empty.
    // MUT:search-visible-ignored
    const paneActive = ref(false);
    const view = searchPage({ visible: () => paneActive.value });
    const container = mountUnderShell(() => h(view));
    await settle();
    expect(actionButtons(container)).toHaveLength(0);

    paneActive.value = true;
    await settle();
    expect(labels(container)).toEqual(["Search"]);
  });

  it("clears its registration when the view unmounts", async () => {
    // MUT:dispose-dropped
    const view = searchPage();
    const show = ref(true);
    const container = mountUnderShell(() =>
      show.value ? h(view) : h("div", { class: "page-filler" }, "next"),
    );
    await settle();
    expect(actionButtons(container)).toHaveLength(1);

    show.value = false;
    await settle();
    expect(actionButtons(container)).toHaveLength(0);
  });

  it("is a silent no-op outside any action-bar provider — and the keyword model still works", async () => {
    // A view mounted with no shell above it does not throw, registers
    // nothing, and keeps serving the keyword the host writes.
    // MUT:no-provider-throws
    let model!: UsePageSearchReturn;
    const view = searchPage(undefined, (m) => {
      model = m;
    });
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({ setup: () => () => h(view) });
    mounts.push({ app, container });
    expect(() => app.mount(container)).not.toThrow();
    await settle();
    expect(container.querySelector(".page-body")).not.toBeNull();
    expect(container.querySelector("button")).toBeNull();

    model.keyword.value = "  orphan ";
    expect(model.search.value).toBe("orphan");
  });
});
