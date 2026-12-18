/**
 * HkMenu `item-trailing` slot (the host control at a data-driven row's
 * end): which rows change shape, what the lane stops, and the keyboard
 * contract of the lane row — pinned on the desktop popout (root and a
 * cascade level), the mobile sheet and the sidebar variant, with a
 * no-slot control that keeps every row a `<button>`.
 *
 * AI-generated (GLM-5.4 via DeepSeek Harness), 2026-12-19 — SySL-1.0 §2.3.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, ref, type App } from "vue";

import HkMenu, { type HkMenuItem } from "./HkMenu";

const anchor = {
  getBoundingClientRect: () => new DOMRect(100, 80, 0, 0),
  contains: () => false,
};

const apps: App[] = [];
const containers: HTMLElement[] = [];

const popouts = () => Array.from(document.querySelectorAll(".hk-select-popout")) as HTMLElement[];
const sheets = () => Array.from(document.querySelectorAll(".hk-select-sheet-panel")) as HTMLElement[];

const ITEMS: HkMenuItem[] = [
  { key: "plain", label: "Plain" },
  { key: "rich", label: "Rich" },
  { key: "off-rich", label: "Off rich", disabled: true },
  {
    key: "branch",
    label: "Branch",
    children: [
      { key: "leaf", label: "Leaf" },
      { key: "leaf-rich", label: "Leaf rich" },
    ],
  },
];

/** The slot the way a host writes it: a lane ONLY for rows whose key ends
 *  in `rich` (the account rows), nothing for any other row. */
const TRAILING = {
  "item-trailing": ({ item, level }: { item: HkMenuItem; level: number }) =>
    item.key.endsWith("rich")
      ? [h("button", { type: "button", class: "host-more", "data-level": level }, "more")]
      : [],
};

/** Mount a popup menu (desktop popout or mobile sheet per `mobile`) or a
 *  sidebar menu, with or without the slot; selections land in `picked`. */
function mountMenu(opts: { trailing?: boolean; sidebar?: boolean; mobile?: boolean } = {}) {
  if (opts.mobile) window.innerWidth = 390;
  const picked: string[] = [];
  const el = document.createElement("div");
  document.body.appendChild(el);
  containers.push(el);
  const open = ref(true);
  const app = createApp({
    render: () =>
      h(
        HkMenu,
        {
          variant: opts.sidebar ? "sidebar" : "popup",
          items: ITEMS,
          open: opts.sidebar ? false : open.value,
          "onUpdate:open": (v: boolean) => (open.value = v),
          onSelect: (key: string) => picked.push(key),
          anchorRef: anchor,
          placement: "bottom-start",
          title: "Menu",
        } as never,
        opts.trailing ? TRAILING : {},
      ),
  });
  app.mount(el);
  apps.push(app);
  return { el, picked, open };
}

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

async function click(target: Element | null) {
  target?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await settle();
}

async function key(target: Element | null, key: string) {
  target?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  await settle();
}

/** The ROOT level surface: the first popout or the first sheet. */
function rootSurface(): HTMLElement {
  const surface = popouts()[0] ?? sheets()[0];
  if (!surface) throw new Error("the menu must be mounted");
  return surface;
}

const rootLevel = () => rootSurface().querySelector('.hk-menu-level[role="menu"]')!;

const row = (root: ParentNode, label: string) =>
  Array.from(root.querySelectorAll(".hk-menu-row, .hk-menu-sidebar-row")).find((r) =>
    r.textContent?.startsWith(label),
  ) as HTMLElement;

const laneOf = (row: HTMLElement) => row.querySelector(":scope > .hk-menu-row-trailing") as HTMLElement | null;
const moreOf = (row: HTMLElement) => laneOf(row)?.querySelector("button.host-more") ?? null;

