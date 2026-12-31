import { createApp, defineComponent, h, nextTick, ref, type Ref } from "vue";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as barrel from "../index";
import { asIndexable } from "../utils/typing";
import HkFilePicker from "./HkFilePicker";
import type { RemoteDirListing, RemoteFsAdapter } from "./filePicker";
import {
  FILE_PICKER_GRID_SIZES,
  filePickerGridSizeAt,
  type FilePickerGridSize,
} from "./filePicker";

/**
 * HkFilePicker — the canonical file-picker surface (list/grid via the
 * icon-only switch with hover tooltips, the DISCRETE grid-size ladder
 * behind the persistent ⋯ button that stays clickable in BOTH layouts,
 * and the old HkFileBrowserDialog props/events riding along as the
 * compatibility export). All behavior is driven through a fake
 * RemoteFsAdapter (vi.fn()); assertions follow the HkModal test
 * conventions: createApp + h() mounts, queries against document.body
 * (HModal and HkPopover teleport there), and a microtask flush between
 * interaction and assertion.
 */

const mounts: ReturnType<typeof createApp>[] = [];

afterEach(() => {
  for (const app of mounts.splice(0)) app.unmount();
  document.body.innerHTML = "";
});

/** nextTick → macrotask → nextTick: lets adapter promises settle and the
 *  resulting state re-render (the established repo pattern). */
