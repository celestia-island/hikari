import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref, type ComponentPublicInstance } from "vue";

import { configurePopupInsets } from "../runtime/popupBounds";
import HkMenu, { type HkMenuItem } from "./HkMenu";

/** Regional-indicator flag pair for an ISO 3166-1 alpha-2 code, built
 * from code points (same derivation as data/dialCodes flagEmoji) so the
 * fixture source itself carries no literal emoji. */
const flagOf = (iso: string): string =>
  String.fromCodePoint(
    ...Array.from(iso.toUpperCase(), (c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  );

const mounts: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

const items: HkMenuItem[] = [
  {
    key: "lang",
    label: "Language",
    children: [
      { key: "en", label: "English", flag: flagOf("gb") },
      { key: "zh", label: "中文", flag: flagOf("cn"), checked: true },
    ],
  },
  { key: "logout", label: "Log out", danger: true },
];

const siblingItems: HkMenuItem[] = [
  {
    key: "one",
    label: "Branch One",
    children: [
      { key: "one-a", label: "One A" },
      { key: "one-b", label: "One B" },
    ],
  },
  {
    key: "two",
    label: "Branch Two",
    children: [
      { key: "two-a", label: "Two A" },
      { key: "two-b", label: "Two B" },
    ],
  },
];

interface MountedMenu {
  container: HTMLElement;
  anchor: HTMLButtonElement;
  unmount: () => void;
}

interface MountOptions {
  props?: Record<string, unknown>;
  /** Slots beyond the default HkMenu props — header/footer/default and
   *  the scoped ones (`before-item` takes the row key). */
  slots?: Record<string, (...args: never[]) => unknown>;
}

/**
 * Menus render through HkSelectPanel's own Teleports to body, so queries
 * go to the document. Keep at most one OPEN menu mounted at a time
 * (unmount via the returned handle) — body queries cannot tell instances
 * apart.
 */
function mountMenu(
  openRef = ref(true),
  menuItems: HkMenuItem[] = items,
  handlers: {
    onSelect?: (key: string) => void;
    onUpdateOpen?: (v: boolean) => void;
  } = {},
  options: MountOptions = {},
): MountedMenu {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  const anchorEl = ref<HTMLElement | null>(null);
  const Wrapper = defineComponent({
    setup() {
      return () =>
        h("div", [
          h(
            "button",
            {
              ref: (el: Element | ComponentPublicInstance | null) => {
                anchorEl.value = el as HTMLElement | null;
              },
              type: "button",
            },
            "trigger",
          ),
          h(
            HkMenu,
            {
              open: openRef.value,
              title: "Menu",
              items: menuItems,
              anchorRef: anchorEl.value,
              onSelect: handlers.onSelect,
              "onUpdate:open": (v: boolean) => {
                handlers.onUpdateOpen?.(v);
                openRef.value = v;
              },
              ...options.props,
            },
            options.slots as MountOptions["slots"],
          ),
        ]);
    },
  });
  const app = createApp(Wrapper);
  mounts.push(app);
  app.mount(container);
  return {
    container,
    anchor: container.querySelector("button")!,
    unmount: () => {
      const i = mounts.indexOf(app);
      if (i >= 0) mounts.splice(i, 1);
      app.unmount();
    },
  };
}

function popouts(): HTMLElement[] {
  return Array.from(document.querySelectorAll(".hk-select-popout")) as HTMLElement[];
}

/** Fixed positioning wrappers around the popouts — the element that
 *  carries the inline coords + z-index (and hosts the overlay scrollbar
 *  tracks) since the popout teleports to body. */
function popoutHosts(): HTMLElement[] {
  return Array.from(document.querySelectorAll(".hk-select-popout-host")) as HTMLElement[];
}

function sheets(): HTMLElement[] {
  return Array.from(document.querySelectorAll(".hk-select-sheet-panel")) as HTMLElement[];
}

function scrims(): HTMLElement[] {
  return Array.from(document.querySelectorAll(".hk-select-sheet-scrim")) as HTMLElement[];
}

function rows(): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll(".hk-menu-row")) as HTMLButtonElement[];
}

function rowByLabel(label: string): HTMLButtonElement | undefined {
  return rows().find((r) => r.textContent?.includes(label));
}

function checkCells(): Element[] {
  return Array.from(document.querySelectorAll(".hk-menu-check"));
}

/** Every child NODE of a level, comment anchors included, as `TAG.class` —
 *  the shape a bare splice must leave untouched (a stray wrapper or a
 *  fragment anchor shows up here even when no element gained a class). */
function levelShape(level: Element): string[] {
  return Array.from(level.childNodes).map((node) =>
    node.nodeType === Node.ELEMENT_NODE
      ? `${node.nodeName}.${(node as Element).getAttribute("class")}`
      : node.nodeName,
  );
}

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

/** Wait until pred() holds (history navigation settles asynchronously). */
async function until(pred: () => boolean, ms = 500): Promise<void> {
  const deadline = Date.now() + ms;
  while (!pred() && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 10));
    await nextTick();
  }
}

afterEach(async () => {
  while (mounts.length) mounts.pop()?.unmount();
  // Unmounting restores history asynchronously; wait for it to land so a
  // pending traversal cannot pop the NEXT test's freshly pushed entries.
  // Leaf-select tests ABANDON their rewind on purpose, so the marker
  // entry stays current as an inert dead marker — de-mark it in place
  // (the same way a landing popstate would) or the until() below would
  // spin to its timeout on an intentionally kept marker.
  window.history.replaceState(null, "");
  await until(() => window.history.state?.__hkBack === undefined);
  // happy-dom never fires transitionend, so leave transitions never
  // finish and teleported panels linger on <body> — strip them or the
  // next test's querySelector sees this test's panels.
  document.body
    .querySelectorAll(".hk-select-popout, .hk-select-sheet-panel, .hk-select-sheet-scrim")
    .forEach((el) => el.remove());
  while (containers.length) containers.pop()?.remove();
  configurePopupInsets(null);
  window.innerWidth = 1024;
});

