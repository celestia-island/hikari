/**
 * The mobile half of the context menu's leave contract (the content suite
 * runs the desktop popout shape; the sheet branch exists only under
 * useBreakpoint's mobile band, so this file pins the viewport there BEFORE
 * mount — the composable reads `window.innerWidth` in setup).
 *
 * Regression (2026-12 WoWSP report): the provider drops its logical request
 * at close, but HkMenu keeps the sheet mounted for its slide-down — the
 * title row and the item rows must survive that leave instead of emptying
 * the panel mid-slide, and the leaving level is `inert` while it fades.
 *
 * AI-generated (GLM-5.4 via DeepSeek Harness), 2026-12-14 — SySL-1.0 §2.3.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, nextTick, type App } from "vue";

import HkContextMenuProvider from "./HkContextMenuProvider";
import {
  useContextMenu,
  type ContextMenuApi,
} from "../composables/useContextMenu";

const mountedApps: App[] = [];
/** Mount containers, removed in afterEach like the sibling suites. */
const containers: HTMLElement[] = [];

const sheets = () =>
  Array.from(document.querySelectorAll(".hk-select-sheet-panel")) as HTMLElement[];

const rowsOf = (root: ParentNode) =>
  Array.from(root.querySelectorAll(".hk-menu-row")).map((r) => r.textContent);

let innerWidth = 1024;

beforeEach(() => {
  innerWidth = window.innerWidth;
  window.innerWidth = 390;
});

afterEach(() => {
  for (const app of mountedApps.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  window.innerWidth = innerWidth;
  document
    .querySelectorAll(".hk-select-popout, .hk-select-sheet-panel, .hk-select-sheet-scrim, .open-btn")
    .forEach((el) => el.remove());
  window.history.replaceState(null, "");
});

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

/** Wait until pred() holds (panel teardown settles asynchronously). */
async function until(pred: () => boolean, ms = 500): Promise<void> {
  const deadline = Date.now() + ms;
  while (!pred() && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 10));
    await nextTick();
  }
}

describe("HkContextMenuProvider — the mobile sheet's leave", () => {
  it("slides out with its title and rows still in place, inert", async () => {
    let held: ContextMenuApi | null = null;
    const Inner = defineComponent({
      name: "LeaveInner",
      setup() {
        held = useContextMenu();
        return () => <button class="open-btn">open</button>;
      },
    });
    const el = document.createElement("div");
    document.body.appendChild(el);
    containers.push(el);
    const app = createApp(
      defineComponent({
        name: "LeaveHost",
        setup: () => () => (
          <HkContextMenuProvider>
            <Inner />
          </HkContextMenuProvider>
        ),
      }),
    );
    app.mount(el);
    mountedApps.push(app);

    held!.open({
      x: 10,
      y: 40,
      title: "langyo",
      items: [
        { key: "lookup", label: "Look up" },
        { key: "copy", label: "Copy" },
      ],
      onSelect: () => {},
      onClose: () => {},
    });
    await settle();
    expect(sheets()).toHaveLength(1);
    const sheet = sheets()[0];
    const level = sheet.querySelector(".hk-menu-level")!;
    expect(level.hasAttribute("inert")).toBe(false);

    held!.close();
    // The close's own flush: the sheet is mid-leave (it stays mounted
    // until the machine's deadline — a later macrotask).
    await nextTick();

    // The sheet is still sliding out WITH what it showed: the title row,
    // both rows and the dialog's name — an emptied panel would fold its
    // header band shut mid-slide.
    expect(sheets()[0]).toBe(sheet);
    expect(sheet.querySelector(".hk-select-sheet-title")?.textContent).toBe("langyo");
    expect(sheet.getAttribute("aria-label")).toBe("langyo");
    expect(rowsOf(sheet)).toEqual(["Look up", "Copy"]);
    expect(level.hasAttribute("inert")).toBe(true);

    await until(() => sheets().length === 0);
    expect(document.querySelector(".hk-select-sheet-title")).toBeNull();
  });
});