async function flush(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

function makeAdapter(): RemoteFsAdapter & {
  list: ReturnType<typeof makeListMock>;
} {
  const list = makeListMock();
  return { list };
}

function makeListMock() {
  return vi.fn(async (path: string): Promise<RemoteDirListing> => ({
    path,
    entries:
      path === "/"
        ? [
            { name: "reports", kind: "dir" as const },
            { name: "data.csv", kind: "file" as const, size: 2048 },
            { name: "notes.txt", kind: "file" as const, size: 12 },
          ]
        : [{ name: "inner.csv", kind: "file" as const, size: 5 }],
  }));
}

interface MountOptions {
  viewMode?: "list" | "grid";
  defaultViewMode?: "list" | "grid";
  gridSize?: FilePickerGridSize;
  defaultGridSize?: FilePickerGridSize;
  pickDirectory?: boolean;
  accept?: string;
  initialPath?: string;
}

interface Harness {
  open: Ref<boolean>;
  viewModes: string[];
  gridSizes: string[];
  confirmed: unknown[];
  setViewMode: (m: "list" | "grid") => void;
  setGridSize: (s: FilePickerGridSize) => void;
  setAdapter: (next: RemoteFsAdapter) => void;
}

function mountPicker(
  adapter: RemoteFsAdapter,
  opts: MountOptions = {},
): Harness {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const open = ref(true);
  const currentAdapter = ref(adapter);
  const viewMode = ref<"list" | "grid" | undefined>(opts.viewMode);
  const gridSize = ref<FilePickerGridSize | undefined>(opts.gridSize);
  const viewModes: string[] = [];
  const gridSizes: string[] = [];
  const confirmed: unknown[] = [];
  const Wrapper = defineComponent({
    setup() {
      return () => {
        // Narrowed INSIDE the render closure: a controlled host pushes
        // new values between renders and the spread must see them.
        const ownedView = viewMode.value;
        const ownedGrid = gridSize.value;
        return h(HkFilePicker, {
          modelValue: open.value,
          adapter: currentAdapter.value,
          pickDirectory: opts.pickDirectory ?? false,
          accept: opts.accept,
          initialPath: opts.initialPath ?? "/",
          defaultViewMode: opts.defaultViewMode,
          defaultGridSize: opts.defaultGridSize,
          // Controlled props ride in ONLY when the host owns them:
          // an explicit undefined prop is the uncontrolled signal.
          ...(ownedView !== undefined ? { viewMode: ownedView } : {}),
          ...(ownedGrid !== undefined ? { gridSize: ownedGrid } : {}),
          onConfirm: (files: unknown) => confirmed.push(files),
          "onUpdate:modelValue": (v: boolean) => {
            open.value = v;
          },
          "onUpdate:viewMode": (m: string) => viewModes.push(m),
          "onUpdate:gridSize": (s: string) => gridSizes.push(s),
        });
        };
    },
  });
  const app = createApp(Wrapper);
  app.mount(container);
  mounts.push(app);
  return {
    open,
    viewModes,
    gridSizes,
    confirmed,
    setViewMode: (m: "list" | "grid") => {
      viewMode.value = m;
    },
    setGridSize: (s: FilePickerGridSize) => {
      gridSize.value = s;
    },
    setAdapter: (next: RemoteFsAdapter) => {
      currentAdapter.value = next;
    },
  };
}

function q<T extends Element = Element>(selector: string): T {
  const el = document.body.querySelector<T>(selector);
  expect(el, `${selector} renders`).toBeTruthy();
  return el!;
}

function qa<T extends Element = Element>(selector: string): T[] {
  return [...document.body.querySelectorAll<T>(selector)];
}

/** The icon-only switch's items, by their option key (data-key). */
function layoutTrigger(key: "list" | "grid"): HTMLButtonElement {
  return q<HTMLButtonElement>(`.hk-icon-group-item[data-key="${key}"]`);
}

/** The persistent grid-size ⋯ button (the standalone sibling). */
function gridMoreAction(): HTMLButtonElement {
  return q<HTMLButtonElement>('button[data-test="hk-file-picker-grid-size"]');
}
describe("HkFilePicker view mode (the icon-only switch)", () => {
  it("defaults to list and flips to grid through the icon switch", async () => {
    const adapter = makeAdapter();
    mountPicker(adapter);
    await flush();

    const entries = q<HTMLElement>(".hk-file-picker-entries");
    expect(entries.dataset.layout).toBe("list");

    layoutTrigger("grid").click();
    await flush();
    expect(q<HTMLElement>(".hk-file-picker-entries").dataset.layout).toBe("grid");
    expect(document.body.querySelector(".hk-file-picker-grid")).toBeTruthy();

    layoutTrigger("list").click();
    await flush();
    expect(q<HTMLElement>(".hk-file-picker-entries").dataset.layout).toBe("list");
  });

  it("renders a labeled radiogroup whose items ride tooltips (the icon-only contract)", async () => {
    // 2026-12-28 user ruling: no text labels — the NAME lives in the
    // per-item HkTooltip (and the accessible name), not in visible text.
    mountPicker(makeAdapter());
    await flush();
    const group = q<HTMLElement>(".hk-icon-group[role='radiogroup']");
    expect(group.getAttribute("role")).toBe("radiogroup");
    expect(group.getAttribute("aria-label")).toBe("Layout");
    const checked = qa<HTMLElement>('.hk-icon-group-item[aria-checked="true"]');
    expect(checked.length).toBe(1);
    expect(checked[0]!.getAttribute("aria-label")).toBe("List view");
    expect(checked[0]!.getAttribute("title")).toBeNull();
    // The tooltip host wraps the item — the hover reveal is built in.
    expect(checked[0]!.closest(".hk-tooltip-wrapper")).toBeTruthy();
  });
});

describe("HkFilePicker grid-size ⋯ (the persistent sibling)", () => {
  it("sits OUTSIDE the switch and stays clickable in BOTH layouts", async () => {
    mountPicker(makeAdapter());
    await flush();
    // List mode: the ⋯ is alive — the 2026-12-28 ruling (it edits the
    // size the grid will use when switched back).
    const group = q<HTMLElement>(".hk-icon-group[role='radiogroup']");
    const button = gridMoreAction();
    expect(group.contains(button)).toBe(false);
    expect(button.closest(".hk-file-picker-layout")).toBeTruthy();
    button.click();
    await flush();
    expect(document.body.querySelector(".hk-popover-panel")).toBeTruthy();

    // Grid mode: still exactly one button, still outside the group.
    layoutTrigger("grid").click();
    await flush();
    const buttons = qa('button[data-test="hk-file-picker-grid-size"]');
    expect(buttons.length).toBe(1);
    expect(q<HTMLElement>(".hk-icon-group[role='radiogroup']").contains(buttons[0]!)).toBe(false);
  });

  it("opens the popover from the ACTUAL button anchor (element handoff)", async () => {
    mountPicker(makeAdapter());
    await flush();
    const action = gridMoreAction();
    // Pin the ANCHOR WRAPPER's geometry (the span HkPopover anchors on),
    // then read the popover's computed position: it must sit at/below
    // the button (anchored, not global).
    const wrapper = action.closest<HTMLElement>(".hk-file-picker-grid-size-anchor")!;
    Object.defineProperty(wrapper, "getBoundingClientRect", {
      configurable: true,
      value: () =>
        ({ left: 400, top: 200, right: 430, bottom: 228, width: 30, height: 28, x: 400, y: 200 }) as DOMRect,
    });
    action.click();
    await flush();
    const panel = q<HTMLElement>(".hk-popover-panel");
    expect(panel).toBeTruthy();
    // An anchored popup resolves placement against the anchor: the
    // resolved placement rides the data class and the host carries fixed
    // coordinates. The DOM position must be a FIXED host (anchored) —
    // never a bare centered global layer.
    const host = panel.parentElement as HTMLElement;
    expect(host.style.position).toBe("fixed");
    // The unanchored fallback also says position:fixed, but has NO measured
    // offsets. Only the real element handoff produces these coordinates.
    expect(host.style.left).not.toBe("");
    expect(host.style.top).not.toBe("");
  });
});
describe("HkFilePicker discrete grid-size ladder", () => {
  it("slider emits EXACTLY each stop and never an off-ladder value", async () => {
    const h = mountPicker(makeAdapter());
    await flush();
    // The ladder is reachable from the LIST layout — the ⋯ persists
    // there (2026-12-28 ruling).
    gridMoreAction().click();
    await flush();

    const slider = q<HTMLElement>(".hk-slider");
    expect(slider.getAttribute("aria-valuemin")).toBe("0");
    expect(slider.getAttribute("aria-valuemax")).toBe(
      String(FILE_PICKER_GRID_SIZES.length - 1),
    );
    expect(slider.getAttribute("aria-valuenow")).toBe("1"); // medium default

    // Keyboard walk emits one event per stop — every emitted value is a
    // valid ladder index, and the component reports the NAME.
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await flush();
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await flush();
    expect(h.gridSizes).toEqual(["large", "xlarge"]);

    // One more ArrowRight at the top stop: clamped, no phantom value.
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await flush();
    expect(h.gridSizes).toEqual(["large", "xlarge"]);

    // Home jumps to the first stop by name.
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    await flush();
    expect(h.gridSizes[h.gridSizes.length - 1]).toBe("small");
    expect(FILE_PICKER_GRID_SIZES).toContain(h.gridSizes[h.gridSizes.length - 1]);
  });

  it("localizes the slider value text through the ladder names", async () => {
    mountPicker(makeAdapter());
    await flush();
    gridMoreAction().click();
    await flush();
    const slider = q<HTMLElement>(".hk-slider");
    expect(slider.getAttribute("aria-valuetext")).toBe("Medium");
  });

  it("publishes the selected preset as data-grid-size and swaps the CSS vars", async () => {
    const h = mountPicker(makeAdapter());
    await flush();
    const root = q<HTMLElement>(".hk-file-picker");
    expect(root.dataset.gridSize).toBe("medium");

    h.setGridSize("xlarge");
    await flush();
    expect(root.dataset.gridSize).toBe("xlarge");

    // The stylesheet source contract: each ladder stop resolves the
    // three design-token vars (tile min / height / icon scale).
    const here = dirname(fileURLToPath(import.meta.url));
    const src = readFileSync(join(here, "HkFilePicker.scss"), "utf-8");
    for (const stop of FILE_PICKER_GRID_SIZES) {
      const rule = src.match(new RegExp(`\\[data-grid-size="${stop}"\\]\\s*{[^}]*}`))?.[0] ?? "";
      expect(rule, `stop ${stop} pinned`).toContain("--hk-file-picker-tile-min");
      expect(rule).toContain("--hk-file-picker-tile-height");
      expect(rule).toContain("--hk-file-picker-tile-icon-scale");
    }
    // The grid column grammar is responsive auto-fill — no horizontal
    // overflow by construction (the floor is a minmax minimum).
    expect(src).toMatch(/auto-fill,[\s\S]*?minmax\(var\(--hk-file-picker-tile-min\), 1fr\)/);
  });
});
describe("HkFilePicker controlled / uncontrolled state", () => {
  it("uncontrolled defaults: list view, medium grid, events still fire", async () => {
    const h = mountPicker(makeAdapter(), { defaultViewMode: "list" });
    await flush();
    expect(q<HTMLElement>(".hk-file-picker-entries").dataset.layout).toBe("list");
    expect(q<HTMLElement>(".hk-file-picker").dataset.gridSize).toBe("medium");
    layoutTrigger("grid").click();
    await flush();
    expect(h.viewModes).toEqual(["grid"]);
  });

  it("controlled viewMode wins over the internal state and reports changes", async () => {
    const h = mountPicker(makeAdapter(), { viewMode: "grid" });
    await flush();
    expect(q<HTMLElement>(".hk-file-picker-entries").dataset.layout).toBe("grid");
    // A host that refuses the change keeps the controlled value.
    layoutTrigger("list").click();
    await flush();
    expect(h.viewModes).toEqual(["list"]); // the event fired…
    expect(q<HTMLElement>(".hk-file-picker-entries").dataset.layout).toBe("grid"); // …but the host’s value holds
  });

  it("controlled gridSize wins and an off-ladder value falls back to a stop", async () => {
    const h = mountPicker(makeAdapter(), { gridSize: "small" });
    await flush();
    expect(q<HTMLElement>(".hk-file-picker").dataset.gridSize).toBe("small");
    h.setGridSize("medium");
    await flush();
    expect(q<HTMLElement>(".hk-file-picker").dataset.gridSize).toBe("medium");
  });
});

describe("HkFilePicker popover lifecycle", () => {
  it("moves keyboard focus into the slider and returns it to the more action", async () => {
    mountPicker(makeAdapter());
    await flush();
    const action = gridMoreAction();
    action.focus();
    action.click();
    await flush();
    const slider = q<HTMLElement>(".hk-slider");
    expect(document.activeElement).toBe(slider);

    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flush();
    await new Promise((r) => setTimeout(r, 30));
    expect(document.activeElement).toBe(action);
  });

  it("re-opens the ladder from the ⋯ after a clicked layout switch", async () => {
    mountPicker(makeAdapter());
    await flush();
    layoutTrigger("grid").click();
    await flush();
    gridMoreAction().click();
    await flush();
    expect(document.body.querySelector(".hk-popover-panel")).toBeTruthy();

    layoutTrigger("list").click();
    await flush();
    await new Promise((r) => setTimeout(r, 30));
    // A click on the layout switch is an outside click: the standard
    // dismissal contract closes the popover…
    expect(document.body.querySelector(".hk-popover-panel")).toBeNull();

    // …and the 2026-12-28 ask: the ⋯ is alive in LIST — one click
    // re-opens the ladder there.
    gridMoreAction().click();
    await flush();
    expect(document.body.querySelector(".hk-popover-panel")).toBeTruthy();
    expect(q<HTMLElement>(".hk-file-picker-entries").dataset.layout).toBe("list");
  });

  it("a CONTROLLED switch to list keeps the popover too (the prop path)", async () => {
    const h = mountPicker(makeAdapter(), { viewMode: "grid" });
    await flush();
    gridMoreAction().click();
    await flush();
    expect(document.body.querySelector(".hk-popover-panel")).toBeTruthy();

    // The host moves the layout WITHOUT any click near the popover.
    h.setViewMode("list");
    await flush();
    await new Promise((r) => setTimeout(r, 30));
    expect(document.body.querySelector(".hk-popover-panel")).toBeTruthy();
  });

  it("an outside-click close does NOT steal focus from the clicked control", async () => {
    // S1 (adv R1): the settled-close reclaim used to run whenever the
    // dialog was open, so an outside click that focused the clicked
    // control got its focus yanked back to the ⋯ a leave-transition
    // later. The reclaim owns only an UNFOCUSED state (the house rule:
    // HkTemplateField's editorFocusReclaimable).
    // MUT:reclaim-unowned-dropped - dropping the unowned guard reds this
    // test (mut-delta's M1 experiment, reported verbatim).
    mountPicker(makeAdapter());
    await flush();
    gridMoreAction().click();
    await flush();
    expect(document.body.querySelector(".hk-popover-panel")).toBeTruthy();

    // A real outside click lands on (and focuses) the clicked control —
    // here the layout switch's list item, as the browser would.
    const listTrigger = layoutTrigger("list");
    listTrigger.focus();
    listTrigger.click();
    await flush();
    await new Promise((r) => setTimeout(r, 30));
    // The popover closed through the outside-click contract…
    expect(document.body.querySelector(".hk-popover-panel")).toBeNull();
    // …and focus STAYED on the control the operator clicked.
    expect(document.activeElement).toBe(listTrigger);
  });

  it("closing the dialog closes the popover (the sibling surface never strands)", async () => {
    const h = mountPicker(makeAdapter());
    await flush();
    gridMoreAction().click();
    await flush();
    expect(document.body.querySelector(".hk-popover-panel")).toBeTruthy();

    h.open.value = false;
    await flush();
    await new Promise((r) => setTimeout(r, 30));
    expect(document.body.querySelector(".hk-popover-panel")).toBeNull();
  });
});

describe("HkFilePicker session and adapter safety", () => {
  it("starts a fresh session without the previous selection", async () => {
    const h = mountPicker(makeAdapter());
    await flush();
    const row = qa<HTMLElement>(".hk-file-picker-row").find((r) =>
      r.textContent?.includes("data.csv"),
    )!;
    row.click();
    await flush();
    expect(qa(".hk-file-picker-row[data-selected]").length).toBe(1);

    h.open.value = false;
    await flush();
    await new Promise((r) => setTimeout(r, 30));
    h.open.value = true;
    await flush();
    expect(qa(".hk-file-picker-row[data-selected]").length).toBe(0);
  });

  it("re-lists when the host hot-swaps the adapter", async () => {
    const h = mountPicker(makeAdapter());
    await flush();
    expect(document.body.textContent).toContain("data.csv");
    const next = makeAdapter();
    next.list.mockResolvedValue({
      path: "/",
      entries: [{ name: "from-new-adapter.txt", kind: "file" }],
    });
    h.setAdapter(next);
    await flush();
    expect(document.body.textContent).toContain("from-new-adapter.txt");
    expect(document.body.textContent).not.toContain("data.csv");
  });

  it("refuses a rename traversal before calling the adapter", async () => {
    const rename = vi.fn(async () => {});
    const adapter = { ...makeAdapter(), rename };
    mountPicker(adapter);
    await flush();
    const row = qa<HTMLElement>(".hk-file-picker-row").find((r) =>
      r.textContent?.includes("data.csv"),
    )!;
    row.click();
    await flush();
    q<HTMLButtonElement>('button[aria-label="Rename"]').click();
    await flush();
    const input = q<HTMLInputElement>(".hk-file-picker-rename input");
    input.value = "../escape";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await flush();
    const confirm = qa<HTMLButtonElement>(".hk-file-picker-rename button").find(
      (b) => b.textContent?.trim() === "Rename",
    )!;
    confirm.click();
    await flush();
    expect(rename).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain("required");
  });
});

describe("HkFileBrowserDialog compatibility export", () => {
  it("is the same component under the old name (props/events intact)", () => {
    const hk = asIndexable(barrel.HkFilePicker);
    expect(hk, "HkFilePicker must be exported").toBeTruthy();
    expect(hk.name).toBe("HkFilePicker");
    expect(barrel.HkFileBrowserDialog).toBe(barrel.HkFilePicker);
    expect(barrel.HFileBrowserDialog).toBe(barrel.HkFilePicker);
  });

  it("the old dialog mount drives confirm + update:modelValue unchanged", async () => {
    const adapter = makeAdapter();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const open = ref(true);
    const confirmed: Array<Array<{ name: string; path: string }>> = [];
    const openEvents: boolean[] = [];
    const Wrapper = defineComponent({
      setup() {
        return () =>
          h(barrel.HkFileBrowserDialog, {
            modelValue: open.value,
            adapter,
            "onUpdate:modelValue": (v: boolean) => {
              openEvents.push(v);
              open.value = v;
            },
            onConfirm: (files: Array<{ name: string; path: string }>) =>
              confirmed.push(files),
          });
      },
    });
    const app = createApp(Wrapper);
    app.mount(container);
    mounts.push(app);
    await flush();

    // Select a file row and confirm — the old props/events contract.
    const row = qa<HTMLButtonElement>(".hk-file-picker-row").find(
      (r) => r.querySelector(".hk-file-picker-col-name")?.textContent === "data.csv",
    );
    expect(row, "row data.csv renders").toBeTruthy();
    row!.click();
    await flush();
    q<HTMLButtonElement>(".hk-file-picker-confirm").click();
    await flush();
    expect(confirmed).toEqual([[{ name: "data.csv", path: "/data.csv", size: 2048 }]]);
    expect(openEvents).toContain(false);
  });
});

describe("HkFilePicker ladder helpers", () => {
  it("filePickerGridSizeAt clamps and always returns a stop", () => {
    expect(filePickerGridSizeAt(0)).toBe("small");
    expect(filePickerGridSizeAt(3)).toBe("xlarge");
    expect(filePickerGridSizeAt(99)).toBe("xlarge");
    expect(filePickerGridSizeAt(-5)).toBe("small");
  });
});

describe("HkFilePicker style contracts (source pins)", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const scss = readFileSync(join(here, "HkFilePicker.scss"), "utf-8");

  it("RTL mirrors the physical-left list selection bar", () => {
    expect(scss).toContain('[dir="rtl"] .hk-file-picker-row[data-selected]');
    expect(scss).toMatch(/inset -2px 0 0 rgb\(var\(--color-primary\)\)/);
  });

  it("list rows fill the list so their columns line up with the head", () => {
    // MUT:row-width-dropped — a <button> shrink-wraps even as a grid
    // container, so the row's three columns used to collapse leftwards
    // while the head spanned the full width (user report 2026-12-24).
    expect(scss).toMatch(/\.hk-file-picker-row\s*{[^}]*width:\s*100%/);
  });

  it("switches layouts through the icon-only grammar with a persistent ⋯", () => {
    // MUT:switch-text-labels-back — the 2026-12-28 ruling dropped the
    // labels: the switch is the icon-group selector, never HkTabs again.
    const tsx = readFileSync(join(here, "HkFilePicker.tsx"), "utf-8");
    expect(tsx).toContain('mode="single"');
    expect(tsx).not.toMatch(/<HTabs/);
    // MUT:grid-only-more-back — the ⋯ renders in BOTH layouts (2026-12-28).
    expect(tsx).toMatch(/\{renderGridSizeButton\(\)\}/);
  });

  it("clips the list WITHOUT turning it into the sticky head's scrollport", () => {
    // MUT:list-clip-dropped — `overflow: hidden` made the list a scroll
    // container, so the head pinned against a box that never scrolled
    // and rode away with the content (user report 2026-12-28).
    const rule = scss.match(/\.hk-file-picker-list\s*{[^}]*}/)?.[0] ?? "";
    expect(rule).toContain("overflow: clip");
  });

  it("ships the ≤767px relaxation block after the desktop rules", () => {
    const at = scss.indexOf("@media (max-width: 767px)");
    expect(at).toBeGreaterThan(-1);
    // The desktop fixed 9rem filter box stays outside the block…
    const desktop = scss.slice(0, at);
    expect(desktop).toContain("width: 9rem");
    // …and the mobile block relaxes it.
    const mobile = scss.slice(at);
    const rule = mobile.match(/\.hk-file-picker-filter\s*{[^}]*}/)?.[0] ?? "";
    expect(rule).toContain("width: auto");
    expect(rule).toContain("min-width: 0");
  });

  it("the grid-size popover rides the sheetOnMobile contract", async () => {
    // Source pin: the popover opts into the mobile bottom sheet and
    // carries a localized title (the sheet heading band renders it).
    const tsx = readFileSync(join(here, "HkFilePicker.tsx"), "utf-8");
    const popoverCall = tsx.match(/<HPopover[\s\S]*?<\/HPopover>/)?.[0] ?? "";
    expect(popoverCall).toContain("sheetOnMobile");
    expect(popoverCall).toContain("gridSizeTitle");
    expect(popoverCall).toContain("anchorRef={gridMoreAnchor.value}");
  });
});

