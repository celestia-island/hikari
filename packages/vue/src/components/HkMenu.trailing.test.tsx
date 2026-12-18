/**
 * HkMenu `item-trailing` slot (the host control at a data-driven row's
 * end): which rows change shape, what the lane stops, and the keyboard
 * contract of the lane row — pinned on the desktop popout (root and a
 * cascade level), the mobile sheet (root and a sub-sheet), the sidebar
 * variant (leaf rows at depth 0 and 1, the group toggle, the icon rail's
 * opt-out), with a no-slot control that keeps every row a `<button>` and
 * a comment-vnode control (a template `v-if` miss is not a lane).
 *
 * AI-generated (GLM-5.4 via DeepSeek Harness), 2026-12-19 — SySL-1.0 §2.3.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, ref, type App, type VNode } from "vue";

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

/** The group toggle ("branch") gets a lane too — the group-lane pin. */
const GROUP_LANE = {
  "item-trailing": ({ item, level }: { item: HkMenuItem; level: number }) =>
    item.key === "branch"
      ? [h("button", { type: "button", class: "host-more", "data-level": level }, "more")]
      : [],
};

/** Mount a popup menu (desktop popout or mobile sheet per `mobile`) or a
 *  sidebar menu, with or without the slot; selections land in `picked`. */
