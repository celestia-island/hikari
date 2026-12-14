import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";
import { readFileSync } from "node:fs";
import { compile } from "sass";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import HkSelectionGrid, { type SelectionGridItem } from "./HkSelectionGrid";

/**
 * HkSelectionGrid contract tests:
 * - single mode keys the lit state off `selectedId` and lights exactly one card
 * - multi mode keys it off `selectedIds` membership and lights every listed id
 * - multi mode never lets `selectedId` leak through (the two selectors stay
 *   independent, so a stale single id cannot double-light a card)
 * - `select` fires for already-selected cards too — the consumer owns the
 *   toggle, the grid only reports the click
 * - the optional `hint` renders under the grid and is absent when unset
 * - `minItemWidth` flips the grid into adaptive floor mode: `data-fluid` +
 *   the floor as a CSS var, and NO `data-cols` hook (the narrow-viewport
 *   overrides key off data-cols and must not fight the fluid template)
 * - without `minItemWidth` the fixed `columns` contract is unchanged
 * - `selectedEdge` REPLACES the selected frame with its accent tab
 *   (stylesheet contract below): the base variant keeps the even 2px
 *   frame, while an edge card keeps its resting hairline border and paints
 *   no primary line — the tab is the signal (user direction 2026-12-13;
 *   the 2026-11-17 report that a flush bar merged into one fattened
 *   leading edge is why the tab is a detached pill)
 *
 * House style: raw createApp mounts on a shared container list torn down
 * after each case; DOM assertions via document queries.
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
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

const ITEMS: SelectionGridItem[] = [
  { id: "text", title: "Text" },
  { id: "vision", title: "Vision" },
  { id: "gen", title: "Generation" },
];

function cards(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(".hk-selection-grid-item"));
}

function litIds(container: HTMLElement) {
  return cards(container)
    .filter((el) => el.hasAttribute("data-selected"))
    .map((el) => el.querySelector(".hk-selection-grid-name")?.textContent);
}

describe("HkSelectionGrid single mode", () => {
  it("lights only the card matching selectedId", () => {
    const container = mount(h(HkSelectionGrid, { items: ITEMS, selectedId: "vision" }));
    expect(litIds(container)).toEqual(["Vision"]);
  });

  it("lights nothing when selectedId is undefined", () => {
    const container = mount(h(HkSelectionGrid, { items: ITEMS }));
    expect(litIds(container)).toEqual([]);
  });

  it("ignores selectedIds unless multi is on", () => {
    const container = mount(
      h(HkSelectionGrid, { items: ITEMS, selectedIds: ["text", "gen"], selectedId: "vision" }),
    );
    expect(litIds(container)).toEqual(["Vision"]);
  });
});

describe("HkSelectionGrid multi mode", () => {
  it("lights every id listed in selectedIds", () => {
    const container = mount(
      h(HkSelectionGrid, { items: ITEMS, multi: true, selectedIds: ["text", "gen"] }),
    );
    expect(litIds(container)).toEqual(["Text", "Generation"]);
  });

  it("lights nothing when selectedIds is empty", () => {
    const container = mount(h(HkSelectionGrid, { items: ITEMS, multi: true }));
    expect(litIds(container)).toEqual([]);
  });

  it("does not read selectedId while multi is on", () => {
    const container = mount(
      h(HkSelectionGrid, { items: ITEMS, multi: true, selectedIds: ["gen"], selectedId: "text" }),
    );
    expect(litIds(container)).toEqual(["Generation"]);
  });

  it("emits select for an already-selected card so the consumer can toggle it off", () => {
    const seen: string[] = [];
    const container = mount(
      h(HkSelectionGrid, {
        items: ITEMS,
        multi: true,
        selectedIds: ["vision"],
        onSelect: (item: SelectionGridItem) => seen.push(item.id),
      }),
    );
    cards(container)[1]!.click();
    expect(seen).toEqual(["vision"]);
  });
});

describe("HkSelectionGrid hint", () => {
  it("renders the hint line under the grid when provided", () => {
    const container = mount(h(HkSelectionGrid, { items: ITEMS, hint: "Pick one or more" }));
    const hint = container.querySelector(".hk-selection-grid-hint");
    expect(hint?.textContent).toBe("Pick one or more");
  });

  it("renders no hint node when the prop is unset", () => {
    const container = mount(h(HkSelectionGrid, { items: ITEMS }));
    expect(container.querySelector(".hk-selection-grid-hint")).toBeNull();
  });
});

describe("HkSelectionGrid adaptive floor mode (minItemWidth)", () => {
  function gridEl(container: HTMLElement) {
    return container.querySelector<HTMLElement>(".hk-selection-grid-grid")!;
  }

  it("switches the grid to fluid mode and publishes the floor as a CSS var", () => {
    const container = mount(h(HkSelectionGrid, { items: ITEMS, minItemWidth: 240 }));
    const grid = gridEl(container);
    expect(grid.hasAttribute("data-fluid")).toBe(true);
    expect(grid.style.getPropertyValue("--hk-selection-grid-item-min")).toBe("240px");
  });

  it("owns the track template: no data-cols hook the narrow overrides could flip", () => {
    const container = mount(
      h(HkSelectionGrid, { items: ITEMS, minItemWidth: 240, columns: 4 }),
    );
    const grid = gridEl(container);
    expect(grid.hasAttribute("data-cols")).toBe(false);
  });

  it("stays in fixed-columns mode when minItemWidth is unset", () => {
    const container = mount(h(HkSelectionGrid, { items: ITEMS, columns: 3 }));
    const grid = gridEl(container);
    expect(grid.hasAttribute("data-fluid")).toBe(false);
    expect(grid.getAttribute("data-cols")).toBe("3");
    expect(grid.style.getPropertyValue("--hk-selection-grid-item-min")).toBe("");
  });

  it("renders every item in fluid mode like in fixed mode", () => {
    const container = mount(h(HkSelectionGrid, { items: ITEMS, minItemWidth: 240 }));
    expect(cards(container).length).toBe(ITEMS.length);
  });

  it("ignores floors that cannot form a track minimum (0 / negative / NaN)", () => {
    for (const bad of [0, -240, Number.NaN]) {
      const container = mount(
        h(HkSelectionGrid, { items: ITEMS, minItemWidth: bad, columns: 3 }),
      );
      const grid = gridEl(container);
      expect(grid.hasAttribute("data-fluid")).toBe(false);
      expect(grid.getAttribute("data-cols")).toBe("3");
    }
  });

describe("HkSelectionGrid list layout, actions and edge", () => {
  it("marks the root with the layout and edge hooks", () => {
    const container = mount(
      h(HkSelectionGrid, { items: ITEMS, layout: "list", selectedEdge: true }),
    );
    const root = container.querySelector(".hk-selection-grid")!;
    expect(root.getAttribute("data-layout")).toBe("list");
    expect(root.hasAttribute("data-edge")).toBe(true);
  });

  it("defaults to the grid layout with no edge", () => {
    const container = mount(h(HkSelectionGrid, { items: ITEMS }));
    const root = container.querySelector(".hk-selection-grid")!;
    expect(root.getAttribute("data-layout")).toBe("grid");
    expect(root.hasAttribute("data-edge")).toBe(false);
  });

  it("renders per-item trailing actions as labelled icon buttons", () => {
    const items: SelectionGridItem[] = [
      { id: "a", title: "A", actions: [{ id: "rm", label: "Remove" }] },
      { id: "b", title: "B" },
    ];
    const container = mount(h(HkSelectionGrid, { items }));
    const buttons = container.querySelectorAll(".hk-selection-grid-action");
    expect(buttons.length).toBe(1);
    expect(buttons[0].getAttribute("title")).toBe("Remove");
    expect(buttons[0].getAttribute("aria-label")).toBe("Remove");
    // Only the item that declared actions renders the actions cell.
    const rows = cards(container);
    expect(rows[0].querySelector(".hk-selection-grid-actions")).not.toBeNull();
    expect(rows[1].querySelector(".hk-selection-grid-actions")).toBeNull();
  });

  it("emits action without selecting the item (propagation stopped)", () => {
    const seen: Array<[string, string]> = [];
    const items: SelectionGridItem[] = [
      { id: "a", title: "A", actions: [{ id: "rm", label: "Remove" }] },
    ];
    const container = mount(
      h(HkSelectionGrid, {
        items,
        onSelect: (item: SelectionGridItem) => seen.push(["select", item.id]),
        onAction: (item: SelectionGridItem, action: { id: string }) =>
          seen.push(["action", `${item.id}:${action.id}`]),
      }),
    );
    (container.querySelector(".hk-selection-grid-action") as HTMLElement).click();
    expect(seen).toEqual([["action", "a:rm"]]);
  });

  it("suppresses the action emit when the action is disabled", () => {
    const seen: string[] = [];
    const items: SelectionGridItem[] = [
      { id: "a", title: "A", actions: [{ id: "rm", label: "Remove", disabled: true }] },
    ];
    const container = mount(
      h(HkSelectionGrid, {
        items,
        onAction: () => seen.push("action"),
      }),
    );
    const btn = container.querySelector(".hk-selection-grid-action") as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    btn.click();
    expect(seen).toEqual([]);
  });
});
});

describe("HkSelectionGrid selected-edge stylesheet contract", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const css = compile(resolve(here, "HkSelectionGrid.scss"), { style: "expanded" }).css;

  // ── A dependency-free CSS reader ──────────────────────────────────────
  // Text scraping cannot answer the questions these contracts ask (which
  // RULE wins the cascade, whether a SHORTHAND set a width, whether a
  // later rule overrides the base one), so the compiled sheet is walked
  // into rules + declarations in DOCUMENT order. Quotes, comments and
  // parentheses are tracked while scanning, so a comma inside `var(...)`
  // or `color-mix(...)` never splits a value.

  interface CssRule {
    selector: string;
    declarations: Array<[string, string]>;
  }

  /** Split a declaration list on `;` outside quotes/parentheses. */
  function splitDeclarations(body: string): Array<[string, string]> {
    const out: Array<[string, string]> = [];
    let current = "";
    let quote = "";
    let depth = 0;
    for (let i = 0; i < body.length; i += 1) {
      const ch = body[i];
      if (ch === "/" && body[i + 1] === "*") {
        const end = body.indexOf("*/", i + 2);
        i = end < 0 ? body.length : end + 2;
        continue;
      }
      if (quote) {
        current += ch;
        if (ch === "\\") {
          current += body[i + 1] ?? "";
          i += 1;
        } else if (ch === quote) {
          quote = "";
        }
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        current += ch;
        continue;
      }
      if (ch === "(") depth += 1;
      if (ch === ")") depth -= 1;
      if (ch === ";" && depth === 0) {
        const at = current.indexOf(":");
        if (at > 0) {
          out.push([
            current.slice(0, at).trim().toLowerCase(),
            current.slice(at + 1).trim(),
          ]);
        }
        current = "";
        continue;
      }
      current += ch;
    }
    const at = current.indexOf(":");
    if (at > 0) {
      out.push([current.slice(0, at).trim().toLowerCase(), current.slice(at + 1).trim()]);
    }
    return out;
  }

  /** Every style rule in the sheet, in document order (at-rule bodies are
   *  walked too, so a media override is graded like any other rule). */
  function parseRules(source: string): CssRule[] {
    const rules: CssRule[] = [];
    let i = 0;
    while (i < source.length) {
      if (/\s/.test(source[i])) {
        i += 1;
        continue;
      }
      if (source[i] === "/" && source[i + 1] === "*") {
        const end = source.indexOf("*/", i + 2);
        i = end < 0 ? source.length : end + 2;
        continue;
      }
      // Prelude: up to the `{` that opens this block — or up to a `;`, which
      // means this is a statement at-rule (`@charset "UTF-8";` opens the
      // sheet) and has no body to read.
      let j = i;
      let quote = "";
      let paren = 0;
      let statement = false;
      while (j < source.length) {
        const ch = source[j];
        if (quote) {
          if (ch === "\\") j += 1;
          else if (ch === quote) quote = "";
          j += 1;
          continue;
        }
        // Comments are skipped HERE too: prose like "the item's leading
        // side" is an apostrophe to a naive scanner, which then swallows the
        // rest of the sheet as a string.
        if (ch === "/" && source[j + 1] === "*") {
          const end = source.indexOf("*/", j + 2);
          j = end < 0 ? source.length : end + 2;
          continue;
        }
        if (ch === '"' || ch === "'") {
          quote = ch;
          j += 1;
          continue;
        }
        if (ch === "(") paren += 1;
        else if (ch === ")") paren -= 1;
        else if (ch === "{" && paren === 0) break;
        else if (ch === ";" && paren === 0) {
          statement = true;
          break;
        } else if (ch === "}" && paren === 0) {
          j += 1;
          statement = true;
          break;
        }
        j += 1;
      }
      if (j >= source.length) break;
      if (statement) {
        i = j + 1;
        continue;
      }
      const prelude = source.slice(i, j).trim();
      // Body: balanced braces.
      let k = j + 1;
      let depth = 1;
      let bodyQuote = "";
      let bodyParen = 0;
      while (k < source.length && depth > 0) {
        const ch = source[k];
        if (ch === "/" && source[k + 1] === "*") {
          const end = source.indexOf("*/", k + 2);
          k = end < 0 ? source.length : end + 2;
          continue;
        }
        if (bodyQuote) {
          if (ch === "\\") k += 1;
          else if (ch === bodyQuote) bodyQuote = "";
          k += 1;
          continue;
        }
        if (ch === '"' || ch === "'") {
          bodyQuote = ch;
          k += 1;
          continue;
        }
        if (ch === "(") bodyParen += 1;
        else if (ch === ")") bodyParen -= 1;
        else if (ch === "{" && bodyParen === 0) depth += 1;
        else if (ch === "}" && bodyParen === 0) depth -= 1;
        if (depth === 0) break;
        k += 1;
      }
      const body = source.slice(j + 1, k);
      if (prelude.startsWith("@")) {
        rules.push(...parseRules(body));
      } else if (prelude) {
        rules.push({ selector: prelude, declarations: splitDeclarations(body) });
      }
      i = k + 1;
    }
    return rules;
  }

  const rules = parseRules(css);

  /** The declarations that apply to an exact selector, in cascade order. */
  function declarationsFor(selector: string): Array<[string, string]> {
    return rules
      .filter((r) => r.selector.split(",").some((one) => one.trim() === selector))
      .flatMap((r) => r.declarations);
  }

  /** Property → the LAST value declared for it (what the cascade uses). */
  function computedFor(selector: string): Map<string, string> {
    const map = new Map<string, string>();
    for (const [prop, value] of declarationsFor(selector)) map.set(prop, value);
    return map;
  }

  /** Split a comma-separated CSS value into layers, ignoring commas nested
   *  inside a function (`color-mix(in srgb, …)`, `var(--x, …)`). */
  function splitLayers(value: string): string[] {
    const layers: string[] = [];
    let current = "";
    let depth = 0;
    for (const ch of value) {
      if (ch === "(") depth += 1;
      if (ch === ")") depth -= 1;
      if (ch === "," && depth === 0) {
        layers.push(current.trim());
        current = "";
        continue;
      }
      current += ch;
    }
    if (current.trim()) layers.push(current.trim());
    return layers;
  }

  /** An element is a SELECTED card when it carries EITHER selection token:
   *  the component emits `data-selected` and `aria-selected` on the SAME
   *  element (HkSelectionGrid.tsx), so a frame rule may legally key on
   *  either — and a reviewer's frame rule keyed on aria alone slipped past
   *  a data-selected-only scan while painting the real border. */
  const selectedTouch = /\[(data-selected|aria-selected)(?![a-z-])/i;

  /** Frame-ink declarations a selected card must not get on the edge
   *  variant, with the human name used in the failure message. `outline`
   *  is included: it paints a box around (or, with a negative offset, over)
   *  the border box exactly like a frame — this sheet's own focus ring is
   *  `outline: 2px solid primary`, so the channel is proven live. The legal
   *  focus rule never carries the `data-selected` token, so listing outline
   *  here cannot false-red it. */
  const FRAME_INK: Array<[RegExp, string]> = [
    [/(^|-)box-shadow$/, "box-shadow"],
    [/^border(-(color|top|right|bottom|left|inline|block))?$/, "border"],
    [/^outline(-(color|width|style|offset))?$/, "outline"],
  ];

  // FALSE REDS ARE THE INTENDED FAILURE MODE. These pins are source-level
  // allowlists, so a legitimate edit can trip one — tinting a border
  // (`border-inline-color`), adding a corner radius longhand, a gradient
  // icon inside the item, moving the inset to a wider token, a second
  // pseudo-element — INCLUDING one declared on the base or edge class,
  // which paints on selected items too; removing the selected ring outright
  // (`box-shadow: none`, at any specificity); and vendor-prefixed
  // `box-shadow` aliases. Each fails LOUDLY and names the property/rule;
  // the fix is to update this contract in the same commit as the design
  // change, not to loosen the pin. A silent green is the failure this file
  // exists to prevent. The shadow set is value-level and rule-agnostic: a
  // scoped rule reusing one of the four canonical values exactly is allowed
  // (it paints the same thing); any other text is red.
  const TAB = ".hk-selection-grid[data-edge] .hk-selection-grid-item[data-selected]::before";
  const ITEM = ".hk-selection-grid-item";
  const SELECTED = ".hk-selection-grid-item[data-selected]";
  // Variant-scoped selected rules: the base FRAME lives on the :not form,
  // the edge override on the data-edge form — the bare SELECTED compound no
  // longer carries border/shadow declarations at all.
  const BASE = ".hk-selection-grid:not([data-edge]) .hk-selection-grid-item[data-selected]";
  const EDGE = ".hk-selection-grid[data-edge] .hk-selection-grid-item[data-selected]";

  /** Rules whose selector list can match an element carrying `token`
   *  (`data-selected` here), in document order.
   *
   *  A source-level pin has to look at EVERY rule that can match the element,
   *  not just the one canonical spelling — otherwise a higher-specificity
   *  descendant selector or a `::after` clone overrides the canonical rule in
   *  the browser while this file stays green. Matching is therefore on the
   *  ATTRIBUTE TOKEN, not the whole compound: `:is([data-selected])`,
   *  `[data-selected="true"]`, `[data-selected] .child` and the plain form
   *  all carry it, and all of them can restyle a selected item. */
  function rulesTouching(token: string): CssRule[] {
    // `i` + a lowercased subject: HTML attribute NAMES are ASCII
    // case-insensitive, so `[Data-Selected]` styles the same element.
    const needle = new RegExp(`\\[${token}(?![a-z-])`, "i");
    return rules.filter((r) =>
      r.selector.split(",").some((one) => needle.test(one.toLowerCase())),
    );
  }

  /** Rules that name the component's item at all (any state). */
  function rulesNaming(needle: string): CssRule[] {
    return rules.filter((r) =>
      r.selector.split(",").some((one) => one.includes(needle)),
    );
  }

  /** Normalized form of one compound selector: lowercased (HTML/CSS
   *  keywords here are ASCII case-insensitive) and with the CSS2 spelling
   *  `:before` folded into `::before` (the same pseudo-element — the
   *  single-colon form is legacy syntax, not a case variant). Both sides of
   *  a comparison go through this, so the folding is consistent. */
  function normalized(selector: string): string {
    return selector
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim()
      .replace(/(^|[^:]):(before|after)\b/g, "$1::$2");
  }

  it("detaches the accent tab inside the border box", () => {
    // Flush (`0`), the bar merged with the then-present 1px border + 1px
    // inset ring into one unbroken primary slab on the leading edge (the
    // 2026-11-17 report; the frame itself has since been removed on this
    // variant, but the pill still must not hug the border box). Exact
    // values, so a zeroed FALLBACK cannot pass either.
    const tab = computedFor(TAB);
    expect(tab.get("position")).toBe("absolute");
    expect(tab.get("inset-inline-start")).toBe("var(--space-4, 0.25rem)");
    expect(tab.get("top")).toBe("var(--space-4, 0.25rem)");
    expect(tab.get("bottom")).toBe("var(--space-4, 0.25rem)");
  });

  it("draws exactly one 3px pill, and it is the only tab on the item", () => {
    // The width IS the clearance budget: the leading padding is 12px (10px
    // dense), so a wider bar eats into the label and a zero width renders
    // the feature away. `width` is read as a PROPERTY, so `max-width: 3px`
    // (which computes to nothing) cannot satisfy it.
    const tab = computedFor(TAB);
    expect(tab.get("width")).toBe("3px");
    expect(tab.get("border-radius")).toBe("var(--radius-full, 9999px)");
    // …and it has to be DRAWN: a transparent or display-less tab renders
    // nothing while every geometry value above still reads correctly.
    expect(tab.get("content")).toBe('""');
    expect(tab.get("display")).toBeUndefined();
    expect(tab.get("background")).toBe("var(--hi-color-primary, #7aa2f7)");
    // Exactly ONE pseudo-element draws on a selected item. A second tab
    // (a `::after` clone, or the single-colon spelling, or a `:hover`
    // variant) would paint a competing bar the geometry pins never see.
    // ANY pseudo-element rule that can touch an item counts — by CLASS
    // spelling (base/edge variants) AND by attribute token (`:is()`,
    // `[data-selected="true"]`, attribute-only descendants). The two
    // matchers are UNIONED: five rounds each found a spelling one of them
    // missed, never both.
    const pseudo = /::?(before|after)\b/i;
    const tabs = [
      ...new Set(
        [
          // Class text WITHOUT the dot too: [class~="hk-selection-grid-item"]
          // selects the same element and review painted a full pseudo-element
          // frame through that spelling while the dotted form matched nothing.
          ...rulesNaming("hk-selection-grid-item"),
          ...rulesTouching("data-selected"),
          ...rulesTouching("aria-selected"),
        ]
          .filter((r) => pseudo.test(r.selector))
          .map((r) => normalized(r.selector)),
      ),
    ];
    expect(tabs).toEqual([normalized(TAB)]);
    // The tab's declaration set is closed: no extra `inset`/`margin`/
    // `translate`/`rotate` may move or resize it behind the pins' back.
    expect(new Set(Object.keys(Object.fromEntries(declarationsFor(TAB))))).toEqual(
      new Set([
        "content",
        "position",
        "inset-inline-start",
        "top",
        "bottom",
        "width",
        "border-radius",
        "background",
      ]),
    );
  });

  it("declares no per-side border geometry anywhere in the sheet", () => {
    // THIS IS A SOURCE-LEVEL PIN, not a rendering proof, and its scope is
    // "no single SIDE may get thicker". It keeps the frame's thickness coming
    // from ONE uniform `border` shorthand plus the selected ring and rejects
    // every per-side border property by NAME — a whitelist, because
    // enumerating the shapes a side could be thickened through (`-width`, the
    // axis shorthands, `border-left`, …) misses one every round.
    //
    // Out of scope on purpose: a UNIFORM thickening of the whole frame
    // (`outline: 2px solid` with a negative offset, or a 3px `border` on the
    // selected state) is a design change, not this defect — the other pins
    // still hold the ring and the tab. Which four sides the browser really
    // paints was verified by pixel measurement during review (see the PR).
    const borderProps = [
      ...new Set(
        rules
          .flatMap((r) => r.declarations)
          .map(([prop]) => prop)
          .filter((prop) => /^border(-|$)/.test(prop)),
      ),
    ].sort();
    expect(borderProps).toEqual(["border", "border-color", "border-radius"]);
    // The one width-bearing declaration is the item's shorthand, and the
    // selected state colours the border instead of resizing it — on the
    // BASE variant only. MUT:edge-selected-neutral-border — the EDGE
    // override pins the selected card to the resting hairline (the accent
    // tab is the signal there); deleting the override or retinting it
    // primary reddens the EDGE assertion.
    expect(computedFor(ITEM).get("border")).toMatch(/^1px solid /);
    expect(computedFor(SELECTED).get("border")).toBeUndefined();
    expect(computedFor(BASE).get("border")).toBeUndefined();
    expect(computedFor(BASE).get("border-color")).toBe(
      "var(--hi-color-primary, #7aa2f7)",
    );
    expect(computedFor(EDGE).get("border")).toBeUndefined();
    expect(computedFor(EDGE).get("border-color")).toBe(
      "var(--hi-color-border, #646464)",
    );
    // COVERAGE NOTE (mechanism simplification): these exact-selector pins
    // used to be backed by a selector-spelling scan (token gates, reach
    // vocabulary, specificity exemptions). Ten review rounds kept finding
    // legal spellings that slipped every arm of it, so the scan was retired
    // in favour of the cascade BEHAVIOR pins below (resting + hover-
    // emulated, mounted on the real component): whatever the spelling, if a
    // primary frame reaches the edge card, those go red. Known residual,
    // recorded rather than pretended away: pseudo-element and descendant
    // frames are outside the behavior pin's reach (happy-dom cannot resolve
    // pseudo-element styles) - covered by review on change, not by a pin.
  });

  it("never redefines the frame tokens a card consumes", () => {
    // The edge repin is `border-color: var(--hi-color-border, …)`. Redefining
    // that token on a rule that can reach a card makes the REPIN ITSELF paint
    // the primary frame — no border/outline/shadow declaration involved, so
    // every frame-ink scan above is blind to it (review injected
    // `.hk-selection-grid-item:hover { --hi-color-border: primary }` and the
    // real browser painted the frame while all 27 pins stayed green).
    // The sheet is the token's CONSUMER, never its definer: both frame tokens
    // are declared only in the theme/scales, so any custom-property
    // declaration of them here is a defect by construction.
    // MUT:edge-token-redefine — declaring either token in this sheet
    // reddens this scan.
    const redefined: string[] = [];
    for (const rule of rules) {
      for (const [prop, value] of rule.declarations) {
        if (!/^--hi-color-(border|primary)$/.test(prop)) continue;
        redefined.push(`${rule.selector} → ${prop}: ${value}`);
      }
    }
    expect(redefined).toEqual([]);
  });

  it("lets no frame ink escape specificity games with !important", () => {
    // `!important` beats the edge variant's 0-4-0 resting repin at ANY
    // specificity, and it rides happily on rules this file's reach gates
    // never see (a bare `* { border-color: … !important }` has no item
    // text and no selection token). The repaint is exactly what the
    // behavior pin forbids, so the escape hatch is closed at the source:
    // frame ink may never carry it anywhere in the sheet. The shipped
    // rules win without it (the resting repin is a plain declaration).
    // MUT:edge-frame-important — adding it to any frame-ink declaration
    // reddens this scan.
    const offenders: string[] = [];
    for (const rule of rules) {
      for (const [prop, value] of rule.declarations) {
        if (!FRAME_INK.some(([re]) => re.test(prop))) continue;
        if (/!\s*important/i.test(value)) {
          offenders.push(`${rule.selector} → ${prop}: ${value}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("paints no image, no halo, and shadows no layout token, anywhere", () => {
    // SHEET-WIDE VALUE SCAN (case-insensitive — CSS function names are
    // ASCII case-insensitive, so `linear-Gradient(` is the same call). A
    // leading slab can be rebuilt through channels a border/box-shadow
    // whitelist never reads: a gradient via `background-image` OR via the
    // `background` SHORTHAND, OR parked in a custom property and consumed
    // through `var()`; a halo through `filter`/`backdrop-filter`
    // `drop-shadow`. None of those may appear in THIS sheet — a gradient
    // parked in the token sheet and consumed through `var()` is outside
    // this pin's reach (the token file is prose-scanned for the spacing
    // token only).
    const offenders: string[] = [];
    for (const rule of rules) {
      for (const [prop, value] of rule.declarations) {
        if (/(gradient|url|image-set)\(/i.test(value)) {
          offenders.push(`${rule.selector} → ${prop}: ${value}`);
        } else if (/drop-shadow\(/i.test(value)) {
          offenders.push(`${rule.selector} → ${prop}: ${value}`);
        } else if (/^--(space|radius)-/.test(prop)) {
          offenders.push(`${rule.selector} declares ${prop} (tokens live in scale.scss)`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("keeps the upstream spacing token wide enough for a visible gap", () => {
    // SCOPE, stated so it is not read as more than it is: this pins the
    // CANONICAL UPSTREAM token, not the rendered gap. The sheet may not
    // shadow the token (pinned above), so for a host that resolves the
    // sheet's own scale the two are the same fact; a consumer that
    // redefines `--space-4` on an ANCESTOR at runtime is outside this
    // file's reach and was measured in the review instead (the tab sits 5px
    // from the border box at the shipped 0.25rem).
    //
    // EVERY declaration of the token must clear the bar — a media-scoped
    // retune to 2px is as much a hairline gap as a base one, so "last one
    // wins" would be exactly the cascade-blindness this file exists to
    // prevent. The gap is `token − 1px` (the tab starts inside the 1px
    // border), so 2px leaves a 1px hairline: require 3px.
    const scale = readFileSync(resolve(here, "../scale.scss"), "utf8");
    // Reading the UPSTREAM sheet is sufficient because the vendored theme
    // copy is pinned byte-identical to it (`src/styles/vendoredSync.test.ts`)
    // and the Rust mirror drift-guard keeps the crates copy in step.
    // Strip block comments AND line comments (a commented mention must not
    // be what this reads), then match case-insensitively — matching the
    // component-token ban, which is case-insensitive too.
    const source = scale
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|\s)\/\/[^\n]*/g, "$1")
      .toLowerCase();
    const declared = [...source.matchAll(/--space-4\s*:\s*([^;]+);/g)].map((m) =>
      m[1].trim(),
    );
    expect(declared.length, "--space-4 must be declared upstream").toBeGreaterThan(0);
    for (const raw of declared) {
      const rem = raw.match(/^(-?[\d.]+)rem$/);
      const px = raw.match(/^(-?[\d.]+)px$/);
      expect(
        rem !== null || px !== null,
        `--space-4 must be a plain rem/px length to be checkable, got "${raw}"`,
      ).toBe(true);
      const resolved = rem ? Number.parseFloat(rem[1]) * 16 : Number.parseFloat(px![1]);
      expect(
        resolved,
        `--space-4 resolves to ${resolved}px (gap ${resolved - 1}px)`,
      ).toBeGreaterThanOrEqual(3);
    }
    // The pill's radius token must exist as well (the tab falls back to a
    // square cap without it, which reads as a different shape).
    expect(source).toMatch(/--radius-full:\s*[^;]+;/);
  });

  it("keeps the shadow vocabulary closed to the four canonical declarations", () => {
    // THE FINAL FORM of this pin, after four rounds of value-judging leaks:
    // instead of deciding what a shadow layer MEANS (blur? spread? var()
    // fallback? which colour spelling?), the sheet's shadow vocabulary is a
    // CLOSED SET. These four declarations — compared as normalized TEXT —
    // are the only box-shadow values allowed to exist anywhere in the sheet:
    //
    //   item:hover          0 2px 12px color-mix(...)   (elevation)
    //   item:active         0 1px 4px  color-mix(...)   (pressed)
    //   BASE selected       inset 0 0 0 1px var(…)      (the ring; the rule
    //                       is `.hk-selection-grid:not([data-edge]) …` since
    //                       the edge variant dropped its frame — the VALUE
    //                       is unchanged, only its selector moved)
    //   BASE selected:hover ring + the same elevation
    //
    // Everything else is a loud red that means "update this contract in the
    // same commit as the design change": a scoped variant, a var()-composed
    // layer, a hard bar (whether its colour is spelled `#hex`, `rgb(...)`
    // or `var()`), a unit variant (`0.0625rem`), `none`, a second layer —
    // ALL of them change the text, so ALL of them fail. Which sides the
    // browser really paints was pixel-measured in review (see the PR); this
    // pin exists so the vocabulary cannot drift silently.
    // LITERALS, not derived from the sheet: an allowlist read back from the
    // sheet it polices is self-fulfilling (a mutation to a canonical rule
    // would redefine the allowlist and pass). These four strings are the
    // merged single-line forms of the sheet's declarations; whitespace and
    // case are normalized on both sides, nothing else is.
    const canonical = new Set(
      [
        "0 2px 12px color-mix(in srgb, var(--hi-color-primary, #7aa2f7) 10%, transparent)",
        "0 1px 4px color-mix(in srgb, var(--hi-color-primary, #7aa2f7) 6%, transparent)",
        "inset 0 0 0 1px var(--hi-color-primary, #7aa2f7)",
        "inset 0 0 0 1px var(--hi-color-primary, #7aa2f7), 0 2px 12px color-mix(in srgb, var(--hi-color-primary, #7aa2f7) 14%, transparent)",
      ].map((v) => v.replace(/\s+/g, " ").trim().toLowerCase()),
    );
    expect(canonical.size).toBe(4);
    const foreign: string[] = [];
    for (const rule of rules) {
      for (const [prop, value] of rule.declarations) {
        // `-webkit-box-shadow` is the same property to the engine (and the
        // repo has precedent for the spelling) — alias and bare form are
        // both policed.
        if (!/(^|-)box-shadow$/.test(prop)) continue;
        const norm = value.replace(/\s+/g, " ").trim().toLowerCase();
        if (!canonical.has(norm)) foreign.push(`${rule.selector} → ${prop}: ${value}`);
      }
    }
    expect(foreign).toEqual([]);
    // The BASE variant's selected shadow carries exactly ONE inset layer —
    // the ring (its `:hover` sibling adds the documented elevation on top).
    // MUT:base-frame-intact — deleting the ring declaration reddens this.
    const insetLayers = splitLayers(computedFor(BASE).get("box-shadow") ?? "").filter(
      (l) => /^inset\b/i.test(l),
    );
    expect(insetLayers).toHaveLength(1);
    expect(insetLayers[0]).toMatch(/^inset 0 0 0 1px/i);
    // The EDGE variant paints no PRIMARY ring on a selected card. Under the
    // simplified guard this is enforced by the cascade BEHAVIOR pin at the
    // end of this block (mounted on the real component), which reads the
    // computed answer instead of the selector text: whatever the spelling,
    // an inset primary ring on the edge card turns it red.
  });


  it("keeps a selected edge card visually frame-free in the real cascade", () => {
    // BEHAVIOR pin, the counterpart of every source-text pin above. Five
    // review rounds kept finding spellings that repainted the frame while
    // the text scans stayed green: a comma inside :is(), aria-selected
    // instead of data-selected, !important or higher specificity on the
    // [data-edge] variant, outline-style — and, decisively, a probe DOM
    // that did not match the component's real tree (the item lives inside
    // a .hk-selection-grid-grid wrapper under a root that always carries
    // data-layout; a hand-written probe missed every rule keyed on those).
    // THIS test mounts the REAL COMPONENT twice (edge + base) on a real
    // (happy-dom) document and reads the cascade's answer. The probe shape
    // is the component's own render output, so it cannot drift.
    // MUT:edge-frame-cascade — any change that paints a primary border,
    // inset ring or outline on the edge variant's selected CARD ELEMENT
    // reddens this (the base-variant assertions are the negative control:
    // the same sheet MUST still paint the frame there). Scope note: this
    // reads the card element itself in the RESTING state. Pointer states are
    // covered by the pointer-emulated sibling pin below (the compiled sheet's
    // :hover/:active are rewritten to a class the probe card can carry);
    // pseudo ELEMENT frames remain a recorded boundary (happy-dom cannot
    // resolve pseudo-element computed styles) - covered by the tab-uniqueness
    // pin above plus review on change.
    const themed = [
      ":root { --hi-color-primary: rgb(255, 0, 0); --hi-color-border: rgb(0, 0, 255); }",
      css,
    ].join("\n");
    const styleHost = mount(h("div"));
    styleHost.innerHTML = `<style>${themed}</style>`;

    const item = (id: string): SelectionGridItem => ({ id, title: id });
    const mountGrid = (props: Record<string, unknown>, gridSel: string) => {
      const c = mount(
        h(HkSelectionGrid, {
          items: [item("sel"), item("rest")],
          selectedId: "sel",
          ...props,
        }),
      );
      return {
        sel: c.querySelector<HTMLElement>(`${gridSel} .hk-selection-grid-item[data-selected]`)!,
        rest: c.querySelector<HTMLElement>(
          `${gridSel} .hk-selection-grid-item:not([data-selected])`,
        )!,
      };
    };

    const edge = mountGrid({ selectedEdge: true }, ".hk-selection-grid[data-edge]");
    const base = mountGrid({}, ".hk-selection-grid:not([data-edge])");
    const cs = (el: HTMLElement) => getComputedStyle(el);

    // The two colours come from the :root override above — so the assertions
    // track WHICH token a frame is painted with, not a hardcoded literal.
    const resting = cs(base.rest).borderColor;
    const primary = cs(base.sel).borderColor;
    expect(resting).toBe("rgb(0, 0, 255)");
    expect(primary).toBe("rgb(255, 0, 0)");

    // THE assertion: the edge variant's selected card wears the resting
    // hairline and no primary frame ink of any kind.
    const edgeSel = cs(edge.sel);
    expect(edgeSel.borderColor).toBe("rgb(0, 0, 255)");
    expect(edgeSel.boxShadow).not.toContain("inset");
    expect(["none", ""]).toContain(edgeSel.outlineStyle);

    // Negative controls — the base variant's frame must be intact, or this
    // test would pass on a sheet that paints nothing at all.
    expect(cs(base.sel).borderColor).toBe(primary);
    expect(cs(base.sel).boxShadow).toContain("inset");
    // …and the edge card must STILL light up as selected (tint/tab are the
    // signal) — a pin that passes on an unstyled sheet is worthless.
    expect(edge.sel.getAttribute("data-selected")).not.toBeNull();

    // Positive control on the READ PATH itself: paint the edge selected card
    // through the same style element and require the cascade to REPORT it.
    // Without this, a happy-dom upgrade that silently breaks computed-style
    // resolution would turn every assertion above into a constant true.
    const paint = document.createElement("style");
    paint.textContent =
      ".hk-selection-grid[data-edge] .hk-selection-grid-item[data-selected] { border-color: rgb(255, 0, 0) !important; }";
    document.head.appendChild(paint);
    try {
      expect(cs(edge.sel).borderColor).toBe(primary);
    } finally {
      paint.remove();
    }
  });

  it("keeps the edge selected card frame-free under emulated pointer states", () => {
    // happy-dom has no pointer state, so the resting pin above cannot see
    // :hover/:active-keyed frames. Emulate them: the compiled sheet is
    // recompiled with :hover AND :active rewritten to a class the probe
    // card can carry (a pressed hover is a legal state), and the same
    // cascade assertions run against the POINTER state. Whatever the
    // spelling, if a primary border/inset ring/outline reaches the edge
    // card in a pointer state, this goes red; the legal shared elevation
    // glow (non-inset) and the base variant's frame stay the negative
    // controls.
    // MUT:edge-frame-pointer - a :hover/:active-keyed primary border/inset
    // ring/outline on the edge selected card reddens this.
    const themed = [
      ":root { --hi-color-primary: rgb(255, 0, 0); --hi-color-border: rgb(0, 0, 255); }",
      css.replaceAll(/:hover|:active/g, ".hk-pointer-emulated"),
    ].join("\n");
    // SELF-TEST of the pointer rewrite: if the emulation is deleted or
    // renamed, this pin fails loudly instead of silently reading the
    // resting state (review proved a hand-written probe could be deleted
    // wholesale with the suite still green).
    expect(themed).toContain(".hk-pointer-emulated");
    expect(themed).not.toMatch(/:hover|:active/);
    const styleHost = mount(h("div"));
    styleHost.innerHTML = `<style>${themed}</style>`;

    const item = (id: string): SelectionGridItem => ({ id, title: id });
    const mountGrid = (props: Record<string, unknown>) =>
      mount(
        h(HkSelectionGrid, {
          items: [item("sel"), item("rest")],
          selectedId: "sel",
          ...props,
        }),
      );
    const c = mountGrid({ selectedEdge: true });
    const base = mountGrid({});
    const cs = (el: HTMLElement) => getComputedStyle(el);

    // THE assertion: under pointer state the edge card still wears the
    // resting hairline - no primary border, no inset ring, no outline.
    const edgeCard = c.querySelector<HTMLElement>(".hk-selection-grid[data-edge] .hk-selection-grid-item[data-selected]")!;
    edgeCard.classList.add("hk-pointer-emulated");
    const edgeSel = getComputedStyle(edgeCard);
    expect(edgeSel.borderColor).toBe("rgb(0, 0, 255)");
    expect(edgeSel.boxShadow).not.toContain("inset");
    expect(["none", ""]).toContain(edgeSel.outlineStyle);

    // Negative control (a REAL pointer-state read): the base selected card
    // carries the emulated class too, and the sheet's own
    // base-selected:pointer rule (guarded :not([data-edge]) color-mix
    // elevation + ring) must light it up - a rewrite that broke pointer
    // handling would hollow this out loudly.
    const baseSelEl = base.querySelector<HTMLElement>(
      ".hk-selection-grid:not([data-edge]) .hk-selection-grid-item[data-selected]",
    )!;
    baseSelEl.classList.add("hk-pointer-emulated");
    const baseHover = getComputedStyle(baseSelEl);
    expect(baseHover.borderColor).toBe("rgb(255, 0, 0)");
    expect(baseHover.boxShadow).toContain("inset");
  });

  it("keeps frame ink in engine-readable colours only", () => {
    // happy-dom DROPS declarations written in colour functions it cannot
    // resolve - color-mix, hwb, light-dark, RELATIVE COLOUR SYNTAX
    // (rgb(from ...)), color(display-p3 ...): all measured drops. A frame
    // painted that way on the selected card would be invisible to the
    // cascade pin while a real browser rendered it. The sheet's frame ink
    // is therefore written in engine-readable values only: every function
    // call in a frame-ink value must be one of var/rgb/rgba/hsl/hsla/calc,
    // and the RELATIVE COLOUR "from" keyword is refused outright.
    // MUT:edge-frame-opaque - engine-opaque colour forms in any frame-ink
    // declaration on a selected-touching rule redden this scan.
    const fnCall = /([a-z-]+)\s*\(/gi;
    const readable = new Set(["var", "rgb", "rgba", "hsl", "hsla", "calc"]);
    const offenders: string[] = [];
    for (const rule of rules) {
      // A rule whose FIRST compound starts with the guarded grid root
      // (.hk-selection-grid:not([data-edge]) ...) provably cannot style an
      // edge card - its opaque colour only affects base cards, which is
      // legal (the shipped base-selected:hover elevation is exactly that).
      // EVERY OTHER rule with frame ink is scanned - structural selectors,
      // attribute buckets and foreign classes all reach the card.
      // EVERY comma-branch must hit the base guard: one guarded branch does
      // not exempt the whole rule (review joined a base-guarded branch with
      // an edge-targeting branch in one selector - the edge half escaped
      // while the guard only matched the first).
      const allGuarded = rule.selector
        .split(",")
        .every((one) =>
          /^\.hk-selection-grid:not\(\[data-edge\]\)/i.test(one.trim()),
        );
      if (allGuarded) continue;
      for (const [prop, value] of rule.declarations) {
        const isFrameInk =
          /(^|-)box-shadow$/.test(prop) ||
          /^border/.test(prop) ||
          /^outline/.test(prop);
        if (!isFrameInk) continue;
        // A NON-inset box-shadow is the shared elevation glow - legal.
        if (/(^|-)box-shadow$/.test(prop) && !/\binset\b/i.test(value)) continue;
        // RELATIVE COLOUR SYNTAX (the "from" keyword inside any function)
        // resolves in real browsers but is dropped/unresolvable in happy-dom
        // - refused outright (review painted a frame through
        // rgb(from var(--x) r g b) while the suite stayed green).
        if (/\bfrom\b/i.test(value)) {
          offenders.push(`${rule.selector} -> ${prop}: ${value} (relative colour)`);
          continue;
        }
        const fns = [...value.matchAll(fnCall)].map((m) => m[1].toLowerCase());
        const bad = fns.filter((fn) => !readable.has(fn));
        if (bad.length) {
          offenders.push(`${rule.selector} -> ${prop}: ${value} (fn: ${bad.join(",")})`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("lets no ID selector into the frame channels", () => {
    // An ID out-ranks ANY number of classes ((1,0,0) beats (0,4,0)), and
    // the edge repin is class-built - so a frame rule keyed on an ID
    // always wins. Review painted a primary frame through
    // .hk-selection-grid-item:hover:not(#x) (real Chrome) while every
    // class-based pin stayed green; happy-dom resolves :not(#id)
    // differently from real browsers, so the cascade pin cannot be the
    // only guard. WHOLE-SHEET scan: structural selectors (.grid > div,
    // :nth-child) and attribute buckets reach the card without naming it.
    // MUT:edge-frame-id - an ID selector on any rule reddens this scan.
    const offenders: string[] = [];
    for (const rule of rules) {
      if (/#\w/.test(rule.selector)) {
        offenders.push(rule.selector);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("refuses specificity-boosting functional pseudo-classes on frame rules", () => {
    // :is()/:where()/:has() carry their ARGUMENT'S specificity (:is takes
    // the max), which text-level counting under-estimates - review painted
    // a frame through :is(.a.b.c.d) + a display-p3 colour that out-ranked
    // the repin while the counter read it as small. The sheet does not use
    // them on frame-bearing rules.
    // MUT:edge-frame-booster - :is(/:where(/:has( in a selected-touching or
    // pointer-state frame rule reddens this scan.
    const booster = /:(is|where|has)\(/i;
    const offenders: string[] = [];
    for (const rule of rules) {
      const pointerGated = /:(hover|active|focus-visible|focus-within)\b/i.test(rule.selector);
      const touches =
        selectedTouch.test(rule.selector) ||
        /hk-selection-grid-item/i.test(rule.selector);
      if (!pointerGated && !touches) continue;
      if (booster.test(rule.selector)) {
        offenders.push(rule.selector);
      }
    }
    expect(offenders).toEqual([]);
  });

});