describe("HkMenu on the HkSelectPanel surface", () => {
  it("renders root rows in an anchored popout when open and nothing when closed", () => {
    mountMenu(ref(false));
    expect(popouts()).toHaveLength(0);
    expect(sheets()).toHaveLength(0);
    mountMenu(ref(true));
    expect(popouts()).toHaveLength(1);
    expect(document.body.textContent ?? "").toContain("Language");
    expect(document.body.textContent ?? "").toContain("Log out");
  });

  it("cascades into a nested popout on the desktop path and emits select on leaves", async () => {
    const selected: string[] = [];
    const closes: boolean[] = [];
    const openRef = ref(true);
    mountMenu(openRef, items, {
      onSelect: (key) => selected.push(key),
      onUpdateOpen: (v) => closes.push(v),
    });
    await settle();

    rowByLabel("Language")!.click();
    await settle();
    expect(popouts().length).toBe(2);
    expect(popouts()[1].textContent).toContain("中文");

    const leaf = Array.from(popouts()[1].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("中文"),
    ) as HTMLButtonElement;
    leaf.click();
    await settle();
    expect(selected).toEqual(["zh"]);
    expect(closes.at(-1)).toBe(false);
    await until(() => popouts().length === 0);
  });

  it("switches the cascade when a sibling branch is clicked", async () => {
    mountMenu(ref(true), siblingItems);
    await settle();

    rowByLabel("Branch One")!.click();
    await settle();
    expect(popouts().length).toBe(2);
    expect(popouts()[1].textContent).toContain("One A");

    // Clicking the sibling in the ROOT panel must replace the open submenu,
    // not nest under it.
    rowByLabel("Branch Two")!.click();
    await settle();
    expect(popouts().length).toBe(2);
    expect(popouts()[1].textContent).toContain("Two A");
    expect(popouts()[1].textContent).not.toContain("One A");
    const active = Array.from(document.querySelectorAll(".hk-menu-row[data-active]"));
    expect(active.length).toBe(1);
    expect(active[0].textContent).toContain("Branch Two");
  });

  it("switches submenu on sibling hover and collapses on leaf hover", async () => {
    const first = mountMenu(ref(true), siblingItems);
    await settle();

    rowByLabel("Branch One")!.click();
    await settle();
    expect(popouts().length).toBe(2);

    rowByLabel("Branch Two")!.dispatchEvent(new MouseEvent("mouseenter", { bubbles: false }));
    await settle();
    expect(popouts().length).toBe(2);
    expect(popouts()[1].textContent).toContain("Two A");

    // Hovering a plain leaf row in the root panel collapses deeper levels.
    first.unmount();
    await settle();
    mountMenu(ref(true), [...siblingItems, { key: "plain", label: "Plain Leaf" }]);
    await settle();
    rowByLabel("Branch One")!.click();
    await settle();
    expect(popouts().length).toBe(2);
    rowByLabel("Plain Leaf")!.dispatchEvent(new MouseEvent("mouseenter", { bubbles: false }));
    await settle();
    expect(popouts().length).toBe(1);
  });

  it("clicks inside a submenu popout do not tear down the shallower panels", async () => {
    const openRef = ref(true);
    mountMenu(openRef, siblingItems);
    await settle();
    rowByLabel("Branch One")!.click();
    await settle();
    expect(popouts().length).toBe(2);

    // Click a non-interactive spot of the submenu popout (its padding) —
    // the root panel's outside-click must not fire.
    popouts()[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await settle();
    expect(openRef.value).toBe(true);
    expect(popouts().length).toBe(2);

    // A click genuinely outside every surface closes the menu.
    const outside = document.createElement("div");
    document.body.appendChild(outside);
    outside.click();
    await settle();
    expect(openRef.value).toBe(false);
    outside.remove();
  });

  it("names the desktop popout with the title prop (a11y label)", () => {
    mountMenu(ref(true));
    expect(popouts()[0].getAttribute("aria-label")).toBe("Menu");
  });

  it("cascades through the synthetic anchor for right-start/left-start placements", async () => {
    // right-start/left-start have no native HkSelectPanel placement —
    // they route through the synthetic root cascade anchor (the shape
    // HkLocalePickerPopup uses).
    mountMenu(ref(true), siblingItems, {}, { props: { placement: "right-start" } });
    await settle();
    expect(popouts().length).toBe(1);

    rowByLabel("Branch One")!.click();
    await settle();
    expect(popouts().length).toBe(2);
    expect(popouts()[1].textContent).toContain("One A");

    const outside = document.createElement("div");
    document.body.appendChild(outside);
    outside.click();
    await settle();
    expect(popouts().length).toBe(0);
    outside.remove();

    mountMenu(ref(true), siblingItems, {}, { props: { placement: "left-start" } });
    await settle();
    expect(popouts().length).toBe(1);
    expect(document.body.textContent ?? "").toContain("Branch One");
  });

  it("matches the anchor width only when matchAnchorWidth is set", async () => {
    const first = mountMenu(ref(true), items, {}, { props: { matchAnchorWidth: true } });
    await settle();
    first.anchor.getBoundingClientRect = () =>
      ({ top: 10, bottom: 30, left: 40, right: 140, width: 100, height: 20 }) as DOMRect;
    window.dispatchEvent(new Event("resize"));
    await settle();
    expect(popoutHosts()[0].style.minWidth).toBe("100px");
    first.unmount();
    await settle();

    // Default: shrink-to-fit, no anchor width forced.
    mountMenu(ref(true), items);
    await settle();
    expect(popoutHosts()[0].style.minWidth).toBe("");
  });
});

describe("HkMenu surface cap (maxHeight)", () => {
  const CAP = "min(18rem, 45dvh)";

  it("renders no cap at all when the prop is absent (the additive no-op)", async () => {
    // Pinned at the DOM level rather than in source text: with no
    // `maxHeight` the shared panel forwards nothing, so the popout
    // publishes no hook and carries no inline max-height — every existing
    // consumer (theme switchers, cascades, the menubar) is untouched.
    mountMenu(ref(true));
    await settle();
    const popout = popouts()[0];
    expect(popout.style.getPropertyValue("--hk-select-panel-max-height")).toBe("");
    expect(popout.style.maxHeight).toBe("");
    expect(popout.hasAttribute("style"), "no inline style at all").toBe(false);
  });

  it("publishes the cap on the root popout and on every cascade level", async () => {
    mountMenu(ref(true), siblingItems, {}, { props: { maxHeight: CAP } });
    await settle();
    expect(popouts()[0].style.getPropertyValue("--hk-select-panel-max-height")).toBe(CAP);

    // A cascade level is its own scroll surface, so it is capped too.
    rowByLabel("Branch One")!.click();
    await settle();
    expect(popouts().length).toBe(2);
    expect(popouts()[1].style.getPropertyValue("--hk-select-panel-max-height")).toBe(CAP);

    // …and the cap follows the cascade to whichever level is open.
    rowByLabel("Branch Two")!.click();
    await settle();
    expect(popouts().length).toBe(2);
    expect(popouts()[1].textContent).toContain("Two A");
    expect(popouts()[1].style.getPropertyValue("--hk-select-panel-max-height")).toBe(CAP);

    // Height only: the cap never touches the popout's width contract.
    expect(popoutHosts()[0].style.minWidth).toBe("");
  });

  it("keeps the mobile sheet path free of the popout cap — at every level", async () => {
    window.innerWidth = 390;
    mountMenu(ref(true), siblingItems, {}, { props: { maxHeight: CAP } });
    await settle();
    expect(sheets().length).toBe(1);

    // In sheet mode the cap is deliberately NOT published: `maxHeight` is a
    // desktop popout measure, and letting it reach the sheet's list band
    // squashed every picker sheet to under half the phone (2026-11-27 user
    // report). The sheet hugs its content up to the family ceiling (80% of
    // the viewport) instead.
    const band = sheets()[0].querySelector<HTMLElement>(".hk-select-sheet-list");
    expect(band, "the sheet list band renders").toBeTruthy();
    expect(band!.style.getPropertyValue("--hk-select-panel-max-height")).toBe("");
    expect(band!.hasAttribute("style"), "no inline style on the band").toBe(false);

    rowByLabel("Branch One")!.click();
    await settle();
    expect(sheets().length).toBe(2);
    const subBand = sheets()[1].querySelector<HTMLElement>(".hk-select-sheet-list");
    expect(subBand, "the pushed sheet's band renders").toBeTruthy();
    expect(subBand!.style.getPropertyValue("--hk-select-panel-max-height")).toBe("");
  });

  it("leaves the mobile sheet band uncapped when the prop is absent", async () => {
    window.innerWidth = 390;
    mountMenu(ref(true), siblingItems);
    await settle();
    const band = sheets()[0].querySelector<HTMLElement>(".hk-select-sheet-list");
    expect(band, "the sheet list band renders").toBeTruthy();
    expect(band!.style.getPropertyValue("--hk-select-panel-max-height")).toBe("");
    expect(band!.hasAttribute("style"), "no inline style at all").toBe(false);
  });
});

describe("HkMenu pinnedHeader forwarding (root level only)", () => {
  const pinnedBands = () =>
    Array.from(document.querySelectorAll(".hk-select-popout-pinned"));

  it("renders the pinned band on the root popout and NOWHERE in the cascade", async () => {
    // Claim C (2026-11-27): the pinned band is chrome of the ROOT surface —
    // a host's live-filter search field. A cascade level is a different
    // subject (a branch's children), so a forwarded band there would put a
    // second live filter inside every nested popout. The invariant is
    // asserted in prose at rootLevelSlots(); this pins it.
    mountMenu(ref(true), siblingItems, {}, {
      slots: { pinnedHeader: () => h("input", { class: "pin", type: "search" }) },
    });
    await settle();
    expect(popouts().length, "root popout open").toBe(1);
    expect(pinnedBands().length, "one band on the root").toBe(1);
    expect(popouts()[0].querySelector(".pin"), "the host's field rides the root band").toBeTruthy();
    // The rows still scroll in the body under it.
    expect(popouts()[0].querySelector(".hk-select-popout-body .pin")).toBeNull();

    rowByLabel("Branch One")!.click();
    await settle();
    expect(popouts().length, "cascade level opened").toBe(2);
    expect(pinnedBands().length, "still exactly ONE band in the whole tree").toBe(1);
    expect(popouts()[0].querySelector(".pin"), "the band stays on the root").toBeTruthy();
    expect(popouts()[1].classList.contains("is-pinned-header"), "the cascade level is header-less").toBe(false);
    expect(popouts()[1].querySelector(".pin"), "no band leaked into the cascade").toBeNull();
    expect(popouts()[1].querySelector(".hk-select-popout-body"), "no body wrapper either").toBeNull();

    // …and the same holds for the mobile sub-sheets.
    window.innerWidth = 390;
    const sheetBands = () => Array.from(document.querySelectorAll(".hk-select-sheet-pinned"));
    await settle();
    mountMenu(ref(true), siblingItems, {}, {
      slots: { pinnedHeader: () => h("input", { class: "pin", type: "search" }) },
    });
    await settle();
    expect(sheets().length).toBeGreaterThanOrEqual(1);
    expect(sheetBands().length, "one band across every sheet layer").toBe(1);
    expect(sheets()[0].querySelector(".hk-select-sheet-pinned .pin")).toBeTruthy();
    for (const layer of sheets().slice(1)) {
      expect(layer.querySelector(".hk-select-sheet-pinned"), "sub-sheets carry no band").toBeNull();
    }
    window.innerWidth = 1200;
  });

  it("forwards nothing when the host passes no slot (pre-slot DOM everywhere)", async () => {
    mountMenu(ref(true), siblingItems);
    await settle();
    expect(document.querySelector(".hk-select-popout-pinned")).toBeNull();
    expect(popouts()[0].classList.contains("is-pinned-header")).toBe(false);
    rowByLabel("Branch One")!.click();
    await settle();
    expect(document.querySelector(".hk-select-popout-pinned")).toBeNull();
  });
});

describe("HkMenu check column (selectMode)", () => {
  const checkedItems: HkMenuItem[] = [
    { key: "a", label: "Alpha", checked: true },
    { key: "b", label: "Beta", checked: false },
    { key: "c", label: "Gamma" },
  ];
  const plainItems: HkMenuItem[] = [
    { key: "a", label: "Alpha" },
    { key: "b", label: "Beta" },
  ];

  it("auto reserves the column per level when any item carries checked", () => {
    mountMenu(ref(true), checkedItems);
    const cells = checkCells();
    expect(cells).toHaveLength(3);
    // The mark is an SVG check inside the fixed icon cell (same grammar
    // as leading row icons) — not a text glyph.
    expect(cells[0].querySelector("svg")).not.toBeNull();
    expect(cells[1].querySelector("svg")).toBeNull();
    expect(cells[2].querySelector("svg")).toBeNull();
  });

  it("auto shows no column for plain action menus", () => {
    mountMenu(ref(true), plainItems);
    expect(checkCells()).toHaveLength(0);
  });

  it("selectMode false suppresses the column even with checked items", () => {
    mountMenu(ref(true), checkedItems, {}, { props: { selectMode: false } });
    expect(checkCells()).toHaveLength(0);
  });

  it("selectMode true reserves the column even without checked items", () => {
    mountMenu(ref(true), plainItems, {}, { props: { selectMode: true } });
    expect(checkCells()).toHaveLength(2);
    checkCells().forEach((cell) => expect(cell.textContent).toBe(""));
  });
});

describe("HkMenu slots", () => {
  const slots = {
    header: () => h("div", { class: "menu-header" }, "Identity Block"),
    footer: () => h("div", { class: "menu-footer" }, "Footer Note"),
  };

  it("renders header/footer inside the desktop popout, around the item rows", () => {
    mountMenu(ref(true), items, {}, { slots });
    const level = popouts()[0].querySelector(".hk-menu-level")!;
    expect(level).toBeTruthy();
    expect(level.querySelector(".menu-header")!.textContent).toBe("Identity Block");
    expect(level.querySelector(".menu-footer")!.textContent).toBe("Footer Note");
    // Ordering: header → rows → footer, with the header/footer riding
    // the standard .hk-menu-slot wrappers (their rows inherit the
    // panel's inset; consumers' markup stays untouched inside).
    const children = Array.from(level.children).map((el) => el.className);
    expect(children[0]).toContain("hk-menu-slot--head");
    expect(children[1]).toContain("hk-menu-row");
    expect(children[children.length - 1]).toContain("hk-menu-slot--foot");
    // The consumer's own markup lives untouched INSIDE the wrappers.
    expect(level.querySelector(".hk-menu-slot--head")!.querySelector(".menu-header")).not.toBeNull();
    expect(level.querySelector(".hk-menu-slot--foot")!.querySelector(".menu-footer")).not.toBeNull();
  });

  it("renders header/footer inside the mobile sheet too", async () => {
    window.innerWidth = 390;
    mountMenu(ref(true), items, {}, { slots });
    await settle();
    const level = sheets()[0].querySelector(".hk-menu-level")!;
    expect(level.querySelector(".menu-header")!.textContent).toBe("Identity Block");
    expect(level.querySelector(".menu-footer")!.textContent).toBe("Footer Note");
  });

  it("composition mode: a default slot replaces the items model entirely", () => {
    mountMenu(ref(true), items, {}, {
      slots: {
        default: () => h("div", { class: "custom-row" }, "Custom Row"),
      },
    });
    const level = popouts()[0].querySelector(".hk-menu-level")!;
    expect(level.querySelector(".custom-row")!.textContent).toBe("Custom Row");
    expect(level.querySelectorAll(".hk-menu-row")).toHaveLength(0);
    expect(level.textContent).not.toContain("Language");
  });

  /** Label-only rows: the byte-level control below stays independent of
   *  icon glyph markup. */
  const plainRows: HkMenuItem[] = [
    { key: "a", label: "Alpha" },
    { key: "b", label: "Beta" },
  ];

  /** The serialized level DOM of `plainRows` with no `before-item` slot,
   *  byte for byte (the `<!---->` markers are Vue's placeholders for the
   *  conditional icon / check / chevron cells of a label-only row).
   *  MUT:M6 — any stray wrapper on the no-slot path changes this string. */
  const PLAIN_LEVEL_HTML =
    "<div class=\"hk-menu-level\" role=\"menu\">" +
    "<button type=\"button\" class=\"hk-menu-row\"><!----><!----><!---->" +
    "<span class=\"hk-menu-label\">Alpha</span><!----></button>" +
    "<button type=\"button\" class=\"hk-menu-row\"><!----><!----><!---->" +
    "<span class=\"hk-menu-label\">Beta</span><!----></button>" +
    "</div>";

  /** The level's child NODES with the fragment anchors every level
   *  carries (the leading/trailing empty text nodes the compiled level
   *  body renders between) stripped — they are pinned once, in
   *  `FULL_LEVEL_SHAPE`, and left out of the shorter pins. */
  const bareShape = (level: Element) => levelShape(level).filter((s) => s !== "#text");

  /** The complete node shape of a level: the two fragment anchors plus
   *  one node per child. */
  const FULL_LEVEL_SHAPE = (nodes: string[]) => ["#text", ...nodes, "#text"];

  it("renders the byte-identical level when no before-item is passed (negative control)", () => {
    mountMenu(ref(true), plainRows);
    const level = popouts()[0].querySelector(".hk-menu-level")!;
    expect(level.outerHTML).toBe(PLAIN_LEVEL_HTML);
    // Node-level too: two rows between the level's fragment anchors, no
    // wrapper, no extra placeholder. MUT:M6
    expect(levelShape(level)).toEqual(FULL_LEVEL_SHAPE(["BUTTON.hk-menu-row", "BUTTON.hk-menu-row"]));
  });

  it("leaves no trace for a before-item that renders nothing", () => {
    // A slot body with no nodes must not cost a wrapper or a fragment
    // anchor either: the level equals the no-slot bytes above.
    // comment-gate-ok: the assertion is the same byte pin as
    // PLAIN_LEVEL_HTML (MUT:M6), stated here for the empty-body path.
    mountMenu(ref(true), plainRows, {}, { slots: { "before-item": () => [] } });
    expect(popouts()[0].querySelector(".hk-menu-level")!.outerHTML).toBe(PLAIN_LEVEL_HTML);
  });

  it("before-item splices its nodes in right before each ROOT row, bare", async () => {
    // MUT:M7 MUT:M8: the hook fires once per root row with that row's key
    // and its nodes land as the row's IMMEDIATE predecessors. Splice them
    // after the row instead, or let cascade levels see the hook, and the
    // shape or the call log below changes.
    const calls: string[] = [];
    mountMenu(ref(true), items, {}, {
      slots: {
        ...slots,
        "before-item": ({ key }: { key: string }) => {
          calls.push(key);
          // Two nodes for one row: the whole array lands before the row,
          // in order.
          return key === "logout"
            ? [
                h("i", { class: "host-before", "data-key": key }),
                h("i", { class: "host-before", "data-key": `${key}-2` }),
              ]
            : [h("i", { class: "host-before", "data-key": key })];
        },
      },
    });
    // Payload: the row's own key, root rows only, in row order (the first
    // render's log — later re-renders append the same keys again).
    expect(calls.slice(0, 2)).toEqual(["lang", "logout"]);
    const level = popouts()[0].querySelector(".hk-menu-level")!;
    // head → (host, row) → (host, host, row) → foot, whole node shape.
    expect(levelShape(level)).toEqual(FULL_LEVEL_SHAPE([
      "DIV.hk-menu-slot hk-menu-slot--head",
      "I.host-before",
      "BUTTON.hk-menu-row",
      "I.host-before",
      "I.host-before",
      "BUTTON.hk-menu-row",
      "DIV.hk-menu-slot hk-menu-slot--foot",
    ]));
    const host = (key: string) => level.querySelector(`.host-before[data-key="${key}"]`);
    expect(host("lang")!.nextElementSibling).toBe(rowByLabel("Language"));
    expect(host("logout-2")!.nextElementSibling).toBe(rowByLabel("Log out"));
    // BARE: the level gained no band beyond header/footer and no divider.
    expect(level.querySelectorAll(".hk-menu-slot")).toHaveLength(2);
    expect(level.querySelector("hr, .hk-menu-divider")).toBeNull();

    // Root-only: opening the Language branch mounts a cascade level and the
    // hook never fires for it — no child key reaches the log, no host node
    // lands in the nested level. MUT:M6
    rowByLabel("Language")!.click();
    await settle();
    expect(popouts()[1].querySelector(".host-before")).toBeNull();
    expect(new Set(calls)).toEqual(new Set(["lang", "logout"]));
  });

  it("carries before-item into the root sheet only (mobile parity)", async () => {
    window.innerWidth = 390;
    mountMenu(ref(true), items, {}, {
      slots: {
        "before-item": ({ key }: { key: string }) => [h("i", { class: "host-before", "data-key": key })],
      },
    });
    await settle();
    // The root sheet is the root level: same splice, same bare shape.
    // MUT:M7 MUT:M8: nodes landing after the row, or leaking into the
    // sub-sheet below, both show up here.
    expect(bareShape(sheets()[0].querySelector(".hk-menu-level")!)).toEqual([
      "I.host-before",
      "BUTTON.hk-menu-row",
      "I.host-before",
      "BUTTON.hk-menu-row",
    ]);
    // A pushed sub-sheet is a nested level: no splice there.
    rowByLabel("Language")!.click();
    await settle();
    expect(sheets().length).toBe(2);
    expect(sheets()[1].querySelector(".host-before")).toBeNull();
  });

  it("composition mode: before-item is inert beside a default slot", () => {
    // Data-driven and composition modes are exclusive — the default slot
    // draws its own rows, so there is no item row to precede and the hook
    // is never consulted. MUT:M14: a splice that also fires in composition
    // mode lands in the call log and in the level.
    const calls: string[] = [];
    mountMenu(ref(true), items, {}, {
      slots: {
        default: () => h("div", { class: "custom-row" }, "Custom Row"),
        "before-item": ({ key }: { key: string }) => {
          calls.push(key);
          return [h("i", { class: "host-before" })];
        },
      },
    });
    const level = popouts()[0].querySelector(".hk-menu-level")!;
    expect(level.querySelector(".custom-row")).toBeTruthy();
    expect(level.querySelector(".host-before")).toBeNull();
    expect(calls).toEqual([]);
  });
});

describe("HkMenu mobile sheets", () => {
  it("opens one sheet layer per level and back closes exactly one level", async () => {
    window.innerWidth = 390;
    const openRef = ref(true);
    mountMenu(openRef, siblingItems);
    await settle();

    // Root sheet only, owning one back-guard entry.
    expect(sheets().length).toBe(1);
    expect(window.history.state?.__hkBack).toEqual(expect.any(String));

    // Enter the first branch → two stacked sheet layers.
    rowByLabel("Branch One")!.click();
    await settle();
    expect(sheets().length).toBe(2);

    // Browser/system back closes ONE level: back to the root sheet. The
    // popped sheet lingers briefly through its slide-down leave — count
    // once it settles.
    window.history.back();
    await until(() => sheets().length === 1);
    expect(sheets().length).toBe(1);
    expect(openRef.value).toBe(true);
    expect(window.history.state?.__hkBack).toEqual(expect.any(String));

    // Back from the root closes the menu entirely.
    window.history.back();
    await until(() => openRef.value === false);
    await until(() => window.history.state?.__hkBack === undefined);
    // The sheet panel lingers briefly through its slide-down leave
    // (HkMenu keeps the panel tree mounted for the leave window after a
    // close) — the unmount lands when that window expires.
    await until(() => document.querySelector(".hk-select-sheet-panel") === null, 800);
    expect(document.querySelector(".hk-select-sheet-panel")).toBeNull();
  });

  it("titles the root sheet from the prop and sub-sheets from the parent label", async () => {
    window.innerWidth = 390;
    mountMenu(ref(true), siblingItems);
    await settle();
    expect(sheets()[0].querySelector(".hk-select-sheet-title")!.textContent).toBe("Menu");
    expect(sheets()[0].querySelector(".hk-select-sheet-grabber")).toBeTruthy();

    rowByLabel("Branch One")!.click();
    await settle();
    expect(sheets().length).toBe(2);
    expect(sheets()[1].querySelector(".hk-select-sheet-title")!.textContent).toBe("Branch One");
    expect(sheets()[1].querySelector(".hk-select-sheet-grabber")).toBeTruthy();
  });

  it("keeps the root sheet when the top layer is dismissed via its scrim", async () => {
    window.innerWidth = 390;
    const openRef = ref(true);
    mountMenu(openRef, siblingItems);
    await settle();

    rowByLabel("Branch One")!.click();
    await settle();
    expect(sheets().length).toBe(2);
    expect(scrims().length).toBe(2);

    // The topmost scrim belongs to the pushed layer; tapping it pops one
    // level and keeps the root sheet open. The dismissed sheet lingers
    // briefly through its slide-down leave — count once it settles.
    scrims()[scrims().length - 1].click();
    await until(() => sheets().length === 1);
    expect(sheets().length).toBe(1);
    expect(openRef.value).toBe(true);
  });

  it("selecting a leaf on mobile closes every sheet and abandons the rewind so a later async navigation survives", async () => {
    window.innerWidth = 390;
    const selected: string[] = [];
    const openRef = ref(true);
    mountMenu(openRef, siblingItems, {
      onSelect: (key) => selected.push(key),
    });
    await settle();

    rowByLabel("Branch Two")!.click();
    await settle();
    rowByLabel("Two B")!.click();
    await settle();

    expect(selected).toEqual(["two-b"]);
    expect(openRef.value).toBe(false);
    await until(() => document.querySelector(".hk-select-sheet-panel") === null);
    // The leaf's back-guard rewinds are abandoned (a leaf select IS an
    // action — typically a modal or an async router navigation), so no
    // suppressed traversal fires and the marker entry stays current
    // until the action's own navigation commits on top of it.
    await settle();
    expect(window.history.state?.__hkBack).toBeDefined();
    const len = window.history.length;
    // Simulate the async router navigation committing after the flush.
    window.history.pushState({ router: true }, "");
    await settle();
    expect(window.history.length).toBe(len + 1);
    expect(window.history.state?.router).toBe(true);
  });

  it("a desktop leaf select driving an async navigation is not bounced by the rewind", async () => {
    const selected: string[] = [];
    const openRef = ref(true);
    mountMenu(openRef, items, {
      onSelect: (key) => selected.push(key),
    });
    await settle();

    rowByLabel("Log out")!.click();
    await settle();

    expect(selected).toEqual(["logout"]);
    expect(openRef.value).toBe(false);
    await settle();
    // The rewind claim was abandoned: history was NOT rewound (no
    // suppressed go(-n) racing the consumer's router.push), and the
    // marker entry is still current when the async navigation finally
    // commits on top of it.
    expect(window.history.state?.__hkBack).toBeDefined();
    const len = window.history.length;
    window.history.pushState({ router: true }, "");
    await settle();
    expect(window.history.length).toBe(len + 1);
    expect(window.history.state?.router).toBe(true);
  });

  it("closes when the viewport crosses the breakpoint while open", async () => {
    window.innerWidth = 390;
    const openRef = ref(true);
    mountMenu(openRef, siblingItems);
    await settle();
    expect(sheets().length).toBe(1);

    // The shared dropdown surface's contract: crossing the breakpoint
    // closes instead of re-docking mid-flight (HkSelect behavior).
    window.innerWidth = 1280;
    window.dispatchEvent(new Event("resize"));
    await settle();
    expect(openRef.value).toBe(false);
    await until(() => window.history.state?.__hkBack === undefined);

    // Reopening on the desktop side docks as a popout.
    openRef.value = true;
    await settle();
    expect(popouts().length).toBe(1);
    expect(sheets().length).toBe(0);
  });
});

describe("HkMenu sidebar variant", () => {
  const navItems: HkMenuItem[] = [
    { key: "dashboard", label: "Dashboard" },
    {
      key: "shop",
      label: "Shop",
      children: [
        { key: "products", label: "Products" },
        { key: "listings", label: "Listings", badge: "3" },
      ],
    },
    { key: "logout", label: "Log out", danger: true },
  ];

  it("renders an inline nav list with active row, badge and groups", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () =>
        h(HkMenu, {
          variant: "sidebar",
          open: true,
          title: "Navigation",
          items: navItems,
          activeKey: "listings",
        }),
    });
    mounts.push(app);
    app.mount(container);

    // Inline render: no teleport, no panels, no history ownership.
    expect(document.querySelector(".hk-select-popout")).toBeNull();
    expect(document.querySelector(".hk-select-sheet-panel")).toBeNull();
    expect(window.history.state?.__hkBack).toBeUndefined();

    const nav = container.querySelector(".hk-menu-sidebar");
    expect(nav).not.toBeNull();
    expect(nav!.getAttribute("aria-label")).toBe("Navigation");

    // Group containing the active row starts expanded.
    expect(container.textContent).toContain("Products");
    expect(container.textContent).toContain("Listings");

    const active = container.querySelector(".hk-menu-sidebar-row[data-active]");
    expect(active?.textContent).toContain("Listings");

    const badge = container.querySelector(".hk-menu-sidebar-badge");
    expect(badge?.textContent).toBe("3");
  });

  it("never consults before-item: the splice hook is popup-only", () => {
    // The sidebar draws its rows through its own renderers — the hook is
    // root-level AND popup-variant only, so a host passing it here changes
    // nothing. comment-gate-ok: the render path never calls
    // renderLevelBody, so the composition-mode probe MUT:M7 is the nearest
    // witness; the pin guards a future refactor from routing the sidebar
    // through the hook.
    const calls: string[] = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () =>
        h(
          HkMenu,
          { variant: "sidebar", open: true, title: "Navigation", items: navItems },
          {
            "before-item": ({ key }: { key: string }) => {
              calls.push(key);
              return [h("i", { class: "host-before", "data-key": key })];
            },
          },
        ),
    });
    mounts.push(app);
    app.mount(container);
    expect(calls).toEqual([]);
    expect(container.querySelector(".host-before")).toBeNull();
    // The nav itself is what it is without the slot: three rows, one
    // collapsed group.
    expect(container.querySelectorAll(".hk-menu-sidebar-row")).toHaveLength(3);
    expect(container.querySelectorAll(".hk-menu-sidebar-group")).toHaveLength(1);
  });

  it("emits select on leaf rows and toggles groups without selecting", async () => {
    const selected: string[] = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () =>
        h(HkMenu, {
          variant: "sidebar",
          open: true,
          items: navItems,
          onSelect: (key: string) => selected.push(key),
        }),
    });
    mounts.push(app);
    app.mount(container);
    await settle();

    // Groups default collapsed when nothing active inside them.
    expect(container.textContent).not.toContain("Products");

    const toggle = container.querySelector(
      ".hk-menu-sidebar-group-toggle",
    ) as HTMLButtonElement;
    toggle.click();
    await settle();
    expect(container.textContent).toContain("Products");
    expect(selected).toEqual([]); // toggling is navigation, not selection

    const leaf = [...container.querySelectorAll(".hk-menu-sidebar-row")].find(
      (r) => r.textContent?.includes("Products"),
    ) as HTMLButtonElement;
    leaf.click();
    await settle();
    expect(selected).toEqual(["products"]);

    // Collapse again — children disappear.
    toggle.click();
    await settle();
    expect(container.textContent).not.toContain("Products");
  });

  it("lets the user collapse the active group and keeps siblings independent", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () =>
        h(HkMenu, {
          variant: "sidebar",
          open: true,
          items: [
            ...navItems,
            {
              key: "system",
              label: "System",
              children: [{ key: "general", label: "General" }],
            },
          ],
          activeKey: "listings",
        }),
    });
    mounts.push(app);
    app.mount(container);
    await settle();

    const toggleOf = (label: string) =>
      Array.from(container.querySelectorAll(".hk-menu-sidebar-group-toggle")).find(
        (r) => r.textContent?.includes(label),
      ) as HTMLButtonElement;

    // Active group auto-expanded at mount.
    expect(container.textContent).toContain("Products");

    // First toggle COLLAPSES it (regression: it used to be a no-op).
    toggleOf("Shop").click();
    await settle();
    expect(container.textContent).not.toContain("Products");

    // Re-expand; expanding a sibling must not collapse the active group.
    toggleOf("Shop").click();
    await settle();
    expect(container.textContent).toContain("Products");
    toggleOf("System").click();
    await settle();
    expect(container.textContent).toContain("Products");
    expect(container.textContent).toContain("General");

    // Collapsing the sibling keeps the active group open.
    toggleOf("System").click();
    await settle();
    expect(container.textContent).toContain("Products");
    expect(container.textContent).not.toContain("General");
  });

  it("renders the header slot above the rows", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () =>
        h(
          HkMenu,
          { variant: "sidebar", open: true, items: navItems },
          { header: () => h("div", { class: "sidebar-identity" }, "me@example.com") },
        ),
    });
    mounts.push(app);
    app.mount(container);

    // The identity block leads the same inline surface (drawer account
    // menu grammar) — inside the standard slot wrapper, first child of
    // the nav, before any row.
    const nav = container.querySelector(".hk-menu-sidebar");
    const identity = nav?.querySelector(".sidebar-identity");
    expect(identity).not.toBeNull();
    expect(nav!.firstElementChild).toBe(nav!.querySelector(".hk-menu-slot--head"));
    expect(nav!.querySelector(".hk-menu-slot--head")!.contains(identity!)).toBe(true);
  });

  it("renders the check column on rows that opt in (checked !== undefined)", async () => {
    const selected: string[] = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () =>
        h(HkMenu, {
          variant: "sidebar",
          open: true,
          items: [
            {
              key: "locale",
              label: "Language",
              children: [
                { key: "en", label: "English", checked: false },
                { key: "zh", label: "中文", checked: true },
              ],
            },
            { key: "logout", label: "Log out", danger: true },
          ],
          onSelect: (key: string) => selected.push(key),
        }),
    });
    mounts.push(app);
    app.mount(container);
    await settle();

    // Groups default collapsed — expand the locale group.
    const toggle = container.querySelector(
      ".hk-menu-sidebar-group-toggle",
    ) as HTMLButtonElement;
    toggle.click();
    await settle();

    const rowOf = (label: string) =>
      [...container.querySelectorAll(".hk-menu-sidebar-row")].find(
        (r) => r.textContent?.includes(label),
      ) as HTMLButtonElement;
    const en = rowOf("English");
    const zh = rowOf("中文");
    const logout = rowOf("Log out");

    // Checked rows carry the cell; true renders the mark, false keeps
    // the empty placeholder so labels stay aligned. Rows without the
    // opt-in get no cell at all.
    expect(en.querySelector(".hk-menu-check")).not.toBeNull();
    expect(en.querySelector(".hk-menu-check")?.hasAttribute("data-on")).toBe(false);
    expect(zh.querySelector(".hk-menu-check")?.hasAttribute("data-on")).toBe(true);
    expect(logout.querySelector(".hk-menu-check")).toBeNull();

    en.click();
    await settle();
    expect(selected).toEqual(["en"]);
  });
});

