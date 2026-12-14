import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, nextTick, ref, type App } from "vue";

import HkContextMenuProvider from "./HkContextMenuProvider";
import HkTagDotRow from "./HkTagDotRow";
import {
  useContextMenu,
  type ContextMenuApi,
} from "../composables/useContextMenu";

/** Mount into a detached div appended to the body (the menu panels
 *  teleport; assertions see them through document.querySelectorAll). */
/** Every app mounted here, unmounted in afterEach: a mounted app left
 *  alive outlives the file's happy-dom environment, and a timer-driven
 *  re-render after teardown (HkMenu's leave `linger` unmounting its panel)
 *  throws "document is not defined" from a component's unmount hook — an
 *  unhandled rejection that fails the whole run. */
const mountedApps: App[] = [];

function mountToDom(component: ReturnType<typeof defineComponent>): HTMLElement {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const app = createApp(component);
  app.mount(el);
  mountedApps.push(app);
  return el;
}

const popouts = () =>
  Array.from(document.querySelectorAll(".hk-select-popout")) as HTMLElement[];

const menuRows = () =>
  Array.from(document.querySelectorAll(".hk-menu-row")) as HTMLButtonElement[];

const headSlot = () => document.querySelector(".hk-menu-slot--head");
const footSlot = () => document.querySelector(".hk-menu-slot--foot");

/** The provider host, exposing the injected API to the test. */
function makeHost(): { Component: ReturnType<typeof defineComponent>; api: () => ContextMenuApi } {
  let held: ContextMenuApi | null = null;
  const Inner = defineComponent({
    name: "ContentInner",
    setup() {
      held = useContextMenu();
      return () => <button class="open-btn">open</button>;
    },
  });
  const Component = defineComponent({
    name: "ContentHost",
    setup() {
      return () => (
        <HkContextMenuProvider>
          <Inner />
        </HkContextMenuProvider>
      );
    },
  });
  return { Component, api: () => held! };
}

afterEach(() => {
  for (const app of mountedApps.splice(0)) app.unmount();
  document
    .querySelectorAll(
      ".hk-select-popout, .hk-select-sheet-panel, .hk-select-sheet-scrim, .open-btn",
    )
    .forEach((el) => el.remove());
  window.history.replaceState(null, "");
});

/** nextTick + a macrotask + nextTick — panels mount/unmount through
 *  transitions and history, so a single nextTick races them. */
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