afterEach(async () => {
  for (const app of apps.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  document
    .querySelectorAll(".hk-select-popout, .hk-select-sheet-panel, .hk-select-sheet-scrim")
    .forEach((n) => n.remove());
  window.history.replaceState(null, "");
  window.innerWidth = 1024;
  await new Promise((resolve) => setTimeout(resolve, 0));
});

/** One fresh mount per gesture: a selection closes the popup, so the
 *  activation pins cannot share a mount. Returns what the gesture picked. */
async function pickedBy(gesture: "click" | "Enter" | " ") {
  const m = mountMenu({ trailing: true });
  await settle();
  const target = row(rootLevel(), "Rich");
  if (gesture === "click") await click(target);
  else await key(target, gesture);
  return m.picked;
}

describe("HkMenu item-trailing — desktop popout", () => {
  it("changes only the rows the slot fills into div[role=menuitem]; the rest stay <button>", async () => {
    // MUT:trailing-div-shape MUT:trailing-sibling-button — a row the slot
    // fills becomes a div[role=menuitem] with tabindex 0 and carries the
    // host node in its lane; every other row of the same level stays a
    // native button with no lane.
    const { el } = mountMenu({ trailing: true });
    await settle();
    const level = rootLevel();
    const rich = row(level, "Rich");
    expect(rich.tagName).toBe("DIV");
    expect(rich.getAttribute("role")).toBe("menuitem");
    expect(rich.getAttribute("tabindex")).toBe("0");
    expect(rich.classList.contains("hk-menu-row")).toBe(true);
    const lane = laneOf(rich);
    expect(lane, "the lane wrapper").not.toBeNull();
    expect(lane!.querySelector("button.host-more")?.getAttribute("data-level"), "scoped level").toBe("0");
    for (const label of ["Plain", "Branch"]) {
      const r = row(level, label);
      expect(r.tagName, label).toBe("BUTTON");
      expect(r.getAttribute("type"), label).toBe("button");
      expect(laneOf(r), label).toBeNull();
    }
    // The level's DOM order is the item order, lane or not; the lane is
    // the row's LAST child (after the label), so it sits at the row's end.
    expect(Array.from(level.querySelectorAll(":scope > .hk-menu-row")).map((r) => r.querySelector(".hk-menu-label")?.textContent)).toEqual(
      ["Plain", "Rich", "Off rich", "Branch"],
    );
    expect(rich.lastElementChild).toBe(lane);
    expect(el.querySelector(".hk-menu-row-trailing"), "the lane lives in the teleported panel, not the host tree").toBeNull();
  });

  it("selects the lane row on click, Enter and Space like a button row", async () => {
    // MUT:trailing-row-activation MUT:trailing-keydown-enter MUT:trailing-keydown-space
    // — the div row keeps the button row's contract: each of the three
    // gestures selects the row exactly once (a fresh mount per gesture —
    // a selection closes the popup).
    expect(await pickedBy("click")).toEqual(["rich"]);
    expect(await pickedBy("Enter")).toEqual(["rich"]);
    expect(await pickedBy(" ")).toEqual(["rich"]);
  });

  it("stops the lane's click and activation keys so the control never fires the row", async () => {
    // MUT:lane-stops-click MUT:lane-stops-enter MUT:lane-stops-space — the
    // host control inside the lane is clicked / Enter'd / Space'd and the
    // row's own select is never emitted for any of them.
    const { picked, open } = mountMenu({ trailing: true });
    await settle();
    const more = moreOf(row(rootLevel(), "Rich"))!;
    await click(more);
    await key(more, "Enter");
    await key(more, " ");
    expect(picked).toEqual([]);
    // …and the menu is still open: nothing was selected, nothing closed it.
    expect(open.value).toBe(true);
    expect(popouts()).toHaveLength(1);
  });

  it("lets other keys bubble out of the lane (the panel keeps its Escape)", async () => {
    // MUT:lane-stops-all-keys — stopping every key at the lane would
    // swallow these before the level sees them.
    mountMenu({ trailing: true });
    await settle();
    const seen: string[] = [];
    const level = rootLevel();
    level.addEventListener("keydown", (e) => seen.push((e as KeyboardEvent).key));
    const more = moreOf(row(level, "Rich"))!;
    await key(more, "Escape");
    await key(more, "Tab");
    expect(seen).toEqual(["Escape", "Tab"]);
  });

  it("gives a disabled lane row no tabindex and no selection", async () => {
    // MUT:trailing-disabled — the disabled lane row keeps data-disabled and
    // aria-disabled, drops tabindex, and answers neither click nor Enter.
    const { picked } = mountMenu({ trailing: true });
    await settle();
    const off = row(rootLevel(), "Off rich");
    expect(off.tagName).toBe("DIV");
    expect(off.hasAttribute("data-disabled")).toBe(true);
    expect(off.getAttribute("aria-disabled")).toBe("true");
    expect(off.hasAttribute("tabindex")).toBe(false);
    expect(moreOf(off), "the lane still renders for a disabled row").toBeTruthy();
    await click(off);
    await key(off, "Enter");
    expect(picked).toEqual([]);
  });

  it("carries the lane into a cascade level, scoped to that level", async () => {
    // MUT:cascade-trailing — the branch's rich child renders as a lane row
    // in the cascade panel with level 1 handed to the slot, and its plain
    // sibling stays a button.
    const { picked, open } = mountMenu({ trailing: true });
    await settle();
    await click(row(rootLevel(), "Branch"));
    expect(popouts().length, "root + cascade").toBe(2);
    const cascade = popouts()[1];
    const leafRich = row(cascade, "Leaf rich");
    expect(leafRich.tagName).toBe("DIV");
    expect(leafRich.getAttribute("role")).toBe("menuitem");
    expect(leafRich.querySelector(".host-more")?.getAttribute("data-level")).toBe("1");
    expect(row(cascade, "Leaf").tagName).toBe("BUTTON");
    // The lane stops inside the cascade too: the control's click neither
    // selects the leaf nor closes the cascade.
    await click(moreOf(leafRich));
    expect(picked).toEqual([]);
    expect(open.value).toBe(true);
    expect(popouts().length).toBe(2);
  });

  it("keeps every row a <button> when no slot is supplied", async () => {
    // NEGATIVE CONTROL MUT:no-slot-byte-shape — without the slot the root
    // level holds only native button rows and no lane anywhere.
    mountMenu();
    await settle();
    const level = rootLevel();
    expect(Array.from(level.querySelectorAll(":scope > .hk-menu-row")).map((r) => r.tagName)).toEqual([
      "BUTTON",
      "BUTTON",
      "BUTTON",
      "BUTTON",
    ]);
    expect(level.querySelector(".hk-menu-row-trailing, [role=menuitem]")).toBeNull();
  });
});

describe("HkMenu item-trailing — mobile sheet", () => {
  it("renders the lane row in the root sheet level", async () => {
    // MUT:sheet-trailing — the sheet draws the same level through the
    // same row renderer: the rich row is a lane div, its siblings buttons.
    mountMenu({ trailing: true, mobile: true });
    await settle();
    expect(popouts()).toHaveLength(0);
    const level = sheets()[0].querySelector('.hk-menu-level[role="menu"]')!;
    const rich = row(level, "Rich");
    expect(rich.tagName).toBe("DIV");
    expect(moreOf(rich)).toBeTruthy();
    expect(row(level, "Plain").tagName).toBe("BUTTON");
  });
});

describe("HkMenu item-trailing — sidebar variant", () => {
  it("turns a lane row into div[role=button] with the same keyboard contract", async () => {
    // MUT:sidebar-trailing-shape MUT:sidebar-trailing-activation — the
    // sidebar's rich row is a div[role=button] (not a menuitem: it sits
    // in a <nav>, not a role=menu level), its lane holds the host control,
    // and click / Enter / Space on the ROW select while the same gestures
    // on the CONTROL do not (the sidebar does not close on select, so one
    // mount carries all six gestures).
    const { el, picked } = mountMenu({ trailing: true, sidebar: true });
    await settle();
    const rich = row(el, "Rich");
    expect(rich.tagName).toBe("DIV");
    expect(rich.getAttribute("role")).toBe("button");
    expect(rich.getAttribute("tabindex")).toBe("0");
    expect(rich.classList.contains("hk-menu-sidebar-row")).toBe(true);
    expect(row(el, "Plain").tagName).toBe("BUTTON");
    await click(rich);
    await key(rich, "Enter");
    await key(rich, " ");
    expect(picked).toEqual(["rich", "rich", "rich"]);
    const more = moreOf(rich)!;
    await click(more);
    await key(more, "Enter");
    await key(more, " ");
    expect(picked, "the control never selects the row").toEqual(["rich", "rich", "rich"]);
  });
});