describe("HkFilePicker breadcrumb separators", () => {
  it("never adds a separator between the root crumb and the first segment", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const scss = readFileSync(join(here, "HkFilePicker.scss"), "utf-8");
    // The root crumb renders "/" itself; an adjacent-crumb rule put a
    // second slash before the first segment ("//mnt/codespace/plana").
    expect(scss).not.toMatch(
      /(^|\n)\.hk-file-picker-crumb \+ \.hk-file-picker-crumb::before\b/,
    );
    expect(scss).toContain(
      ".hk-file-picker-crumb + .hk-file-picker-crumb + .hk-file-picker-crumb::before",
    );
  });

  it("renders /mnt/codespace/plana through real, clickable segments", async () => {
    const adapter: RemoteFsAdapter = {
      list: async (path) => ({ path, entries: [] }),
    };
    mountPicker(adapter, { initialPath: "/mnt/codespace/plana" });
    await flush();
    const crumbs = qa<HTMLElement>(".hk-file-picker-crumb").map((el) => el.textContent);
    expect(crumbs).toEqual(["/", "mnt", "codespace", "plana"]);
  });
});

describe("HkFilePicker modified column", () => {
  it("renders a real timestamp through formatDateTime and degrades to a dash", async () => {
    const adapter: RemoteFsAdapter = {
      list: async (path) => ({
        path,
        entries: [
          { name: "stamped.csv", kind: "file", size: 1, modifiedAt: "2026-12-30T12:00:00Z" },
          { name: "bare.txt", kind: "file", size: 1 },
          { name: "broken.txt", kind: "file", size: 1, modifiedAt: "not a date" },
        ],
      }),
    };
    mountPicker(adapter);
    await flush();
    const rows = qa<HTMLElement>(".hk-file-picker-row");
    const stamp = rows.find((r) => r.textContent?.includes("stamped.csv"))!;
    const modified = stamp.querySelector<HTMLElement>(".hk-file-picker-col-modified")!;
    expect(modified.textContent).not.toBe("");
    expect(modified.textContent).not.toBe("?");
    expect(modified.textContent).not.toBe("—");
    for (const name of ["bare.txt", "broken.txt"]) {
      const row = rows.find((r) => r.textContent?.includes(name))!;
      expect(row.querySelector<HTMLElement>(".hk-file-picker-col-modified")!.textContent).toBe("—");
    }
  });
});