describe("HkContextMenuProvider — custom content regions", () => {
  it("renders header and footer regions around the item rows", async () => {
    const { Component, api } = makeHost();
    mountToDom(Component);
    api().open({
      x: 100,
      y: 80,
      title: "Menu",
      items: [{ key: "copy", label: "Copy" }],
      header: () => (
        <HkTagDotRow
          tags={[{ key: "red", color: "#e5484d", label: "Red", active: true }]}
          label="tags"
          onToggle={() => {}}
        />
      ),
      footer: () => <div class="content-foot">F</div>,
      onSelect: () => {},
      onClose: () => {},
    });
    await settle();
    expect(popouts()).toHaveLength(1);

    // The header hosts the tag strip; the footer its own node.
    expect(headSlot()?.querySelector(".hk-tag-dot")).toBeTruthy();
    expect(footSlot()?.querySelector(".content-foot")).toBeTruthy();

    // Band order: header region → item rows → footer region.
    const level = document.querySelector(".hk-menu-level")!;
    const kinds = Array.from(level.children).map((el) =>
      el.classList.contains("hk-menu-slot") && el.classList.contains("hk-menu-slot--head")
        ? "head"
        : el.classList.contains("hk-menu-slot") && el.classList.contains("hk-menu-slot--foot")
          ? "foot"
          : "row",
    );
    expect(kinds).toEqual(["head", "row", "foot"]);
  });

  it("keeps the menu open across clicks inside the header region", async () => {
    const picked: string[] = [];
    const closed = vi.fn();
    const { Component, api } = makeHost();
    mountToDom(Component);
    api().open({
      x: 100,
      y: 80,
      title: "Menu",
      items: [{ key: "copy", label: "Copy" }],
      header: () => (
        <HkTagDotRow
          tags={[
            { key: "red", color: "#e5484d", label: "Red" },
            { key: "yellow", color: "#ffd400", label: "Yellow" },
          ]}
          label="tags"
          onToggle={() => {}}
        />
      ),
      onSelect: (key) => picked.push(key),
      onClose: closed,
    });
    await settle();
    const dot = document.querySelector(".hk-tag-dot") as HTMLButtonElement;
    dot.click();
    await settle();
    // An inside-region click toggles, it never dismisses…
    expect(popouts()).toHaveLength(1);
    expect(picked).toEqual([]);
    expect(closed).not.toHaveBeenCalled();
    // …and an item pick after it still resolves normally.
    menuRows()[0].click();
    await settle();
    expect(picked).toEqual(["copy"]);
    await until(() => popouts().length === 0);
  });

  it("keeps the header region live while the menu is open", async () => {
    const { Component, api } = makeHost();
    mountToDom(Component);
    const count = ref(0);
    api().open({
      x: 100,
      y: 80,
      items: [{ key: "copy", label: "Copy" }],
      header: () => <div class="content-hdr">n{count.value}</div>,
      onSelect: () => {},
      onClose: () => {},
    });
    await settle();
    expect(headSlot()?.textContent).toContain("n0");
    count.value = 3;
    await settle();
    expect(headSlot()?.textContent).toContain("n3");
  });

  it("renders no region wrappers when the request carries none", async () => {
    const { Component, api } = makeHost();
    mountToDom(Component);
    api().open({
      x: 100,
      y: 80,
      items: [{ key: "copy", label: "Copy" }],
      onSelect: () => {},
      onClose: () => {},
    });
    await settle();
    expect(popouts()).toHaveLength(1);
    expect(headSlot()).toBeNull();
    expect(footSlot()).toBeNull();
    expect(menuRows()).toHaveLength(1);
    api().close();
    await until(() => popouts().length === 0);
  });

  it("swaps the regions when a second open replaces the menu", async () => {
    const { Component, api } = makeHost();
    mountToDom(Component);
    api().open({
      x: 100,
      y: 80,
      items: [{ key: "a", label: "A" }],
      header: () => <div class="content-a">A</div>,
      onSelect: () => {},
      onClose: () => {},
    });
    await settle();
    expect(headSlot()?.querySelector(".content-a")).toBeTruthy();
    api().open({
      x: 120,
      y: 90,
      items: [{ key: "b", label: "B" }],
      header: () => <div class="content-b">B</div>,
      onSelect: () => {},
      onClose: () => {},
    });
    await settle();
    // The epoch remount drops the stale region and its rows wholesale.
    expect(headSlot()?.querySelector(".content-a")).toBeNull();
    expect(headSlot()?.querySelector(".content-b")).toBeTruthy();
    expect(menuRows().map((r) => r.textContent)).toEqual(["B"]);
    api().close();
    await until(() => popouts().length === 0);
  });

  /** Regression (2026-12 WoWSP report): HkMenu keeps the panel tree
   *  mounted through its leave window so the pop can fade out, and the
   *  provider used to drop the request at close — so every closing menu
   *  emptied BEFORE its leave. Rows, title and regions vanished at once
   *  and the content-sized popout (width: max-content) collapsed to its
   *  empty box mid-fade. The finished request stays rendered through the
   *  leave; only the LOGICAL request drops (a finished menu answers
   *  nothing), and HkMenu marks the leaving level inert. */
  it("keeps a closed menu's rows, regions and title mounted through its leave", async () => {
    const { Component, api } = makeHost();
    mountToDom(Component);
    api().open({
      x: 100,
      y: 80,
      title: "Menu",
      items: [
        { key: "lookup", label: "Look up" },
        { key: "copy", label: "Copy" },
      ],
      header: () => <div class="content-hdr">H</div>,
      footer: () => <div class="content-foot">F</div>,
      onSelect: () => {},
      onClose: () => {},
    });
    await settle();
    const popout = popouts()[0];
    const host = popout.parentElement!;
    const seat = { top: host.style.top, left: host.style.left, z: host.style.zIndex };
    const level = popout.querySelector(".hk-menu-level")!;
    expect(level.hasAttribute("inert")).toBe(false);

    api().close();
    // The close's own flush: the panel is mid-leave (it stays mounted
    // until the machine's deadline — a later macrotask).
    await nextTick();

    // Same panel at the same seat, still showing everything it showed…
    expect(popouts()[0]).toBe(popout);
    expect({ top: host.style.top, left: host.style.left, z: host.style.zIndex }).toEqual(seat);
    expect(popout.getAttribute("aria-label")).toBe("Menu");
    expect(menuRows().map((r) => r.textContent)).toEqual(["Look up", "Copy"]);
    expect(headSlot()?.textContent).toContain("H");
    expect(footSlot()?.textContent).toContain("F");
    // …and inert: the leaving level answers no input.
    expect(level.hasAttribute("inert")).toBe(true);

    // The leave ends: the tree is swept, the retained content with it.
    await until(() => popouts().length === 0);
    expect(menuRows()).toHaveLength(0);
    expect(headSlot()).toBeNull();
  });

  it("plays a selection's leave with the picked menu in place and inert", async () => {
    const picked: string[] = [];
    const { Component, api } = makeHost();
    mountToDom(Component);
    api().open({
      x: 100,
      y: 80,
      items: [{ key: "copy", label: "Copy" }],
      header: () => <div class="content-hdr">H</div>,
      onSelect: (key) => picked.push(key),
      onClose: () => {},
    });
    await settle();
    menuRows()[0].click();
    await nextTick(); // the selection's flush: mid-leave
    expect(picked).toEqual(["copy"]);
    // The picked row and its region stay mounted for the leave…
    expect(popouts()).toHaveLength(1);
    expect(menuRows().map((r) => r.textContent)).toEqual(["Copy"]);
    expect(headSlot()?.querySelector(".content-hdr")).toBeTruthy();
    // …but the finished menu is INERT twice over: the leaving level is
    // marked `inert` (a real user click never reaches the row), and the
    // LOGICAL request is gone — an event dispatched straight at the node
    // selects nothing either.
    expect(popouts()[0].querySelector(".hk-menu-level")!.hasAttribute("inert")).toBe(true);
    menuRows()[0].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(picked).toEqual(["copy"]);
    await until(() => popouts().length === 0);
  });

  /** The close hook runs on an ALREADY-CLOSED provider: an onClose that
   *  hands the menu on (opens the next request synchronously) must not
   *  have that new request wiped by the close finishing after it — the
   *  handed-on menu renders AND answers. (Nulling the request after the
   *  hook left it open but unresponsive.) */
  it("hands the menu on when onClose opens the next one synchronously", async () => {
    const picked: string[] = [];
    const { Component, api } = makeHost();
    mountToDom(Component);
    api().open({
      x: 100,
      y: 80,
      items: [{ key: "copy", label: "Copy" }],
      onClose: () =>
        api().open({
          x: 120,
          y: 90,
          items: [{ key: "lookup", label: "Look up" }],
          onSelect: (key) => picked.push(key),
        }),
    });
    await settle();
    expect(menuRows().map((r) => r.textContent)).toEqual(["Copy"]);

    api().close();
    await settle();
    // ONE menu — the handed-on one — with its own rows, and it answers.
    expect(popouts()).toHaveLength(1);
    expect(menuRows().map((r) => r.textContent)).toEqual(["Look up"]);
    menuRows()[0].click();
    await settle();
    expect(picked).toEqual(["lookup"]);
    await until(() => popouts().length === 0);
  });
});