describe("HkMenu sidebar branchMode cascade", () => {
  const cascadeItems: HkMenuItem[] = [
    {
      key: "locale",
      label: "Language",
      children: [
        { key: "en", label: "English", checked: false },
        { key: "zh", label: "中文", checked: true },
      ],
    },
    { key: "share", label: "Share" },
    {
      key: "account",
      label: "Account",
      children: [
        {
          key: "more",
          label: "More",
          children: [{ key: "leaf", label: "Leaf" }],
        },
        { key: "logout", label: "Sign out", danger: true },
      ],
    },
  ];

  function mountCascade(
    picked: string[],
    items: HkMenuItem[] = cascadeItems,
    options: MountOptions = {},
  ) {
    return mountMenu(
      ref(true),
      items,
      { onSelect: (key: string) => picked.push(key) },
      {
        ...options,
        props: {
          variant: "sidebar",
          branchMode: "cascade",
          ...(options.props ?? {}),
        },
      },
    );
  }

  const branchRows = (root: ParentNode) =>
    Array.from(root.querySelectorAll(".hk-menu-sidebar-branch-toggle")) as HTMLButtonElement[];
  const branchRow = (root: ParentNode, label: string) =>
    branchRows(root).find((r) => r.textContent?.includes(label))!;

  it("sends a branch row to a bottom-sheet layer on phones instead of folding it inline", async () => {
    // MUT:sidebar-cascade-sheet — with branchMode="cascade" at phone width
    // the branch row opens one HkSelectPanel sheet (titled by the branch
    // row) instead of expanding .hk-menu-sidebar-children inside the root
    // list, and a leaf inside the sheet selects and closes it.
    window.innerWidth = 390;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    expect(container.querySelector(".hk-menu-sidebar")).not.toBeNull();
    expect(container.querySelector(".hk-menu-sidebar-children")).toBeNull();
    expect(container.textContent).not.toContain("English");
    expect(sheets()).toHaveLength(0);

    const locale = branchRow(container, "Language");
    expect(locale, "the branch row renders as a row button").toBeDefined();
    expect(locale.getAttribute("aria-haspopup")).toBe("dialog");
    expect(locale.getAttribute("aria-expanded")).toBe("false");
    expect(locale.querySelector(".hk-menu-more")).not.toBeNull();

    locale.click();
    await settle();
    expect(sheets()).toHaveLength(1);
    expect(sheets()[0].getAttribute("aria-label")).toBe("Language");
    expect(sheets()[0].textContent).toContain("English");
    expect(container.textContent, "the inline root list never grows the children").not.toContain("English");
    expect(locale.getAttribute("aria-expanded")).toBe("true");

    const en = Array.from(sheets()[0].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("English"),
    ) as HTMLButtonElement;
    en.click();
    await settle();
    expect(picked).toEqual(["en"]);
    await until(() => sheets().length === 0);
    expect(sheets()).toHaveLength(0);
    expect(container.querySelector(".hk-menu-sidebar")).not.toBeNull();
    expect(locale.getAttribute("aria-expanded")).toBe("false");
  });

  it("stacks one sheet per cascade level and closes every sheet when a leaf selects", async () => {
    // MUT:sidebar-cascade-stack — a branch inside the first sheet opens a
    // SECOND sheet (level 2), and selecting its leaf closes the whole stack
    // while the root sidebar list stays mounted.
    window.innerWidth = 390;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();

    branchRow(container, "Account").click();
    await settle();
    expect(sheets()).toHaveLength(1);
    expect(sheets()[0].getAttribute("aria-label")).toBe("Account");

    const more = Array.from(sheets()[0].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("More"),
    ) as HTMLButtonElement;
    more.click();
    await settle();
    expect(sheets()).toHaveLength(2);
    expect(sheets()[1].getAttribute("aria-label")).toBe("More");
    expect(sheets()[1].textContent).toContain("Leaf");

    const leaf = Array.from(sheets()[1].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("Leaf"),
    ) as HTMLButtonElement;
    leaf.click();
    await settle();
    expect(picked).toEqual(["leaf"]);
    await until(() => sheets().length === 0);
    expect(sheets()).toHaveLength(0);
    expect(container.querySelector(".hk-menu-sidebar")).not.toBeNull();
  });

  it("opens an anchored side cascade on desktop and swaps to a sibling branch clicked on the sidebar", async () => {
    // MUT:sidebar-cascade-desktop — at desktop width the same branch row
    // opens an anchored HkSelectPanel popout (never a bottom sheet), and
    // activating a sibling branch row swaps the popout to that branch.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const items: HkMenuItem[] = [
      { key: "one", label: "Branch One", children: [{ key: "one-a", label: "One A" }] },
      { key: "two", label: "Branch Two", children: [{ key: "two-a", label: "Two A" }] },
    ];
    const { container } = mountCascade(picked, items);
    await settle();
    expect(container.querySelector(".hk-menu-sidebar")).not.toBeNull();
    expect(container.textContent).not.toContain("One A");

    const one = branchRow(container, "Branch One");
    expect(one.getAttribute("aria-haspopup")).toBe("menu");
    one.click();
    await settle();
    expect(sheets()).toHaveLength(0);
    expect(popouts()).toHaveLength(1);
    expect(popouts()[0].textContent).toContain("One A");
    expect(container.textContent).not.toContain("One A");
    expect(one.getAttribute("aria-expanded")).toBe("true");

    branchRow(container, "Branch Two").click();
    await settle();
    expect(popouts()).toHaveLength(1);
    expect(popouts()[0].textContent).toContain("Two A");
    expect(popouts()[0].textContent).not.toContain("One A");

    const selected = Array.from(popouts()[0].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("Two A"),
    ) as HTMLButtonElement;
    selected.click();
    await settle();
    expect(picked).toEqual(["two-a"]);
    await until(() => popouts().length === 0);
    expect(popouts()).toHaveLength(0);
  });

  it("closes the open desktop cascade when its own branch row is activated again", async () => {
    // MUT:sidebar-cascade-same-branch — the row of the open branch is an
    // outside click for its popout; activating it again leaves the
    // cascade shut instead of bouncing it back open.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    const locale = branchRow(container, "Language");
    locale.click();
    await settle();
    expect(popouts()).toHaveLength(1);

    locale.click();
    await settle();
    await until(() => popouts().length === 0);
    expect(popouts()).toHaveLength(0);
    expect(locale.getAttribute("aria-expanded")).toBe("false");
  });

  it("keeps root leaf rows selecting directly without opening any layer", async () => {
    window.innerWidth = 390;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    const share = Array.from(container.querySelectorAll(".hk-menu-sidebar-row")).find((r) =>
      r.textContent?.includes("Share"),
    ) as HTMLButtonElement;
    share.click();
    await settle();
    expect(picked).toEqual(["share"]);
    expect(sheets()).toHaveLength(0);
    expect(popouts()).toHaveLength(0);
  });

  it("never opens a layer from a disabled branch row", async () => {
    // MUT:sidebar-cascade-disabled — the disabled branch row answers neither
    // a sheet nor a popout and keeps aria-expanded false.
    window.innerWidth = 390;
    const picked: string[] = [];
    const { container } = mountCascade(picked, [
      { key: "blocked", label: "Blocked", disabled: true, children: [{ key: "hidden", label: "Hidden" }] },
    ]);
    await settle();
    const blocked = branchRow(container, "Blocked");
    blocked.click();
    await settle();
    expect(sheets()).toHaveLength(0);
    expect(popouts()).toHaveLength(0);
    expect(blocked.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens a branch sheet even when the sidebar open prop is false", async () => {
    // MUT:sidebar-cascade-surface-open — the sidebar variant root ignores
    // open; its cascade layers read as open too.
    window.innerWidth = 390;
    const picked: string[] = [];
    const { container } = mountCascade(picked, cascadeItems, { props: { open: false } });
    await settle();
    branchRow(container, "Language").click();
    await settle();
    expect(sheets()).toHaveLength(1);
    expect(sheets()[0].textContent).toContain("English");
  });

  it("lets a branch reopen after its desktop cascade closed on leaf select", async () => {
    // MUT:sidebar-cascade-desktop-sweep — after the leave window sweeps the
    // closed path, the same branch row opens the cascade again.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    const locale = branchRow(container, "Language");
    locale.click();
    await settle();
    expect(popouts()).toHaveLength(1);
    const en = Array.from(popouts()[0].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("English"),
    ) as HTMLButtonElement;
    en.click();
    await settle();
    expect(picked).toEqual(["en"]);
    await until(() => popouts().length === 0);
    await new Promise((resolve) => setTimeout(resolve, 360));
    await settle();
    expect(locale.getAttribute("aria-expanded")).toBe("false");
    locale.click();
    await settle();
    expect(popouts()).toHaveLength(1);
  });

  it("keeps the inline accordion when branchMode is fold", async () => {
    // MUT:sidebar-fold-explicit — passing the default value explicitly
    // still folds inline: the cascade path is opt-in, not prop-presence.
    window.innerWidth = 390;
    const picked: string[] = [];
    mountCascade(picked, cascadeItems, { props: { branchMode: "fold" } });
    await settle();
    const toggle = document.querySelector(".hk-menu-sidebar-group-toggle") as HTMLButtonElement;
    expect(toggle).not.toBeNull();
    toggle.click();
    await settle();
    expect(document.body.textContent).toContain("English");
    expect(sheets()).toHaveLength(0);
  });

  it("keeps a trailing lane beside the branch row and inside sheet rows, and stops its clicks", async () => {
    // MUT:sidebar-cascade-lane — the host lane rides a cascade branch row
    // in the sidebar-lane sibling shape and a sheet leaf in the popup lane;
    // activating either host control never opens/selects the row.
    window.innerWidth = 390;
    const picked: string[] = [];
    const { container } = mountCascade(picked, cascadeItems, {
      slots: {
        "item-trailing": ({ item }: { item: HkMenuItem }) =>
          item.key === "locale" || item.key === "en"
            ? [h("button", { type: "button", class: "host-more" }, "more")]
            : [],
      },
    });
    await settle();
    const lane = container.querySelector(".hk-menu-sidebar-lane .host-more") as HTMLButtonElement;
    expect(lane).not.toBeNull();
    lane.click();
    await settle();
    expect(sheets()).toHaveLength(0);
    expect(picked).toEqual([]);

    branchRow(container, "Language").click();
    await settle();
    expect(sheets()).toHaveLength(1);
    const rowLane = sheets()[0].querySelector(".hk-menu-row-trailing .host-more") as HTMLButtonElement;
    expect(rowLane, "the sheet row carries the lane").not.toBeNull();
    rowLane.click();
    await settle();
    expect(picked).toEqual([]);
    expect(sheets()).toHaveLength(1);
  });

  it("abandons a desktop cascade panel back-guard rewind when a root leaf selects", async () => {
    // MUT:sidebar-root-leaf-abandons — a root leaf row clicked while a
    // cascade panel is open is outside that panel (its release runs from
    // the outside click), so the leaf select must still abandon the queued
    // rewind before the action's async navigation commits.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    branchRow(container, "Language").click();
    await settle();
    expect(popouts()).toHaveLength(1);
    expect(window.history.state?.__hkBack).toBeDefined();

    const share = Array.from(container.querySelectorAll(".hk-menu-sidebar-row")).find((r) =>
      r.textContent?.includes("Share"),
    ) as HTMLButtonElement;
    share.click();
    await settle();
    expect(picked).toEqual(["share"]);
    await until(() => popouts().length === 0);
    await settle();
    expect(window.history.state?.__hkBack).toBeDefined();
    const len = window.history.length;
    window.history.pushState({ router: true }, "");
    await settle();
    expect(window.history.length).toBe(len + 1);
    expect(window.history.state?.router).toBe(true);
  });

  it("keeps sidebar cascade layers data-driven even when a default slot exists", async () => {
    // MUT:sidebar-cascade-ignores-default-slot — the sidebar variant ignored
    // the default slot on its root before this change; its cascade panels
    // must stay on the items list too (not paint the custom slot inside the
    // popout).
    window.innerWidth = 1024;
    const picked: string[] = [];
    const { container } = mountCascade(picked, cascadeItems, {
      slots: { default: () => [h("div", { class: "custom-row" }, "Custom Row")] },
    });
    await settle();
    expect(container.querySelector(".custom-row")).toBeNull();
    branchRow(container, "Language").click();
    await settle();
    expect(popouts()).toHaveLength(1);
    expect(popouts()[0].querySelector(".custom-row")).toBeNull();
    expect(popouts()[0].textContent).toContain("English");
  });

  it("keeps an open desktop cascade when a trailing lane beside its branch row is clicked", async () => {
    // MUT:sidebar-cascade-lane-anchor — the branch row anchor includes its
    // trailing lane, so clicking the lane control is not an outside click
    // for the panel the row opened.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const { container } = mountCascade(picked, cascadeItems, {
      slots: {
        "item-trailing": ({ item }: { item: HkMenuItem }) =>
          item.key === "locale"
            ? [h("button", { type: "button", class: "host-more" }, "more")]
            : [],
      },
    });
    await settle();
    branchRow(container, "Language").click();
    await settle();
    expect(popouts()).toHaveLength(1);
    const lane = container.querySelector(".hk-menu-sidebar-lane .host-more") as HTMLButtonElement;
    expect(lane).not.toBeNull();
    lane.click();
    await settle();
    expect(popouts()).toHaveLength(1);
    expect(branchRow(container, "Language").getAttribute("aria-expanded")).toBe("true");
    expect(picked).toEqual([]);
  });

  it("closes a desktop cascade on Escape from its focused branch row", async () => {
    // MUT:sidebar-cascade-escape — the branch row keeps focus after
    // activation; Escape there closes the cascade it opened.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    const locale = branchRow(container, "Language");
    locale.focus();
    locale.click();
    await settle();
    expect(popouts()).toHaveLength(1);
    locale.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settle();
    await until(() => popouts().length === 0);
    expect(popouts()).toHaveLength(0);
    expect(locale.getAttribute("aria-expanded")).toBe("false");
  });

  it("closes a mobile branch sheet on Escape from the focused branch row", async () => {
    // MUT:sidebar-cascade-escape-mobile — same Escape contract on the phone
    // sheet stack opened from the inline sidebar root.
    window.innerWidth = 390;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    const locale = branchRow(container, "Language");
    locale.focus();
    locale.click();
    await settle();
    expect(sheets()).toHaveLength(1);
    locale.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settle();
    await until(() => sheets().length === 0);
    expect(sheets()).toHaveLength(0);
    expect(locale.getAttribute("aria-expanded")).toBe("false");
  });

  it("tracks the deepest open panel after a runtime fold to cascade flip", async () => {
    // MUT:sidebar-cascade-click-tracker — flipping branchMode to cascade at
    // runtime must still install the deepest-panel click tracker, or a
    // click inside a level-2 panel reads as outside for level 1 and tears
    // the whole cascade down.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const mode = ref<"fold" | "cascade">("fold");
    const deepItems: HkMenuItem[] = [
      {
        key: "outer",
        label: "Outer",
        children: [{ key: "inner", label: "Inner", children: [{ key: "off", label: "Off", disabled: true }] }],
      },
    ];
    const el = document.createElement("div");
    document.body.appendChild(el);
    containers.push(el);
    const app = createApp({
      render: () =>
        h(HkMenu, {
          variant: "sidebar",
          branchMode: mode.value,
          open: true,
          title: "Menu",
          items: deepItems,
          onSelect: (key: string) => picked.push(key),
        }),
    });
    mounts.push(app);
    app.mount(el);
    await settle();
    mode.value = "cascade";
    await settle();

    const outer = Array.from(el.querySelectorAll(".hk-menu-sidebar-branch-toggle")).find((r) =>
      r.textContent?.includes("Outer"),
    ) as HTMLButtonElement;
    outer.click();
    await settle();
    expect(popouts()).toHaveLength(1);
    const inner = Array.from(popouts()[0].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("Inner"),
    ) as HTMLButtonElement;
    inner.click();
    await settle();
    expect(popouts()).toHaveLength(2);
    const off = Array.from(popouts()[1].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("Off"),
    ) as HTMLButtonElement;
    off.click();
    await settle();
    expect(picked).toEqual([]);
    expect(popouts()).toHaveLength(2);
    mode.value = "fold";
    await settle();
    expect(popouts()).toHaveLength(0);
    mode.value = "cascade";
    await settle();
    expect(popouts()).toHaveLength(0);
  });

  it("reopens a desktop branch clicked again inside the leave window", async () => {
    // MUT:sidebar-cascade-reopen-midleave — a closed branch row is not stuck
    // shut while its panel is still animating out: clicking the row inside
    // the leave window reopens it and cancels the pending sweep.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    const locale = branchRow(container, "Language");
    locale.click();
    await settle();
    expect(popouts()).toHaveLength(1);
    locale.click();
    await nextTick();
    expect(locale.getAttribute("aria-expanded")).toBe("false");
    expect(popouts().length, "the leaving popout stays mounted during its leave window").toBeGreaterThan(0);
    locale.click();
    await nextTick();
    expect(locale.getAttribute("aria-expanded")).toBe("true");
    await new Promise((resolve) => setTimeout(resolve, 360));
    await settle();
    expect(popouts()).toHaveLength(1);
  });

  it("keeps the root branch expanded while a deeper cascade level is closing", async () => {
    // MUT:sidebar-cascade-deeper-close-aria — closing level 2 leaves level 1
    // open (and its branch row aria-expanded true) until the sweep trims it.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const deepItems: HkMenuItem[] = [
      {
        key: "outer",
        label: "Outer",
        children: [{ key: "inner", label: "Inner", children: [{ key: "leaf", label: "Leaf" }] }],
      },
    ];
    const { container } = mountCascade(picked, deepItems);
    await settle();
    const outerRow = branchRow(container, "Outer");
    outerRow.click();
    await settle();
    expect(popouts()).toHaveLength(1);
    const innerRow = Array.from(popouts()[0].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("Inner"),
    ) as HTMLButtonElement;
    innerRow.click();
    await settle();
    expect(popouts()).toHaveLength(2);
    expect(outerRow.getAttribute("aria-expanded")).toBe("true");
    const leafRow = Array.from(popouts()[1].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("Leaf"),
    ) as HTMLButtonElement;
    leafRow.focus();
    leafRow.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(outerRow.getAttribute("aria-expanded"), "level 1 stays expanded while level 2 leaves").toBe("true");
    expect(
      (popouts()[1].querySelector(".hk-menu-level") as HTMLElement).hasAttribute("inert"),
      "level 2 is inert while it leaves",
    ).toBe(true);
    await until(() => popouts().length === 1);
    expect(popouts()).toHaveLength(1);
    expect(outerRow.getAttribute("aria-expanded")).toBe("true");
  });

  it("drops an open desktop cascade when the sidebar collapses to the icon rail", async () => {
    // MUT:sidebar-cascade-collapse-reset — expanding the rail back must not
    // resurrect the branch cascade the user left when collapsing.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const collapsed = ref(false);
    const el = document.createElement("div");
    document.body.appendChild(el);
    containers.push(el);
    const app = createApp({
      render: () =>
        h(HkMenu, {
          variant: "sidebar",
          branchMode: "cascade",
          open: true,
          collapsed: collapsed.value,
          title: "Menu",
          items: cascadeItems,
          onSelect: (key: string) => picked.push(key),
        }),
    });
    mounts.push(app);
    app.mount(el);
    await settle();
    branchRow(el, "Language").click();
    await settle();
    expect(popouts()).toHaveLength(1);
    collapsed.value = true;
    await settle();
    expect(popouts()).toHaveLength(0);
    collapsed.value = false;
    await settle();
    expect(popouts()).toHaveLength(0);
  });

  it("clears an open cascade when the viewport crosses the mobile breakpoint", async () => {
    // MUT:sidebar-cascade-breakpoint — crossing to phone width closes the
    // desktop cascade; crossing back must not resurrect it with a fresh
    // back-guard entry.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    branchRow(container, "Language").click();
    await settle();
    expect(popouts()).toHaveLength(1);
    window.innerWidth = 390;
    window.dispatchEvent(new Event("resize"));
    await settle();
    expect(popouts()).toHaveLength(0);
    expect(sheets()).toHaveLength(0);
    window.innerWidth = 1024;
    window.dispatchEvent(new Event("resize"));
    await settle();
    expect(popouts()).toHaveLength(0);
    expect(sheets()).toHaveLength(0);
    expect(branchRow(container, "Language").getAttribute("aria-expanded")).toBe("false");
  });
  it("closes every desktop cascade level on an outside click", async () => {
    // MUT:sidebar-cascade-outside-all-levels — with two levels open, both
    // panels ask to close in the same dispatch; the shallowest request
    // wins so the root branch does not stay open after its child closes.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const deepItems: HkMenuItem[] = [
      {
        key: "outer",
        label: "Outer",
        children: [{ key: "inner", label: "Inner", children: [{ key: "leaf", label: "Leaf" }] }],
      },
    ];
    const { container } = mountCascade(picked, deepItems);
    await settle();
    const outerRow = branchRow(container, "Outer");
    outerRow.click();
    await settle();
    const innerRow = Array.from(popouts()[0].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("Inner"),
    ) as HTMLButtonElement;
    innerRow.click();
    await settle();
    expect(popouts()).toHaveLength(2);

    const outside = document.createElement("div");
    document.body.appendChild(outside);
    outside.click();
    await settle();
    expect(outerRow.getAttribute("aria-expanded")).toBe("false");
    await until(() => popouts().length === 0);
    expect(popouts()).toHaveLength(0);
    outside.remove();
  });

  it("closes every desktop cascade level on Escape from the root branch while a deeper level is leaving", async () => {
    // MUT:sidebar-cascade-escape-midleave — the Escape guard reads the same
    // open rule as the branch row: a deeper level mid-close leaves the root
    // branch open, so Escape on its focused row closes the rest too.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const deepItems: HkMenuItem[] = [
      {
        key: "outer",
        label: "Outer",
        children: [{ key: "inner", label: "Inner", children: [{ key: "leaf", label: "Leaf" }] }],
      },
    ];
    const { container } = mountCascade(picked, deepItems);
    await settle();
    const outerRow = branchRow(container, "Outer");
    outerRow.focus();
    outerRow.click();
    await settle();
    const innerRow = Array.from(popouts()[0].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("Inner"),
    ) as HTMLButtonElement;
    innerRow.click();
    await settle();
    expect(popouts()).toHaveLength(2);
    const leafRow = Array.from(popouts()[1].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("Leaf"),
    ) as HTMLButtonElement;
    leafRow.focus();
    leafRow.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await nextTick();
    expect(outerRow.getAttribute("aria-expanded")).toBe("true");

    outerRow.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await settle();
    expect(outerRow.getAttribute("aria-expanded")).toBe("false");
    await until(() => popouts().length === 0);
    expect(popouts()).toHaveLength(0);
  });

  it("marks the activeKey row inside cascade layers and mirrors row state on branch rows", async () => {
    // MUT:sidebar-cascade-active-key MUT:sidebar-branch-row-state — the
    // sidebar variant marks activeKey wherever the row renders (the cascade
    // panel too, like the fold's inline child row), and a cascade branch row
    // carries the same data-active / data-checked / data-danger hooks as a
    // plain sidebar row.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const { container } = mountCascade(picked, [
      { key: "locale", label: "Language", children: [{ key: "en", label: "English" }] },
      { key: "flagged", label: "Flagged", danger: true, checked: true, children: [{ key: "y", label: "Y" }] },
    ], { props: { activeKey: "en" } });
    await settle();
    const flagged = branchRow(container, "Flagged");
    expect(flagged.getAttribute("data-checked")).toBe("true");
    expect(flagged.getAttribute("data-danger")).toBe("true");
    expect(branchRow(container, "Language").hasAttribute("data-active")).toBe(false);

    branchRow(container, "Language").click();
    await settle();
    const en = Array.from(popouts()[0].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("English"),
    ) as HTMLButtonElement;
    expect(en.hasAttribute("data-active")).toBe(true);

    // A root branch row whose own key is the active key carries the hook.
    const second = mountCascade(picked, [
      { key: "current", label: "Current", children: [{ key: "x", label: "X" }] },
    ], { props: { activeKey: "current" } });
    await settle();
    expect(branchRow(second.container, "Current").hasAttribute("data-active")).toBe(true);
  });

  it("replaces the open mobile branch sheet when another root branch row is activated", async () => {
    // MUT:sidebar-cascade-mobile-replace — activating a second root branch
    // swaps the level-1 sheet to that branch instead of stacking another.
    window.innerWidth = 390;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    branchRow(container, "Language").click();
    await settle();
    expect(sheets()).toHaveLength(1);
    expect(sheets()[0].getAttribute("aria-label")).toBe("Language");

    branchRow(container, "Account").click();
    await settle();
    expect(sheets()).toHaveLength(1);
    expect(sheets()[0].getAttribute("aria-label")).toBe("Account");
    expect(branchRow(container, "Language").getAttribute("aria-expanded")).toBe("false");
    expect(branchRow(container, "Account").getAttribute("aria-expanded")).toBe("true");
  });

  it("closes the open mobile branch sheet when a root leaf is selected", async () => {
    // MUT:sidebar-cascade-root-leaf-closes-sheet — mobile sheets do not
    // listen for outside clicks, so a root leaf selection must close the
    // branch layers itself (a keyboard activation reaches the row behind
    // the sheet).
    window.innerWidth = 390;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    branchRow(container, "Language").click();
    await settle();
    expect(sheets()).toHaveLength(1);

    const share = Array.from(container.querySelectorAll(".hk-menu-sidebar-row")).find((r) =>
      r.textContent?.includes("Share"),
    ) as HTMLButtonElement;
    share.click();
    await settle();
    expect(picked).toEqual(["share"]);
    await until(() => sheets().length === 0);
    expect(sheets()).toHaveLength(0);
  });

  it("leaves an open popup menu alone when branchMode changes at runtime", async () => {
    // MUT:popup-branch-mode-noop — branchMode is a no-op in the popup
    // variant: flipping it while a popup cascade is open changes nothing.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const mode = ref<"fold" | "cascade">("fold");
    const open = ref(true);
    const el = document.createElement("div");
    document.body.appendChild(el);
    containers.push(el);
    const app = createApp({
      render: () =>
        h(HkMenu, {
          open: open.value,
          branchMode: mode.value,
          title: "Menu",
          items: cascadeItems,
          anchorRef: { getBoundingClientRect: () => new DOMRect(10, 10, 10, 10), contains: () => false },
          onSelect: (key: string) => picked.push(key),
          "onUpdate:open": (v: boolean) => (open.value = v),
        }),
    });
    mounts.push(app);
    app.mount(el);
    await settle();
    rowByLabel("Language")!.click();
    await settle();
    expect(popouts()).toHaveLength(2);

    mode.value = "cascade";
    await settle();
    expect(popouts()).toHaveLength(2);
    mode.value = "fold";
    await settle();
    expect(popouts()).toHaveLength(2);
    expect(open.value).toBe(true);
  });

  it("leaves Escape alone on a focused sidebar row when nothing is open on phones", async () => {
    // MUT:sidebar-cascade-escape-idle-mobile — with no branch layer open the
    // nav's Escape handler is inert: the key is not swallowed and nothing opens.
    window.innerWidth = 390;
    const picked: string[] = [];
    const { container } = mountCascade(picked);
    await settle();
    const locale = branchRow(container, "Language");
    const seen: string[] = [];
    document.body.addEventListener("keydown", (e) => seen.push((e as KeyboardEvent).key));
    const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    locale.dispatchEvent(event);
    await settle();
    document.body.removeEventListener("keydown", (e) => seen.push((e as KeyboardEvent).key));
    expect(event.defaultPrevented).toBe(false);
    expect(seen).toContain("Escape");
    expect(sheets()).toHaveLength(0);
  });

  it("marks no activeKey row inside popup cascade panels", async () => {
    // MUT:popup-active-key-gated — activeKey is a sidebar-variant prop: the
    // popup variant leaves the matching row unmarked in its cascade panel.
    window.innerWidth = 1024;
    const picked: string[] = [];
    const { container } = mountCascade(picked, [
      { key: "locale", label: "Language", children: [{ key: "en", label: "English" }] },
    ], { props: { variant: "popup", activeKey: "en", anchorRef: { getBoundingClientRect: () => new DOMRect(10, 10, 10, 10), contains: () => false } } });
    await settle();
    rowByLabel("Language")!.click();
    await settle();
    expect(popouts()).toHaveLength(2);
    const en = Array.from(popouts()[1].querySelectorAll(".hk-menu-row")).find((r) =>
      r.textContent?.includes("English"),
    ) as HTMLButtonElement;
    expect(en.hasAttribute("data-active")).toBe(false);
  });

  it("replaces the open sub-level sheet when a sibling branch inside the first sheet is activated", async () => {
    // MUT:sidebar-cascade-mobile-sublevel-replace — a branch row INSIDE the
    // first sheet swaps the second sheet to that branch instead of stacking a
    // third.
    window.innerWidth = 390;
    const picked: string[] = [];
    const { container } = mountCascade(picked, [
      {
        key: "outer",
        label: "Outer",
        children: [
          { key: "a", label: "Branch A", children: [{ key: "a-leaf", label: "A Leaf" }] },
          { key: "b", label: "Branch B", children: [{ key: "b-leaf", label: "B Leaf" }] },
        ],
      },
    ]);
    await settle();
    branchRow(container, "Outer").click();
    await settle();
    const rowOf = (sheet: HTMLElement, label: string) =>
      Array.from(sheet.querySelectorAll(".hk-menu-row")).find((r) =>
        r.textContent?.includes(label),
      ) as HTMLButtonElement;
    rowOf(sheets()[0], "Branch A").click();
    await settle();
    expect(sheets()).toHaveLength(2);
    expect(sheets()[1].getAttribute("aria-label")).toBe("Branch A");

    rowOf(sheets()[0], "Branch B").click();
    await settle();
    expect(sheets()).toHaveLength(2);
    expect(sheets()[1].getAttribute("aria-label")).toBe("Branch B");
    expect(sheets()[1].textContent).toContain("B Leaf");
    expect(sheets()[1].textContent).not.toContain("A Leaf");
  });

});