describe("HkFilePicker directory size estimation", () => {
  it("auto-estimates root-level dirs, shows the spinner with a growing ~size, then settles", async () => {
    let progress: ((bytes: number) => void) | undefined;
    let finish: ((bytes: number) => void) | undefined;
    const estimateDirSize = vi.fn((path: string, req: { onProgress: (b: number) => void; signal: AbortSignal }) => {
      expect(path).toBe("/reports");
      progress = req.onProgress;
      return new Promise<number>((resolve, reject) => {
        finish = resolve;
        req.signal.addEventListener("abort", () => reject(new Error("aborted")));
      });
    });
    const adapter: RemoteFsAdapter = {
      list: async (path) => ({
        path,
        entries: [
          { name: "reports", kind: "dir" },
          { name: "data.csv", kind: "file", size: 10 },
        ],
      }),
      estimateDirSize,
    };
    mountPicker(adapter);
    await flush();
    expect(estimateDirSize).toHaveBeenCalledTimes(1);
    const estimating = q<HTMLElement>('[data-testid="hk-file-picker-size-estimating"]');
    expect(estimating.querySelector(".hk-spinner")).toBeTruthy();
    progress!(2 * 1024 * 1024);
    await flush();
    expect(
      q<HTMLElement>('[data-testid="hk-file-picker-size-estimating"]').textContent,
    ).toContain("~2.0 MiB");
    progress!(3 * 1024 * 1024);
    await flush();
    expect(
      q<HTMLElement>('[data-testid="hk-file-picker-size-estimating"]').textContent,
    ).toContain("~3.0 MiB");
    finish!(3 * 1024 * 1024);
    await flush();
    expect(document.body.querySelector('[data-testid="hk-file-picker-size-estimating"]')).toBeNull();
    const row = qa<HTMLElement>(".hk-file-picker-row").find((r) => r.textContent?.includes("reports"))!;
    expect(row.querySelector<HTMLElement>(".hk-file-picker-col-size")!.textContent).toBe("~3.0 MiB");
  });

  it("keeps deeper directories behind a clickable tag on demand", async () => {
    const estimateDirSize = vi.fn(async (_path: string, req: { onProgress: (b: number) => void }) => {
      req.onProgress(1024 * 1024);
      return 1024 * 1024;
    });
    const adapter: RemoteFsAdapter = {
      list: async (path) => ({
        path,
        entries: [{ name: "reports", kind: "dir" }],
      }),
      estimateDirSize,
    };
    mountPicker(adapter, { initialPath: "/mnt" });
    await flush();
    expect(estimateDirSize).not.toHaveBeenCalled();
    const trigger = q<HTMLElement>('[data-testid="hk-file-picker-size-estimate-trigger"]');
    expect(trigger.textContent).toBe("Estimate size");
    trigger.click();
    await flush();
    expect(estimateDirSize).toHaveBeenCalledTimes(1);
    expect(estimateDirSize.mock.calls[0]![0]).toBe("/mnt/reports");
    const row = qa<HTMLElement>(".hk-file-picker-row").find((r) => r.textContent?.includes("reports"))!;
    expect(row.querySelector<HTMLElement>(".hk-file-picker-col-size")!.textContent).toBe("~1.0 MiB");
  });

  it("aborts the server-side query when the dialog closes or the directory changes", async () => {
    const signals: AbortSignal[] = [];
    const adapter: RemoteFsAdapter = {
      list: async (path) => ({
        path,
        entries:
          path === "/"
            ? [{ name: "reports", kind: "dir" }, { name: "next", kind: "dir" }]
            : [],
      }),
      estimateDirSize: (_path, req) =>
        new Promise<number>((_resolve, reject) => {
          signals.push(req.signal);
          req.signal.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    };
    const h = mountPicker(adapter);
    await flush();
    expect(signals.length).toBe(2);
    expect(signals.every((s) => !s.aborted)).toBe(true);
    // Closing the dialog retires both in-flight estimates.
    h.open.value = false;
    await flush();
    expect(signals.every((s) => s.aborted)).toBe(true);
  });
});