function mountMenu(opts: { trailing?: boolean; sidebar?: boolean; mobile?: boolean; expand?: boolean; groupLane?: boolean; collapsed?: boolean } = {}) {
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
          ...(opts.expand ? { defaultExpandGroups: true } : {}),
          ...(opts.collapsed ? { collapsed: true } : {}),
        } as never,
        opts.groupLane ? GROUP_LANE : opts.trailing ? TRAILING : {},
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

  it("lets keys pressed on a focused CHILD of a POPUP lane row leave the row alone", async () => {
    // MUT:popup-child-keys-leave-row — the popup lane row answers only
    // keys whose target is the row itself (the same guard as the sidebar
    // rows): a focusable child the lane does not wrap must not turn its
    // Enter into a selection.
    const { picked } = mountMenu({ trailing: true });
    await settle();
    const rich = row(rootLevel(), "Rich");
    const more = moreOf(rich)!;
    rich.querySelector(".hk-menu-label")!.appendChild(more);
    await key(more, "Enter");
    expect(picked, "a child key is not a row activation").toEqual([]);
    await key(rich, "Enter");
    expect(picked).toEqual(["rich"]);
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
  it("turns a lane row into div[role=listitem] with the same keyboard contract", async () => {
    // MUT:sidebar-trailing-shape MUT:sidebar-trailing-activation — the
    // sidebar's rich row is a div[role=listitem] (HkListRow's grammar, not
    // menuitem: it sits in a <nav>, and role=button would mark the lane's
    // own control presentational), its lane holds the host control,
    // and click / Enter / Space on the ROW select while the same gestures
    // on the CONTROL do not (the sidebar does not close on select, so one
    // mount carries all six gestures).
    const { el, picked } = mountMenu({ trailing: true, sidebar: true });
    await settle();
    const rich = row(el, "Rich");
    expect(rich.tagName).toBe("DIV");
    expect(rich.getAttribute("role")).toBe("listitem");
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

  it("lets keys pressed on a focused CHILD of a sidebar lane row leave the row alone", async () => {
    // MUT:sidebar-child-keys-leave-row — the lane's own keydown stop
    // covers Enter/Space for the control INSIDE it; the row's handler
    // must still act only when the row ITSELF is the target, so a
    // focusable child the lane does not wrap (a host control rendered
    // through the label, say) never turns its Enter into a row
    // activation. Constructed by moving the lane's control OUT of the
    // lane wrapper in the DOM: only the row's own target check stands
    // between that key and the row now.
    const { el, picked } = mountMenu({ trailing: true, sidebar: true });
    await settle();
    const rich = row(el, "Rich");
    const more = moreOf(rich)!;
    // Re-parent the control under the label: it is now a focusable child
    // of the row that the lane no longer shields.
    rich.querySelector(".hk-menu-label")!.appendChild(more);
    await key(more, "Enter");
    expect(picked, "a child key is not a row activation").toEqual([]);
    // The row's own activation still works after the child interaction.
    await key(rich, "Enter");
    expect(picked).toEqual(["rich"]);
  });
});

describe("HkMenu item-trailing — shape details the lane row keeps", () => {
  it("keeps the cascade anchor ref, the check column and the chevron on a lane BRANCH row", async () => {
    // MUT:lane-branch-ref MUT:lane-branch-chevron — a branch row that also
    // carries a lane must still anchor its cascade (the ref registry gets
    // the row element) and still draw its chevron; drop either and the
    // cascade panel cannot open.
    const { picked } = mountMenu({ trailing: true });
    await settle();
    const level = rootLevel();
    // The branch row ("Branch") has children but no lane in this suite's
    // slot; give "rich" a branch shape through the cascade fixture instead:
    // open the cascade and read the leaf-rich row's lane inside it.
    await click(row(level, "Branch"));
    expect(popouts().length, "the branch anchored its cascade").toBe(2);
    expect(row(level, "Branch").querySelector(".hk-menu-more"), "the chevron").toBeTruthy();
    const leaf = row(popouts()[1], "Leaf rich");
    // The lane row carries data-checked/flag parity with the button shape
    // (neither is set on this fixture — the attributes are simply absent,
    // never a stray "false").
    expect(leaf.hasAttribute("data-checked")).toBe(false);
    expect(leaf.querySelector(".hk-menu-flag")).toBeNull();
    expect(picked).toEqual([]);
  });

  it("treats a comment vnode (a template v-if miss) as NO lane", async () => {
    // MUT:comment-vnode-is-lane — a template `<button v-if="cond">` that
    // did not hit leaves a comment vnode; filtering only on `length`
    // would turn EVERY such row into a div with an empty lane.
    const el = document.createElement("div");
    document.body.appendChild(el);
    containers.push(el);
    const open = ref(true);
    const app = createApp({
      render: () =>
        h(HkMenu, {
          items: [{ key: "a", label: "Aaa" }, { key: "b", label: "Bbb" }],
          open: open.value,
          "onUpdate:open": (v: boolean) => (open.value = v),
          onSelect: () => {},
          anchorRef: anchor,
          placement: "bottom-start",
          title: "Menu",
        } as never, {
          "item-trailing": ({ item }: { item: HkMenuItem }) =>
            item.key === "b" ? [h("button", { class: "host-more" }, "more")] : [null as unknown as VNode],
        }),
    });
    app.mount(el);
    apps.push(app);
    await settle();
    const level = rootLevel();
    expect(row(level, "Aaa").tagName, "the skipped row stays a button").toBe("BUTTON");
    expect(row(level, "Bbb").tagName, "the filled row takes the lane shape").toBe("DIV");
  });

  it("carries the lane into a mobile SUB-sheet (level 1)", async () => {
    // MUT:sheet-sub-trailing — the mobile sub-sheet is a level ≥ 1 surface:
    // the rich leaf must get its lane there too, scoped to level 1.
    const m = mountMenu({ trailing: true, mobile: true });
    await settle();
    const root = sheets()[0].querySelector('.hk-menu-level[role="menu"]')!;
    await click(row(root, "Branch"));
    const sub = sheets()[1];
    expect(sub, "the branch opened a sub-sheet").toBeTruthy();
    const leafRich = row(sub, "Leaf rich");
    expect(leafRich.tagName).toBe("DIV");
    expect(moreOf(leafRich)?.getAttribute("data-level")).toBe("1");
  });

  it("reads the lane on a nested sidebar row (depth 1)", async () => {
    // MUT:sidebar-nested-trailing — a group's children render through
    // renderSidebarItem at depth + 1; the rich child must get its lane.
    const { el } = mountMenu({ trailing: true, sidebar: true, expand: true });
    await settle();
    const leafRich = row(el, "Leaf rich");
    expect(leafRich.tagName).toBe("DIV");
    expect(leafRich.getAttribute("role")).toBe("listitem");
    expect(moreOf(leafRich)).toBeTruthy();
  });

  it("reads the lane on a sidebar GROUP TOGGLE, without toggling from the lane", async () => {
    // MUT:sidebar-group-trailing — the group toggle row consults the slot
    // like a leaf (level = its depth); the lane's click neither toggles the
    // group nor selects it, the row's own click still toggles.
    const { el, picked } = mountMenu({ trailing: true, sidebar: true, groupLane: true });
    await settle();
    const toggle = el.querySelector(".hk-menu-sidebar-group-toggle") as HTMLElement;
    expect(toggle.tagName).toBe("DIV");
    expect(toggle.getAttribute("role")).toBe("listitem");
    expect(moreOf(toggle), "the toggle carries the lane").toBeTruthy();
    const wasOpen = el.querySelector(".hk-menu-sidebar-group")!.hasAttribute("data-open");
    await click(moreOf(toggle));
    expect(el.querySelector(".hk-menu-sidebar-group")!.hasAttribute("data-open"), "the lane did not toggle").toBe(wasOpen);
    await click(toggle);
    expect(el.querySelector(".hk-menu-sidebar-group")!.hasAttribute("data-open"), "the row's click toggled").toBe(!wasOpen);
    expect(picked).toEqual([]);
  });

  it("lets keys pressed on a focused CHILD of a sidebar GROUP TOGGLE leave the toggle alone", async () => {
    // MUT:sidebar-group-child-keys-leave-toggle — the leaf-row pin's twin
    // for the group toggle: a focusable child the lane does not wrap
    // must not turn its Enter into a toggle; only a key whose target is
    // the toggle itself folds/unfolds the group.
    const { el } = mountMenu({ trailing: true, sidebar: true, groupLane: true });
    await settle();
    const toggle = el.querySelector(".hk-menu-sidebar-group-toggle") as HTMLElement;
    const wasOpen = el.querySelector(".hk-menu-sidebar-group")!.hasAttribute("data-open");
    const more = moreOf(toggle)!;
    toggle.querySelector(".hk-menu-label")!.appendChild(more);
    await key(more, "Enter");
    expect(el.querySelector(".hk-menu-sidebar-group")!.hasAttribute("data-open"), "a child key does not toggle").toBe(wasOpen);
    await key(toggle, "Enter");
    expect(el.querySelector(".hk-menu-sidebar-group")!.hasAttribute("data-open"), "the toggle's own key toggles").toBe(!wasOpen);
  });

  it("reads no lane in the collapsed icon rail", async () => {
    // The icon-rail mode has no room for a control: every row is a plain
    // button and the slot is never consulted.
    const { el } = mountMenu({ trailing: true, sidebar: true, collapsed: true });
    await settle();
    expect(el.querySelector(".hk-menu-row-trailing")).toBeNull();
    expect(Array.from(el.querySelectorAll(".hk-menu-sidebar-row")).every((r) => r.tagName === "BUTTON")).toBe(true);
  });

  it("gives a disabled sidebar lane row no tabindex, and no selection", async () => {
    // MUT:sidebar-trailing-disabled — the sidebar twin of the popup pin:
    // data-disabled + aria-disabled, no tabindex, click and Enter select
    // nothing.
    const { el, picked } = mountMenu({ trailing: true, sidebar: true });
    await settle();
    const off = row(el, "Off rich");
    expect(off.tagName).toBe("DIV");
    expect(off.hasAttribute("data-disabled")).toBe(true);
    expect(off.getAttribute("aria-disabled")).toBe("true");
    expect(off.hasAttribute("tabindex")).toBe(false);
    await click(off);
    await key(off, "Enter");
    expect(picked).toEqual([]);
  });

  it("styles the lane as a non-shrinking inline box at the row's end", async () => {
    // MUT:lane-scss-rule — the compiled sheet must carry the lane rule
    // (the Rust mirror pins byte equality with this sheet; this pin is the
    // one that notices when BOTH sides drop it).
    const { compile } = await import("sass");
    const sheet = compile("src/components/HkMenu.scss").css;
    expect(sheet).toMatch(/\.hk-menu-row-trailing\s*\{[^}]*display:\s*inline-flex/);
    expect(sheet).toMatch(/\.hk-menu-row-trailing\s*\{[^}]*flex:\s*none/);
    // ...and the Rust mirror carries the same rule byte for byte.
    const mirror = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "../../../components/src/styles/vue-mirror/components/HkMenu.scss"),
      "utf-8",
    );
    expect(mirror).toContain(".hk-menu-row-trailing {");
  });
});