describe("HkMenu sidebar defaultExpandGroups", () => {
  /** Two INDEPENDENT groups, no active row anywhere — the shape where
   *  accordion mode keeps everything closed and table-of-contents mode
   *  must open everything. */
  const groupedItems: HkMenuItem[] = [
    { key: "g1", label: "Group One", children: [{ key: "g1-a", label: "One A" }] },
    { key: "g2", label: "Group Two", children: [{ key: "g2-a", label: "Two A" }] },
  ];

  function mountSidebar(
    items: HkMenuItem[],
    props: Record<string, unknown> = {},
  ): HTMLElement {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () => h(HkMenu, { variant: "sidebar", open: true, items, ...props }),
    });
    mounts.push(app);
    app.mount(container);
    return container;
  }

  const toggleOf = (root: HTMLElement, label: string): HTMLButtonElement =>
    Array.from(root.querySelectorAll(".hk-menu-sidebar-group-toggle")).find(
      (r) => r.textContent?.includes(label),
    ) as HTMLButtonElement;

  it("keeps the accordion default when the prop is absent (additive no-op)", () => {
    // Pinned at the DOM level: with no prop the group carries no open
    // marker and its children stay unrendered — every existing consumer
    // (drawer account menus, nav sidebars) is untouched.
    const root = mountSidebar(groupedItems);
    expect(root.textContent).not.toContain("One A");
    expect(root.textContent).not.toContain("Two A");
    expect(root.querySelector(".hk-menu-sidebar-group[data-open]")).toBeNull();
  });

  it("renders every group expanded at mount, active row or not", () => {
    const root = mountSidebar(groupedItems, { defaultExpandGroups: true });
    expect(root.textContent).toContain("One A");
    expect(root.textContent).toContain("Two A");
    expect(root.querySelectorAll(".hk-menu-sidebar-group[data-open]")).toHaveLength(2);
    // The toggle rows' a11y state agrees with the rendered children.
    for (const toggle of root.querySelectorAll(".hk-menu-sidebar-group-toggle")) {
      expect(toggle.getAttribute("aria-expanded")).toBe("true");
    }
  });

  it("a user collapse sticks across navigation — no auto-resurrection", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const activeKey = ref("none");
    const app = createApp({
      render: () =>
        h(HkMenu, {
          variant: "sidebar",
          open: true,
          items: groupedItems,
          activeKey: activeKey.value,
          defaultExpandGroups: true,
        }),
    });
    mounts.push(app);
    app.mount(container);
    await settle();

    // First toggle COLLAPSES (open is the default state here).
    toggleOf(container, "Group One").click();
    await settle();
    expect(container.textContent).not.toContain("One A");
    // The sibling keeps its default-open state.
    expect(container.textContent).toContain("Two A");

    // Navigating INTO the collapsed group must not resurrect it: the
    // user's collapse is the user's word (the auto-expand watch fires on
    // activeKey changes and must stay inert in this mode).
    activeKey.value = "g1-a";
    await settle();
    expect(container.textContent).not.toContain("One A");

    // Re-expanding works, lands the active row, and stays open.
    toggleOf(container, "Group One").click();
    await settle();
    expect(container.textContent).toContain("One A");
    const active = container.querySelector(".hk-menu-sidebar-row[data-active]");
    expect(active?.textContent).toContain("One A");
  });

  it("collapsing one group never touches its siblings' default-open state", async () => {
    const root = mountSidebar(groupedItems, { defaultExpandGroups: true });
    await settle();
    toggleOf(root, "Group Two").click();
    await settle();
    expect(root.textContent).toContain("One A");
    expect(root.textContent).not.toContain("Two A");
    expect(toggleOf(root, "Group One").getAttribute("aria-expanded")).toBe("true");
  });

  it("expands nested groups too, and a parent round-trip restores the still-open inner group", async () => {
    const root = mountSidebar(
      [
        {
          key: "outer",
          label: "Outer",
          children: [
            {
              key: "inner",
              label: "Inner",
              children: [{ key: "leaf", label: "Deep Leaf" }],
            },
          ],
        },
      ],
      { defaultExpandGroups: true },
    );
    await settle();

    // Both levels render expanded at mount (depth > 1 included).
    expect(root.textContent).toContain("Deep Leaf");
    expect(root.querySelectorAll(".hk-menu-sidebar-group[data-open]")).toHaveLength(2);

    // Collapse the parent: the whole subtree unmounts…
    toggleOf(root, "Outer").click();
    await settle();
    expect(root.textContent).not.toContain("Deep Leaf");
    expect(root.querySelectorAll(".hk-menu-sidebar-group[data-open]")).toHaveLength(0);

    // …and re-expanding restores the inner group still open — its state
    // lived in the key sets, so no re-toggle of "Inner" is needed.
    toggleOf(root, "Outer").click();
    await settle();
    expect(root.textContent).toContain("Deep Leaf");
    expect(root.querySelectorAll(".hk-menu-sidebar-group[data-open]")).toHaveLength(2);
  });
});

