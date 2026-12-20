/**
 * HkDataTable's sheet BEHAVIOUR: compile `HkDataTable.scss` for real, inject
 * it, and read computed styles — the same construction as
 * `HkTable.sticky.sheet.test.tsx`.
 *
 * A mutation round swapped the error ink to the warning FILL token and hid
 * the boolean text by simply moving the sr-only recipe under an ancestor —
 * every text-level pin stayed green. Each pin below reads what the cascade
 * produced:
 *
 *  - `MUT:datatable-sheet-sr-only` — a true boolean's accessible name is
 *    VISUALLY HIDDEN (position absolute, 1px, clipped); an override that
 *    makes it visible again reddens this;
 *  - `MUT:datatable-sheet-ink` — the formula-error cell is painted with the
 *    foreground warning ink `#894800`: the computed colour must be that exact
 *    value, not merely "different from the plain cell" (which any other
 *    opaque ink would satisfy).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolve } from "node:path";
import * as sass from "sass";
import { createApp, h, nextTick, type App } from "vue";

import { HkDataTable, type HkDataField, type HkDataRecord } from "../index";

const sheetCss: string = sass.compile(resolve(import.meta.dirname, "HkDataTable.scss"), {
  style: "compressed",
}).css;

const fields: HkDataField[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
  { key: "ok", label: "OK", type: "boolean" },
  { key: "total", label: "Total", type: "formula", formula: "1 / 0" },
];

const mounts: Array<{ app: App; container: HTMLElement }> = [];

afterEach(() => {
  while (mounts.length) {
    const { app, container } = mounts.pop()!;
    // unmount, not just detach: a mounted app keeps its formula watcher alive
    app.unmount();
    container.remove();
  }
  styleEl?.remove();
  styleEl = null;
});

let styleEl: HTMLStyleElement | null = null;

function mountTable(records: HkDataRecord[]): HTMLElement {
  styleEl = document.createElement("style");
  styleEl.textContent = sheetCss;
  document.head.appendChild(styleEl);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () => h(HkDataTable, { fields, records }),
  });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

const cs = (el: Element) => getComputedStyle(el);

describe("HkDataTable sheet behaviour", () => {
  it("hides a true boolean's accessible name for real, not just on paper", () => {
    const root = mountTable([{ id: "r1", cells: { name: "b", size: 2, ok: true } }]);
    const cell = root.querySelectorAll("tbody td")[2]!;
    const hidden = cell.querySelector(".hk-data-table__sr-only")!;
    // MUT:datatable-sheet-sr-only — the sr-only recipe's hiding arms are what
    // keep the accessible name invisible; re-enabling any of them reddens.
    expect(cs(hidden).position).toBe("absolute");
    expect(parseInt(cs(hidden).width)).toBe(1);
    expect(parseInt(cs(hidden).height)).toBe(1);
    expect(cs(hidden).overflow).toBe("hidden");
    // the visible check glyph is still the only thing on screen
    expect(cell.querySelector(".hk-data-table__check")).not.toBeNull();
  });

  it("paints a formula error with the warning INK, and it differs from the plain text colour", async () => {
    const root = mountTable([
      { id: "r1", cells: { name: "a", size: 1 } },
      { id: "r2", cells: { name: "b", size: 2 } },
    ]);
    // the formula batch is async (engine load + evaluation): poll until the
    // error class lands, re-querying the DOM each round
    let inked: HTMLElement | null = null;
    let plain: HTMLElement | null = null;
    await vi.waitFor(async () => {
     // a REAL 25ms delay per round: the engine's wasm instantiation is
     // genuinely async and a tight setTimeout(0) loop finished before it
     await new Promise((resolve) => setTimeout(resolve, 25));
      await nextTick();
      inked = root.querySelector<HTMLElement>("tbody td .hk-data-table__cell-error");
      plain = root.querySelector<HTMLElement>("tbody td:not(.hk-data-table__cell-error)");
      expect(inked, "the error cell rendered").toBeTruthy();
    }, { timeout: 5000, interval: 25 });

    // MUT:datatable-sheet-ink — swapping the ink to the warning FILL token,
    // dropping the rule, an ancestor-prefixed copy, or a later comma-list
    // override reddens this. The expected value is EXACT: the sheet's fallback
    // literal #894800, which no other warning token resolves to (the fill is
    // #b45309). Comparing "differs from the plain ink" was too weak: any other
    // non-transparent colour passed.
    expect(inked, "the error cell rendered").toBeTruthy();
    expect(plain, "a plain cell rendered too").toBeTruthy();
    // happy-dom hands the computed colour back as the sheet's hex literal;
    // the value IS the pinned one (#894800), just not normalised to rgb().
    expect(cs(inked!).color).toBe("#894800");
    expect(cs(plain!).color).not.toBe("#894800");
  });
});
