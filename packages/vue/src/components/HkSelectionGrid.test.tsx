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

  /** Any spelling that can address the card element: the dotted class, or a
   *  class-attribute match ([class~="hk-selection-grid-item"]) — review
   *  painted a full pseudo-element frame through the attribute spelling
   *  while the dotted form matched nothing. */
  const touchesItem = /hk-selection-grid-item/i;

  /** Every class the component's own DOM can carry. A selector whose
   *  compounds all name one of these cannot leave the component; anything
   *  else (`*`, `[class]`, `>*`, a bare type selector) can reach the card
   *  from outside and is therefore always in scope for the frame-ink scan. */
  const COMPONENT_VOCABULARY =
    /hk-selection-grid(-title|-grid|-item|-check|-content|-header|-icon|-name|-desc|-badge|-actions|-action|-hint)?(?![\w-])/i;

  /** True when EVERY compound of the selector is component vocabulary — i.e.
   *  the rule provably cannot style anything outside this component. */
  function isComponentVocabulary(selector: string): boolean {
    const compounds = compoundsOf(selector);
    if (!compounds.length) return false;
    return compounds.every((compound) => {
      // Strip state/pseudo fragments; what remains must be vocabulary.
      const owned = compound
        .replace(/::?[a-z-]+(\([^)]*\))?/gi, "")
        .replace(/\[[^\]]*\]/g, (m) => (/^\[data-(selected|edge|layout|cols|fluid|dense|variant)/i.test(m) ? m : "\u0000"));
      if (owned.includes("\u0000")) return false; // foreign attribute selector
      return COMPONENT_VOCABULARY.test(owned) && /hk-selection-grid/i.test(owned);
    });
  }

  /** Functional colour notations happy-dom DROPS during cascade resolution
   *  (measured: a color-mix declaration — even !important — is discarded and
   *  the computed value falls back to the losing rule), so a frame painted
   *  with one is invisible to the cascade pin. Source level only. */
  const ENGINE_OPAQUE = /color-mix\(|oklch\(|oklab\(|lab\(|lch\(/i;

  /** Class/attribute/pseudo-class count of ONE selector — enough to know
   *  whether a rule can out-rank the edge variant's 0-4-0 resting repin.
   *  :not()/ :is() arguments are counted (per spec they contribute their
   *  argument's specificity); pseudo-ELEMENTS (::before) do not count. */
  function specificityClasses(selector: string): number {
    const tokens = selector.match(/\.[\w-]+|\[[^\]]+\]|::?[a-z-]+(\([^)]*\))?/gi) ?? [];
    return tokens.filter((tok) => !tok.startsWith("::")).length;
  }

  /** TRUE real-browser specificity ids, which the class counter above cannot
   *  see: an ID selector out-ranks ANY number of classes, so
   *  `:hover:not(#x)` sits at (1,2,0) and beats the 0-4-0 resting repin
   *  while looking like three classes (review painted a frame through
   *  exactly that spelling and the suite stayed green). */
  function canOutRankRepin(selector: string): boolean {
    const noPseudoEl = selector.replace(/::[a-z-]+(\([^)]*\))?/gi, "");
    const ids = (noPseudoEl.match(/#[\w-]+/g) ?? []).length;
    return ids > 0 || specificityClasses(selector) >= 4;
  }

  // Compounds are attribute-, class-, pseudo- and combinator separated. A
  // `:not()` carrying whitespace (`:not( [data-edge] )`) is folded to its
  // canonical spelling first, so spacing inside the functional notation
  // cannot split a compound in half.
  const compoundsOf = (selector: string): string[] =>
    topLevelSplit(selector)
      .map((one) =>
        one.replace(/:not\(\s*\[data-edge\]\s*\)/gi, ":not([data-edge])"),
      )
      .flatMap(topLevelCompounds);

  /** Split a selector list on TOP-LEVEL commas only: commas inside
   *  `:is()` / `:where()` / `:not()` argument lists select branches of one
   *  selector, and a naive split hands a leaking branch to the scan as an
   *  unguarded fragment while the guarded fragment silently exempts the
   *  rule (review painted a frame through exactly that shape). */
  function topLevelSplit(selector: string): string[] {
    const out: string[] = [];
    let depth = 0;
    let quote = "";
    let current = "";
    for (const ch of selector) {
      if (quote) {
        current += ch;
        if (ch === quote) quote = "";
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        current += ch;
        continue;
      }
      if (ch === "(") depth += 1;
      else if (ch === ")") depth -= 1;
      if (ch === "," && depth === 0) {
        out.push(current);
        current = "";
        continue;
      }
      current += ch;
    }
    out.push(current);
    return out.map((s) => s.trim()).filter(Boolean);
  }

  /** Compounds of ONE selector (no selector list): combinator-separated. */
  function topLevelCompounds(selector: string): string[] {
    return selector
      .split(/[\s>+~]+/)
      .map((c) => c.trim())
      .filter(Boolean);
  }

  /** The ROOT compound can only be the first one: every other compound in a
   *  selector is a descendant/sibling of it. */
  const ROOT_COMPOUND = /\.hk-selection-grid(?![\w-])/i;
  const EDGE_GUARD = /:not\(\[data-edge\]\)/i;
  /** True when the root compound asserts the edge variant POSITIVELY, in
   *  so many words: it must START with `.hk-selection-grid[data-edge]` —
   *  the shipped override's exact shape. A token-scan was not enough
   *  (`:not([data-edge])` contains the token and review saw it exempted as
   *  an "override" while painting a frame), and a `:is()`-wrapped root is
   *  not an edge-variant rule either: its other branches select the base
   *  variant, so the strictest reading (literal prefix) is the safe one. */
  function assertsEdgeVariant(rootCompound: string): boolean {
    return /^\.hk-selection-grid\[data-edge\](?![\w-])/i.test(rootCompound);
  }

  /** True when the selector provably excludes the edge variant: the FIRST
   *  compound matches the grid root AND carries `:not([data-edge])`.
   *
   *  `data-edge` is carried by the ROOT element only (HkSelectionGrid.tsx),
   *  so a guard anywhere else cannot exclude an edge card:
   *   · on the item — items never carry data-edge, the `:not()` is vacuous;
   *   · on an intermediate ancestor (.hk-selection-grid-grid is the item's
   *     direct parent) — that element never carries data-edge either.
   *  Review reproduced BOTH of those as escapes on earlier versions of this
   *  predicate; the self-tests at the end of the shadow pin hold them now.
   *
   *  Every rule that touches a selected card and paints frame ink (border,
   *  outline or box-shadow) must satisfy this, whatever its spelling —
   *  matching on values alone let a differently-spelled selector repaint the
   *  edge card while every value pin stayed green. */
  function excludesEdgeVariant(selector: string): boolean {
    const compounds = compoundsOf(selector);
    if (!compounds.length) return false;
    const root = compounds[0];
    if (!ROOT_COMPOUND.test(root)) return false;
    // Every `:not(` in the root compound must guard DIRECTLY on
    // `[data-edge]`. `:not(:not([data-edge]))` contains the guard token yet
    // semantically REQUIRES the edge variant (double negation) — a review
    // round painted a primary frame on edge cards through exactly that
    // spelling while the token match stayed green. Any `:not(` that negates
    // something else disqualifies the exclusion outright: a false red there
    // is this file's intended failure mode, a false green is not.
    const guards = [...root.matchAll(/:not\s*\(/gi)];
    if (!guards.length) return false;
    return guards.every((m) =>
      root.slice((m.index ?? 0) + m[0].length).trimStart().startsWith("[data-edge]"),
    );
  }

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
    // The assertions above are EXACT-SELECTOR lookups, so on their own they
    // only police the spelling this sheet happens to use: a rule written any
    // other way (.hk-selection-grid-grid:not([data-edge]) …, [data-selected]
    // …, a .hk-selection-grid[data-edge] variant) repaints the edge card
    // while they stay green. Review demonstrated exactly that. The scan below
    // closes the hole for every frame-ink property: a rule that can reach a
    // SELECTED card must either exclude the edge variant on the root
    // compound, or be the edge variant's own override.
    // MUT:edge-frame-unspellable — adding a frame-ink rule for a selected
    // card under any other selector reddens this scan.
    // MUT:edge-aria-token — the scan keys on BOTH selection tokens
    // (data-selected and aria-selected); dropping aria-selected from
    // selectedTouch lets an aria-keyed frame rule through and reddens
    // nothing but this contract.
    // MUT:edge-pseudo-frame — the token gate covers ::before/::after rules
    // too (a pseudo element on the position:relative card can draw a full
    // frame with inset:0 + border), so an aria-keyed pseudo-element frame
    // is caught here rather than only by the element-self cascade pin.
    // The resting hairline every card starts from — read from the sheet's
    // own `border: 1px solid <colour>` shorthand, so the assertion tracks the
    // token instead of a copied literal.
    const restingBorder = computedFor(ITEM).get("border") ?? "";
    const RESTING_BORDER = restingBorder
      .replace(/^\s*1px\s+solid\s+/i, "")
      .trim();
    expect(
      RESTING_BORDER,
      `the item's resting border colour must be derivable from "${restingBorder}"`,
    ).toMatch(/^var\(--hi-color-border/);

    const edgeBorderLeaks: string[] = [];
    for (const r of rules) {
      for (const one of topLevelSplit(r.selector)) {
        // A rule is in scope when it can reach a SELECTED card by token
        // (data-selected OR aria-selected — the component emits both on the
        // same element), when it is an edge-variant rule at all (those
        // select every card in the grid, selected ones included), or when
        // it addresses the card element under ANY spelling (review painted
        // a frame through [class~="…"] while the dotted form matched).
        const edgeRule = assertsEdgeVariant(compoundsOf(one)[0] ?? "");
        // REACH is an ANCESTOR-CHAIN question, not a text question. Every
        // element a rule can style inside this component is one of the
        // classes below (or a card, or the item's own state); any compound
        // OUTSIDE that vocabulary — `*`, `[class]`, `>*`, `div`, a foreign
        // class — can select the card too, and a :hover/:active rule written
        // that way is invisible to the cascade pin (happy-dom has no pointer
        // state) AND to a token-keyed scan. Review drove a primary outline
        // and an inset ring onto the edge card that way with all pins green
        // (real Chrome 155, dispatching mouse events). So the exemption is
        // inverted: a frame-ink rule is IN SCOPE unless every one of its
        // compounds is inside the component's own vocabulary.
        // MUT:edge-foreign-reach — `.hk-selection-grid [class]:hover { outline:
        // primary }` and `.hk-selection-grid-grid > *:hover { box-shadow:
        // inset … }` redden this scan.
        const inScope =
          selectedTouch.test(one) ||
          edgeRule ||
          touchesItem.test(one) ||
          !isComponentVocabulary(one);
        if (!inScope) continue;
        const frameInk = r.declarations.filter(([p, v]) => {
          if (!FRAME_INK.some(([re]) => re.test(p))) return false;
          // A NON-inset box-shadow is an elevation glow, not frame ink —
          // the closed shadow-vocabulary pin polices those separately.
          // (Without this the shared :hover/:active glows, which are painted
          // in a color-mix, would read as engine-opaque frame paint.)
          if (/(^|-)box-shadow$/.test(p) && !/\binset\b/i.test(v)) return false;
          return true;
        });
        if (!frameInk.length) continue;
        // The edge variant's own override may touch a selected edge card —
        // but ONLY to re-pin the RESTING hairline. Anything else there is the
        // exact regression this pin exists for, so the exemption is by
        // DECLARATION, not by selector: a `[data-edge]` rule that paints the
        // primary border (or any shadow) on a selected card is a leak
        // (review reproduced a surviving `:hover { border-color: primary }`).
        if (edgeRule) {
          for (const [prop, value] of frameInk) {
            const isRestPinned =
              prop === "border-color" && value.trim() === RESTING_BORDER;
            if (!isRestPinned) {
              edgeBorderLeaks.push(`${one} → ${prop}: ${value}`);
            }
          }
          continue;
        }
        // Rules that select the card under OTHER spellings (shared :hover
        // feedback, attribute-class forms) are judged by what they can do to
        // the edge variant's selected card:
        //   · !important beats the 0-4-0 repin at ANY specificity;
        //   · engine-opaque colours (color-mix …) are invisible to the
        //     cascade pin, so they are refused at the source;
        //   · a rule that can OUT-RANK the repin (≥ 4 class/attribute/
        //     pseudo-class tokens) repaints the border colour and is
        //     refused — the shared :hover feedback below that threshold
        //     loses the cascade to the repin and stays legal.
        // EVERY OTHER channel has NO competitor on the edge card at all:
        // the repin only ever declares border-COLOUR, so a border
        // shorthand/width, an outline, or an inset ring from an unguarded
        // rule is the ONLY declaration for that property there — the
        // browser paints it at any specificity (review injected a 0-3-0
        // outline on :hover that no layer saw).
        for (const [prop, value] of frameInk) {
          const important = /!\s*important/i.test(value);
          const opaque = ENGINE_OPAQUE.test(value);
          // Legal NON-selected ink, exempt at any specificity: the resting
          // hairline itself (every card starts from it — naming the border
          // colour token is the OPPOSITE of painting a primary frame) and
          // the keyboard focus ring (an a11y affordance, not selection).
          // …and the resting-colour exemption is for the HAIRLINE channels
          // (border / border-color) only: an outline or an inset shadow in
          // the resting colour is still a visible ring on the edge card.
          const legalInk =
            (/^border(-color)?$/.test(prop) &&
              /--hi-color-border/i.test(value)) ||
            /:focus-visible/i.test(one);
          if (!important && !opaque && legalInk) continue;
          if (excludesEdgeVariant(one)) continue;
          if (selectedTouch.test(one)) {
            // Token-keyed rules AIM at the selected card itself. Report them
            // even where today's cascade buries them under the repin: a
            // rule that only loses because of one competing declaration
            // turns live the day that competitor moves, and nobody reading
            // the green suite would know (review's P escape shipped exactly
            // this shape).
            edgeBorderLeaks.push(`${one} → ${prop}: ${value}`);
            continue;
          }
          // Non-token rules (shared :hover feedback, attribute-class forms)
          // only matter when they can OUT-RANK the 0-4-0 repin — the shared
          // :hover feedback below that threshold loses the cascade to the
          // repin and stays legal. EVERY OTHER channel has no competitor on
          // the edge card at all: the repin only ever declares border-COLOUR,
          // so a border shorthand/width, an outline, or an inset ring from an
          // unguarded rule is the ONLY declaration for that property there —
          // the browser paints it at any specificity (review injected a
          // 0-3-0 outline on :hover that no layer saw).
          const repinned = prop === "border-color";
          // :is()/:where()/:has() carry their ARGUMENT'S specificity (max for
          // :is), which the token counter below under-counts — a selector
          // wearing one of those can out-rank the repin however small it
          // looks, so it never enjoys the low-specificity exemption (review
          // painted a frame through :is(.a.b.c.d) + a display-p3 colour).
          const hasBooster = /:is\(|:where\(|:has\(/i.test(one);
          const loses =
            repinned && !canOutRankRepin(one) && !hasBooster;
          if (!important && !opaque && loses) continue;
          edgeBorderLeaks.push(`${one} → ${prop}: ${value}`);
        }
      }
    }
    expect(edgeBorderLeaks).toEqual([]);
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
    // The EDGE variant paints no PRIMARY ring on a selected card — the
    // accent tab replaced the frame (2026-12-13 user direction — keep the
    // bar, drop the box); the shared neutral elevation glows on
    // :hover/:active are not frame ink and stay. Every rule that BOTH
    // touches the data-selected token AND declares box-shadow must be
    // unable to reach an edge card with a primary layer.
    //
    // WHY THIS IS A PREDICATE AND NOT A SUBSTRING: an earlier version of
    // this scan looked for `:not([data-edge])` anywhere in the selector and
    // passed on that alone. That is the wrong test — `data-edge` is carried
    // by the ROOT element only (HkSelectionGrid.tsx), so a guard written on
    // the ITEM (`.hk-selection-grid-item[data-selected]:not([data-edge])`)
    // is ALWAYS TRUE and paints the ring on edge cards while that check
    // stayed green. Gridchrome's review caught it; the scan below models the
    // DOM instead of the source text.
    //
    // Model: an edge card is a selected .hk-selection-grid-item inside
    // .hk-selection-grid[data-edge]. `data-edge` is carried by the ROOT
    // element ONLY (HkSelectionGrid.tsx), so a rule can reach an edge card
    // unless the selector's FIRST compound — the only one that can match
    // that root — excludes data-edge. Everything else is a leak: a bare
    // rule; a guard on the item (items never carry data-edge, so the
    // :not() is vacuous); a guard on an intermediate ancestor such as
    // .hk-selection-grid-grid (the item's direct parent — it never carries
    // data-edge either).
    //
    // Two earlier versions of this predicate were proven insufficient by
    // review, and both failures are pinned below as self-tests:
    //   · substring match on ":not([data-edge])" — vacuous on the item;
    //   · "any compound before the item" — vacuous on .hk-selection-grid-grid,
    //     and it short-circuited entirely when the subject was written
    //     without the item class (`[data-selected]:not([data-edge])`), where
    //     there is no item compound to compare against.
    // The guard must live in the FIRST compound — the only one that can
    // match the grid root. This predicate does not try to identify the
    // "subject" compound at all: earlier versions did (by finding the item
    // class) and both spellings review reproduced slipped past them.
    // MUT:edge-frame-scoped — unscoping the ring reddens this scan.
    // MUT:edge-guard-on-item / MUT:edge-guard-on-parent — the two vacuous
    // guard placements, pinned by the synthetic cases below.
    const edgeFrameLeaks: string[] = [];
    for (const r of rules) {
      if (!r.declarations.some(([p]) => /(^|-)box-shadow$/.test(p))) continue;
      // A shared :hover/:active rule may add a NON-inset elevation glow —
      // that is not frame ink and stays legal. Only an INSET layer (a ring
      // painted on the card itself) is policed here.
      const insetShadow = r.declarations.some(
        ([p, v]) => /(^|-)box-shadow$/.test(p) && /\binset\b/i.test(v),
      );
      for (const one of topLevelSplit(r.selector)) {
        const edgeRule = assertsEdgeVariant(compoundsOf(one)[0] ?? "");
        const reaches =
          selectedTouch.test(one) ||
          edgeRule ||
          (touchesItem.test(one) && insetShadow);
        if (!reaches) continue;
        if (excludesEdgeVariant(one)) continue;
        // The edge variant's own override is allowed to name a selected edge
        // card (it is the rule that REMOVES the frame there) — but it may
        // never declare a shadow, so it is not exempted here: a shadow on
        // [data-edge] selected is exactly the regression this pin exists for.
        edgeFrameLeaks.push(`${one} → box-shadow`);
      }
    }
    expect(edgeFrameLeaks).toEqual([]);

    // Self-test of the predicate itself (a guard that cannot fail is not a
    // guard): the two spellings reviewers actually threatened must land on
    // opposite sides. Without this, a broken predicate reads as "no leaks".
    expect(
      excludesEdgeVariant(
        ".hk-selection-grid:not([data-edge]) .hk-selection-grid-item[data-selected]",
      ),
      "the shipped ancestor guard must count as excluded",
    ).toBe(true);
    expect(
      excludesEdgeVariant(".hk-selection-grid-item[data-selected]"),
      "a bare selected rule must count as a leak",
    ).toBe(false);
    expect(
      excludesEdgeVariant(
        ".hk-selection-grid-item[data-selected]:not([data-edge])",
      ),
      "a vacuous :not() on the ITEM must count as a leak",
    ).toBe(false);
    expect(
      excludesEdgeVariant(
        ".hk-selection-grid[data-edge] .hk-selection-grid-item[data-selected]",
      ),
      "an explicit edge rule must count as a leak",
    ).toBe(false);
    // The two escapes review actually reproduced on the previous predicate
    // (both painted the ring on edge cards while every pin stayed green):
    expect(
      excludesEdgeVariant(
        ".hk-selection-grid-grid:not([data-edge]) .hk-selection-grid-item[data-selected]",
      ),
      "a guard on an INTERMEDIATE ancestor (the item's parent) must count as a leak",
    ).toBe(false);
    expect(
      excludesEdgeVariant("[data-selected]:not([data-edge])"),
      "a guard on a subject written without the item class must count as a leak",
    ).toBe(false);
    expect(
      excludesEdgeVariant(
        ".hk-selection-grid:not(:not([data-edge])) .hk-selection-grid-item[data-selected]",
      ),
      "a double-negated guard (which REQUIRES the edge variant) must count as a leak",
    ).toBe(false);
    expect(
      excludesEdgeVariant(
        ".hk-selection-grid:not([data-edge]):not(.other) .hk-selection-grid-item[data-selected]",
      ),
      "a guard bundle negating anything besides data-edge must count as a leak",
    ).toBe(false);
    // …and the whitespace-tolerant spelling of the shipped guard still counts.
    expect(
      excludesEdgeVariant(
        ".hk-selection-grid:not( [data-edge] ) .hk-selection-grid-item[data-selected]",
      ),
      "spacing inside :not() must not turn the shipped guard into a leak",
    ).toBe(true);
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
    // reads the card element itself in the RESTING state; rules gated on
    // pointer pseudo-classes (:hover/:active) or on ::before/::after are
    // covered at the source level — !important is banned outright for
    // frame ink (MUT:edge-frame-important), the variant-prefix token gate
    // (MUT:edge-variant-unconditional) sweeps every rule the edge variant
    // could paint with, and pseudo elements are covered by the token gate
    // too (MUT:edge-aria-token / MUT:edge-pseudo-frame), since happy-dom
    // cannot resolve pseudo-element or pointer-state computed styles.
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
    expect(edgeSel.borderColor).toBe(resting);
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

});