describe("HkMenu sidebar nested-group indent", () => {
  // The docs-shell shape: layer → group → page. Before the shared depth
  // grammar reached group toggles, the middle group's toggle row sat at
  // the root group's exact left edge — the tree READ as two levels.
  const tree: HkMenuItem[] = [
    {
      key: "components",
      label: "Components",
      children: [
        {
          key: "buttons",
          label: "Buttons",
          children: [{ key: "button", label: "Button" }],
        },
      ],
    },
  ];

  function mountIndentedSidebar(items: HkMenuItem[]): HTMLElement {
    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () =>
        h(HkMenu, { variant: "sidebar", open: true, items, defaultExpandGroups: true }),
    });
    mounts.push(app);
    app.mount(container);
    return container;
  }

  it("indents a nested group toggle with the same depth grammar as leaf rows", () => {
    // happy-dom silently drops style values bearing var(), so the inline
    // `padding-left: calc(var(--space-12, 12px) + Npx)` never lands in
    // this DOM — the pin rides the property SETTER instead: record every
    // paddingLeft assignment with its receiving style object, then match
    // by identity to the row it belongs to. A wiring removal (the toggle's
    // style binding deleted, the shared formula bypassed) silences the
    // nested toggle's entry and this test goes red.
    // MUT:sidebar-indent-toggle-style (deleting the toggle's
    // style={sidebarDepthStyle(depth)} binding leaves writesOn(nestedToggle)
    // empty and the nested-toggle assertion below goes red — witnessed by
    // M-wiring in the PR's mutation evidence and reproduced by two
    // independent reviewers).
    const writes: { style: CSSStyleDeclaration; value: string }[] = [];
    const spy = vi.spyOn(CSSStyleDeclaration.prototype, "paddingLeft", "set")
      .mockImplementation(function (this: CSSStyleDeclaration, value: string) {
        writes.push({ style: this, value });
      });
    try {
      const root = mountIndentedSidebar(tree);

      const toggles = Array.from(
        root.querySelectorAll(".hk-menu-sidebar-group-toggle"),
      ) as HTMLButtonElement[];
      expect(toggles).toHaveLength(2); // root group + the nested one, document order
      const [rootToggle, nestedToggle] = toggles;
      const leaf = Array.from(root.querySelectorAll(".hk-menu-sidebar-row")).find(
        (r) =>
          !r.classList.contains("hk-menu-sidebar-group-toggle") &&
          r.textContent?.includes("Button"),
      ) as HTMLButtonElement;

      const writesOn = (row: HTMLElement): string[] =>
        writes.filter((w) => w.style === row.style).map((w) => w.value);

      // The root toggle keeps the grammar's own padding — no depth marker,
      // no indent write at all.
      expect(rootToggle.getAttribute("data-depth")).toBeNull();
      expect(writesOn(rootToggle)).toEqual([]);

      // The nested toggle carries the SAME one-step shift a depth-1 leaf
      // row gets — shared formula, not a coincidental equal value.
      expect(nestedToggle.getAttribute("data-depth")).toBe("1");
      expect(writesOn(nestedToggle)).toEqual(["calc(var(--space-12, 12px) + 16px)"]);

      // The leaf two levels down: two steps, same grammar.
      expect(leaf.getAttribute("data-depth")).toBe("2");
      expect(writesOn(leaf)).toEqual(["calc(var(--space-12, 12px) + 32px)"]);
    } finally {
      spy.mockRestore();
    }
  });
});

describe("HkMenu close linger (leave-transition window)", () => {
  it("keeps the panel tree mounted briefly after close, then unmounts", async () => {
    const openRef = ref(true);
    mountMenu(openRef, items);
    await settle();
    expect(popouts()).toHaveLength(1);

    openRef.value = false;
    // nextTick only: no rAF may run before the assertion, so the
    // mid-leave presence check is deterministic (happy-dom completes
    // Vue's CSS-less leave fallback on a later animation frame).
    await nextTick();
    // Still rendering — the popout is mid pop-out leave (its HkSelectPanel
    // stays mounted through the leave window). A synchronous unmount here
    // would kill the close animation (the pre-linger regression).
    expect(popouts().length).toBeGreaterThanOrEqual(1);

    // The leave (and the linger window behind it) settles for real.
    await until(() => popouts().length === 0, 800);
    expect(popouts()).toHaveLength(0);
  });

  it("reopening resets the cascade instead of showing stale sub-levels", async () => {
    const openRef = ref(true);
    mountMenu(openRef, items);
    await settle();

    // Open the Language cascade → two popouts.
    rowByLabel("Language")!.click();
    await settle();
    expect(popouts().length).toBe(2);

    // Close and reopen within the linger window.
    openRef.value = false;
    await settle();
    openRef.value = true;
    await settle();
    // Fresh menu: only the root level, the stale sub-level is gone.
    expect(popouts().length).toBe(1);
  });

  it("closing a desktop sub-panel animates it shut instead of unmounting instantly", async () => {
    const openRef = ref(true);
    mountMenu(openRef, items);
    await settle();

    rowByLabel("Language")!.click();
    await settle();
    expect(popouts().length).toBe(2);

    // Escape on the sub-panel closes just that level — deferred: the
    // panel keeps rendering (mid-leave) right after the request.
    // nextTick only (deterministic mid-leave window, no rAF yet).
    const sub = popouts()[1];
    sub.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await nextTick();
    expect(popouts().length).toBe(2); // still mounted, animating shut

    // After the leave window the level is swept for real.
    await until(() => popouts().length === 1, 800);
    expect(popouts().length).toBe(1);
  });
});

describe("HkMenu cascade against an app-chrome band", () => {
  it("opens a right-start cascade on the side the band leaves room for", async () => {
    // An 850px right-docked band on a 1200px window leaves the popup
    // frame 0..350. The anchor's right edge sits at 130: the RAW window
    // would host the 224px cascade beside it (130 + 6 + 224 = 360 ≤
    // 1184), but the frame's gutter line is 350 - 16 = 334 — so the
    // cascade flips to the anchor's left, pinned at the frame's leading
    // gutter instead of the window's.
    const rect = (x: number, y: number, w: number, h: number): DOMRect =>
      ({ x, y, width: w, height: h, top: y, left: x, right: x + w, bottom: y + h, toJSON: () => ({}) }) as DOMRect;

    window.innerWidth = 1200;
    const openRef = ref(false);
    const first = mountMenu(openRef, items, {}, { props: { placement: "right-start" } });
    vi.spyOn(first.anchor, "getBoundingClientRect").mockReturnValue(rect(50, 100, 80, 40));
    openRef.value = true;
    await settle();
    expect(popoutHosts()[0].style.left).toBe("136px"); // r.right + gap
    first.unmount();

    configurePopupInsets({ right: 850 });
    const openRef2 = ref(false);
    const second = mountMenu(openRef2, items, {}, { props: { placement: "right-start" } });
    vi.spyOn(second.anchor, "getBoundingClientRect").mockReturnValue(rect(50, 100, 80, 40));
    openRef2.value = true;
    await settle();
    expect(popoutHosts()[0]?.style.left).toBe("16px"); // frame.x + gutter
    second.unmount();

    // A LEFT band pins the flipped cascade at the frame's leading edge —
    // max(frame.x + pad, …), not max(pad, …): a swapped origin would land
    // this at 820 (16 would fail the frame's own leading gutter).
    configurePopupInsets({ left: 1000 });
    const openRef3 = ref(false);
    const third = mountMenu(openRef3, items, {}, { props: { placement: "right-start" } });
    vi.spyOn(third.anchor, "getBoundingClientRect").mockReturnValue(rect(1050, 100, 80, 40));
    openRef3.value = true;
    await settle();
    expect(popoutHosts()[0]?.style.left).toBe("1016px"); // frame.x + gutter
  });
  it("hangs a flipped right-start cascade at the trigger's edge — measured width, not the estimate", async () => {
    // 2026-11-25 user report: on a right-edge trigger the flipped language
    // popup sat far from its button — the flip subtracted the bare 224px
    // CASCADE_PANEL_W guess while the real panel is ~175px, so the panel's
    // right edge landed (224 − real) px short of the trigger. The flip now
    // subtracts the panel's MEASURED width (estimate only until the panel
    // has laid out; HkSelectPanel's settle reposition corrects the first
    // pass), so the gap between the panel and the trigger is exactly the
    // anchor offset.
    // MUT:hk1562-m1 — reverting `measuredCascadeWidth` to a constant 0
    // turns the measured assertion below red (`1118px` ≠ `1167px`) while
    // the estimate assertion stays green; R3 evidence, PR #1562.
    const rect = (x: number, y: number, w: number, h: number): DOMRect =>
      ({ x, y, width: w, height: h, top: y, left: x, right: x + w, bottom: y + h, toJSON: () => ({}) }) as DOMRect;

    window.innerWidth = 1440;
    const openRef = ref(false);
    const m = mountMenu(openRef, items, {}, { props: { placement: "right-start", offset: 6 } });
    // Trigger at the header's right edge: nothing fits to its right, so
    // the cascade flips left.
    vi.spyOn(m.anchor, "getBoundingClientRect").mockReturnValue(rect(1348, 8, 32, 32));
    openRef.value = true;
    await settle();
    // First pass, no layout yet: the estimate fallback (offsetWidth 0 in
    // happy-dom) pins the historical estimate math — 1348 − 6 − 224.
    expect(popoutHosts()[0].style.left).toBe("1118px");

    // The panel lays out at its real width; the settle reposition
    // (window resize is one of its reposition triggers) re-reads the
    // anchor, which now measures the panel instead of guessing.
    const host = popoutHosts()[0];
    Object.defineProperty(host, "offsetWidth", { configurable: true, value: 175 });
    window.dispatchEvent(new Event("resize"));
    await settle();
    // 1348 − 6 − 175 = 1167 → the panel's RIGHT edge (1167 + 175 = 1342)
    // sits exactly the 6px offset from the trigger's left edge (1348).
    expect(host.style.left).toBe("1167px");
    Object.defineProperty(host, "offsetWidth", { configurable: true, value: 0 });
  });
  it("animates the group body open and closed (WAAPI height fold)", async () => {
    // happy-dom has no WAAPI and reports scrollHeight 0; stub both so the
    // disclosure hooks take their animated path and we can inspect the
    // keyframes they build.
    const frames: Keyframe[][] = [];
    const stubbed = vi.fn((keyframes: Keyframe[]) => {
      frames.push(keyframes);
      // Type the stub as the zero-arg slice it really implements, so the
      // single cast below is a structural subset (legal without
      // double-casting) and the onfinish call site stays zero-arg.
      const animation: { onfinish: (() => void) | null; cancel: () => void } = {
        onfinish: null,
        cancel: vi.fn(() => {}),
      };
      // Fire the finish callback on the next macrotask so the Transition
      // settles exactly like a real browser completing the fold.
      setTimeout(() => animation.onfinish?.(), 0);
      return animation as Animation;
    });
    Object.defineProperty(HTMLElement.prototype, "animate", {
      configurable: true,
      value: stubbed,
    });
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get: () => 120,
    });

    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () =>
        h(HkMenu, {
          variant: "sidebar",
          open: true,
          items: [
            {
              key: "system",
              label: "System",
              children: [{ key: "general", label: "General" }],
            },
          ],
        }),
    });
    mounts.push(app);
    app.mount(container);
    await settle();

    const toggle = container.querySelector(
      ".hk-menu-sidebar-group-toggle",
    ) as HTMLButtonElement;
    toggle.click();
    await settle();

    expect(stubbed, "opening folds the body with a height tween").toHaveBeenCalled();
    expect(frames[0]?.[0]).toEqual({ height: "0px" });
    expect(frames[0]?.[1]).toEqual({ height: "120px" });

    toggle.click();
    await settle();
    expect(stubbed.mock.calls.length, "closing folds it back").toBeGreaterThan(1);
    expect(frames.at(-1)?.[1]).toEqual({ height: "0px" });

    // Restore the environment for the other tests in this file.
    delete (HTMLElement.prototype as { animate?: unknown }).animate;
    delete (HTMLElement.prototype as { scrollHeight?: unknown }).scrollHeight;
  });

  it("skips the fold animation under the global animation switch", async () => {
    const stubbed = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "animate", {
      configurable: true,
      value: stubbed,
    });
    document.documentElement.setAttribute("data-css-animations", "0");

    const container = document.createElement("div");
    document.body.appendChild(container);
    containers.push(container);
    const app = createApp({
      render: () =>
        h(HkMenu, {
          variant: "sidebar",
          open: true,
          items: [
            { key: "system", label: "System", children: [{ key: "general", label: "General" }] },
          ],
        }),
    });
    mounts.push(app);
    app.mount(container);
    await settle();

    (container.querySelector(".hk-menu-sidebar-group-toggle") as HTMLButtonElement).click();
    await settle();

    expect(stubbed, "the veto makes the fold instant").not.toHaveBeenCalled();
    document.documentElement.removeAttribute("data-css-animations");
    delete (HTMLElement.prototype as { animate?: unknown }).animate;
  });

});
