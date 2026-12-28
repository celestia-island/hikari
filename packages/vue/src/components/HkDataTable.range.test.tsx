import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref, type App, type VNode } from "vue";

import { HkDataTable } from "../index";
import { globalWindow, normalizeRange, rangeCovers, type HkDataField, type HkDataRange, type HkDataRecord } from "./HkDataTable.ops";

/**
 * Range selection (the 2026-12-26 report-media ruling's T1b): a press on a
 * cell anchors a rectangle a drag extends, Shift+press on a header picks
 * whole columns, a press on the row-head strip picks whole rows, and the
 * selection is reported in the DISPLAY index space (rows over every page in
 * the sorted, filtered order). Each claim names the mutation that reddens
 * it: `MUT:range-drag-dead`, `MUT:range-shift-col-dead`, `MUT:range-rowhead-dead`,
 * `MUT:range-escape-keeps`, `MUT:range-global-index`, `MUT:range-window-start`,
 * `MUT:range-mode-cells-only`, `MUT:range-shift-extends`, `MUT:range-keyboard-moves`,
 * `MUT:visible-range-page-offset`, `MUT:range-drag-move-dead`, `MUT:cellstate-unwired`,
 * `MUT:range-grouped-rowhead` (the strip's row under groupBy),
 * `MUT:range-editor-keys` (the editor keeps its own arrows),
 * `MUT:visible-range-deduped` (the same band is not re-reported),
 * `MUT:range-header-pick-no-sort` (a Shift+header press does not sort),
 * `MUT:range-header-slot-pick` (a consumer header keeps the column pick),
 * `MUT:range-cols-no-strip` (cols mode renders no row head),
 * `MUT:range-keyboard-focus` (a press focuses the anchor so keys arrive),
 * `MUT:visible-range-empty` (an empty window reports nothing),
 * `MUT:range-pointerleave-ends` (leaving the table suspends the drag),
 * `MUT:range-controlled-null` (a controlled empty range never lights up),
 * `MUT:range-anchor-at-r1c1` (the focus anchor is the range's first cell),
 * `MUT:range-col-index-bare` (a cell's data column is its field index),
 * `MUT:range-pick-not-sticky` (a pick whose click never came does not eat the next sort),
 * `MUT:range-keyboard-handoff` (a moved anchor takes focus back),
 * `MUT:range-header-wrapper-off` (no wrapper while range selection is off),
 * `MUT:range-keyboard-turns-page` (a move past the page turns it),
 * `MUT:range-keyboard-scrolls-window` (a move past the window scrolls to it),
 * `MUT:range-pick-clears-at-pointerup` (the pick disarms one task after the
 * release, not before its own click), `MUT:range-pick-detail-gate` (a keyboard
 * activation of a header always sorts), `MUT:range-pick-leave-returns` (a held
 * pick survives a leave-and-return), `MUT:range-pick-release-outside` (a
 * release off the table ends the pick), `MUT:range-drag-resume` (a drag taken
 * off the table resumes on return), `MUT:range-enter-released` (an unarmed
 * return ends a suspended drag), `MUT:range-leave-unarmed-keeps` (an unarmed
 * leave ends the gesture), `MUT:range-keyboard-scrolls-grouped` (a grouped
 * viewport scrolls to the walked row, both edges, under header CELLS
 * pinned while `thead` scrolls away), `MUT:range-pointercancel-ends`.
 */

vi.mock("../composables/useFormula", () => ({
  evalFormulaBatch: vi.fn(async (items) => items.map(() => ({ ok: true, value: 42, code: "", detail: "" }))),
}));

const mounts: Array<{ app: App; container: HTMLElement }> = [];
afterEach(() => {
  while (mounts.length) {
    const { app, container } = mounts.pop()!;
    app.unmount();
    container.remove();
  }
});

async function flush(): Promise<void> {
  await new Promise((r) => setTimeout(r, 0));
  await nextTick();
}

function mount(node: () => VNode): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

const FIELDS: HkDataField[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
  { key: "ok", label: "OK", type: "boolean" },
];
const RECORDS: HkDataRecord[] = [1, 2, 3, 4].map((n) => ({ id: `r${n}`, cells: { name: `row ${n}`, size: n, ok: n % 2 === 0 } }));

/** A table with range selection on; the host mirrors `update:range` into a
 *  spy (uncontrolled) so the assertions read what the table reported. */
function mountTable(extra: Record<string, unknown> = {}) {
  const ranges: Array<HkDataRange | null> = [];
  const visible: Array<{ r1: number; r2: number }> = [];
  const container = mount(() =>
    h(HkDataTable as never, {
      fields: FIELDS,
      records: RECORDS,
      rangeSelect: { mode: "any" },
      "onUpdate:range": (r: HkDataRange | null) => ranges.push(r),
      onVisibleRange: (w: { r1: number; r2: number }) => visible.push(w),
      ...extra,
    }),
  );
  return { container, ranges, visible, last: () => ranges.at(-1) ?? null };
}

/** The cell at display (DOM) row `row` and FIELD column `col`. With the
 *  row-head strip present (`mode` allows rows) the strip is DOM column 0 and
 *  the fields follow; the data attribute carries the DOM column. */
const cell = (root: HTMLElement, row: number, col: number) => {
  const head = root.querySelector("[data-range-row]") ? 1 : 0;
  return root.querySelector<HTMLElement>(`td[data-row-index="${row}"][data-col-index="${col + head}"]`)!;
};
const selected = (root: HTMLElement) => root.querySelectorAll("td.hk-data-table__cell-selected").length;
const pointer = (type: string, init: PointerEventInit = {}) =>
  new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, button: 0, pointerType: "mouse", ...init });

async function drag(root: HTMLElement, from: { r: number; c: number }, to: { r: number; c: number }) {
  cell(root, from.r, from.c).dispatchEvent(pointer("pointerdown"))
  await nextTick();
  cell(root, to.r, to.c).dispatchEvent(pointer("pointermove"))
  await nextTick();
  cell(root, to.r, to.c).dispatchEvent(pointer("pointerup"))
  await flush();
}

describe("HkDataTable range selection", () => {
  it("selects nothing until a press, then the cell under the press", async () => {
    const t = mountTable();
    expect(selected(t.container)).toBe(0);
    await drag(t.container, { r: 1, c: 1 }, { r: 1, c: 1 });
    // MUT:range-drag-dead (never start a drag) reddens this.
    expect(t.last()).toEqual({ r1: 1, c1: 1, r2: 1, c2: 1, kind: "cells" });
    expect(selected(t.container)).toBe(1);
  });

  it("extends the rectangle through the drag, normalised when it went up or left", async () => {
    const t = mountTable();
    await drag(t.container, { r: 2, c: 2 }, { r: 0, c: 1 });
    // MUT:range-drag-move-dead (ignore pointermove) reddens this: without the
    // move the range stays the single pressed cell.
    expect(t.last()).toEqual({ r1: 0, c1: 1, r2: 2, c2: 2, kind: "cells" });
    expect(selected(t.container)).toBe(6);
  });

  it("picks whole columns on Shift+press of a header and extends across headers", async () => {
    const t = mountTable();
    const header = (c: number) => t.container.querySelector<HTMLElement>(`[data-range-col="${c}"]`)!;
    header(1).dispatchEvent(pointer("pointerdown", { shiftKey: true }));
    await nextTick();
    expect(t.last()).toEqual({ r1: 0, c1: 1, r2: 3, c2: 1, kind: "cols" });
    header(2).dispatchEvent(pointer("pointermove", { shiftKey: true }));
    await nextTick();
    header(2).dispatchEvent(pointer("pointerup"));
    await flush();
    // MUT:range-shift-col-dead (ignore the header press) reddens this.
    expect(t.last()).toEqual({ r1: 0, c1: 1, r2: 3, c2: 2, kind: "cols" });
  });

  it("picks whole rows on a press of the row-head strip", async () => {
    const t = mountTable();
    // The strip sits in its row's first <td>; the press reads the row off
    // that cell (the flat display index), never off an index of its own.
    const head = (r: number) => cell(t.container, r, -1).querySelector<HTMLElement>("[data-range-row]")!;
    head(1).dispatchEvent(pointer("pointerdown"));
    await nextTick();
    head(2).dispatchEvent(pointer("pointermove"));
    await nextTick();
    head(2).dispatchEvent(pointer("pointerup"));
    await flush();
    // MUT:range-rowhead-dead (no strip) reddens this.
    expect(t.last()).toEqual({ r1: 1, c1: 0, r2: 2, c2: 2, kind: "rows" });
  });

  it("extends from the existing anchor on Shift+press of a cell", async () => {
    const t = mountTable();
    await drag(t.container, { r: 0, c: 0 }, { r: 0, c: 0 });
    cell(t.container, 2, 1).dispatchEvent(pointer("pointerdown", { shiftKey: true }));
    await nextTick();
    // MUT:range-shift-extends (treat Shift+press as a new anchor) reddens this.
    expect(t.last()).toEqual({ r1: 0, c1: 0, r2: 2, c2: 1, kind: "cells" });
  });

  it("clears on Escape", async () => {
    const t = mountTable();
    await drag(t.container, { r: 1, c: 1 }, { r: 1, c: 2 });
    expect(selected(t.container)).toBe(2);
    // The keydown reaches the table through any selected cell.
    cell(t.container, 1, 1).querySelector("span")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })) ?? cell(t.container, 1, 1).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await flush();
    // MUT:range-escape-keeps (ignore Escape) reddens this.
    expect(t.last()).toBeNull();
    expect(selected(t.container)).toBe(0);
  });

  it("walks the anchor with the arrow keys and extends with Shift", async () => {
    const t = mountTable();
    await drag(t.container, { r: 0, c: 0 }, { r: 0, c: 0 });
    cell(t.container, 0, 0).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    await flush();
    // MUT:range-keyboard-moves (ignore arrows) reddens this.
    expect(t.last()).toEqual({ r1: 1, c1: 0, r2: 1, c2: 0, kind: "cells" });
    cell(t.container, 1, 0).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true, cancelable: true }));
    await flush();
    expect(t.last()).toEqual({ r1: 1, c1: 0, r2: 1, c2: 1, kind: "cells" });
    // The anchor moved to (1,0) above: focus followed it, so a second key
    // from the NEW anchor cell reaches the table — MUT:range-keyboard-handoff
    // (no refocus after a keyboard move) reddens this.
    expect(document.activeElement).toBe(cell(t.container, 1, 0));
    cell(t.container, 1, 0).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    await flush();
    expect(t.last()).toEqual({ r1: 2, c1: 0, r2: 2, c2: 0, kind: "cells" });
  });

  it("narrows what may be picked by mode", async () => {
    const cells = mountTable({ rangeSelect: { mode: "cells" } });
    cells.container.querySelector<HTMLElement>('[data-range-col="1"]')!.dispatchEvent(pointer("pointerdown", { shiftKey: true }));
    expect(cells.container.querySelector("[data-range-row]")).toBeNull();
    await flush();
    // MUT:range-mode-cells-only (ignore the mode) reddens this.
    expect(cells.last()).toBeNull();
  });

  it("reports the selection in the display index space across pages and the window", async () => {
    const t = mountTable({ pageSize: 2, page: 2 });
    // Page 2 holds records 3 and 4 (display rows 2 and 3): the DOM row 0 is
    // the global row 2 — MUT:range-global-index (report the DOM row) reddens this.
    await drag(t.container, { r: 0, c: 0 }, { r: 1, c: 1 });
    expect(t.last()).toEqual({ r1: 2, c1: 0, r2: 3, c2: 1, kind: "cells" });
  });

  it("reports the visible band in global indices, offset by the page", async () => {
    const t = mountTable({ pageSize: 3, page: 2, virtual: { height: 40, rowHeight: 20 } });
    await flush();
    // Page 2 = display rows 3..3: the window (overscan aside) covers the
    // whole page, reported as the page's GLOBAL rows —
    // MUT:visible-range-page-offset (ignore the page) reddens this.
    expect(t.visible.at(-1)).toEqual({ r1: 3, r2: 3 });
    // A windowed drag still maps to global rows.
    await drag(t.container, { r: 0, c: 0 }, { r: 0, c: 0 });
    // MUT:range-window-start (ignore the window offset) reddens this.
    expect(t.last()).toEqual({ r1: 3, c1: 0, r2: 3, c2: 0, kind: "cells" });
  });

  it("maps a scrolled window's rows to global rows below the window start", async () => {
    // 40 records, 20px rows, a 60px viewport: scrolled to 200px (row 10),
    // the window starts at 10 - overscan(6) = row 4, so DOM row 0 is
    // display row 4 — the drag must report 4, not 0. The window's start is
    // derived from its own pad (`padTop / rowHeight`), never from the scroll
    // position, so the two can never disagree.
    const many: HkDataRecord[] = Array.from({ length: 40 }, (_, i) => ({ id: `m${i}`, cells: { name: `row ${i}`, size: i, ok: true } }));
    const ranges: Array<HkDataRange | null> = [];
    const container = mount(() =>
      h(HkDataTable as never, { fields: FIELDS, records: many, rangeSelect: { mode: "any" }, virtual: { height: 60, rowHeight: 20 }, "onUpdate:range": (r: HkDataRange | null) => ranges.push(r) }),
    );
    await flush();
    const viewport = container.querySelector<HTMLElement>(".hk-data-table__viewport")!;
    viewport.scrollTop = 200;
    viewport.dispatchEvent(new Event("scroll"));
    await flush();
    const first = container.querySelector<HTMLElement>('td[data-row-index="0"][data-col-index="1"]')!;
    first.dispatchEvent(pointer("pointerdown"));
    await nextTick();
    first.dispatchEvent(pointer("pointerup"));
    await flush();
    // MUT:range-window-start (ignore the window offset) reddens this.
    expect(ranges.at(-1)).toEqual({ r1: 4, c1: 0, r2: 4, c2: 0, kind: "cells" });
  });

  it("names a row-head row by its flat display index under groupBy", async () => {
    // Two groups of three: the strip sits in a <td> whose data-row-index is
    // the FLAT index; HkTable's cell slot index is section-local and would
    // name the wrong row — MUT:range-grouped-rowhead (read the slot index)
    // reddens this.
    const grouped: HkDataRecord[] = [0, 1, 2, 3, 4, 5].map((i) => ({ id: `g${i}`, cells: { name: `row ${i}`, size: i, ok: true, grp: i < 3 ? "A" : "B" } }));
    const fields: HkDataField[] = [{ key: "grp", label: "Group", type: "text" }, ...FIELDS];
    const ranges: Array<HkDataRange | null> = [];
    const container = mount(() =>
      h(HkDataTable as never, { fields, records: grouped, groupBy: "grp", rangeSelect: { mode: "any" }, "onUpdate:range": (r: HkDataRange | null) => ranges.push(r) }),
    );
    await flush();
    // The LAST data row (global 5) is the second group's last strip.
    const strips = container.querySelectorAll("[data-range-row]");
    strips[strips.length - 1].dispatchEvent(pointer("pointerdown"));
    await nextTick();
    strips[strips.length - 1].dispatchEvent(pointer("pointerup"));
    await flush();
    expect(ranges.at(-1)).toEqual({ r1: 5, c1: 0, r2: 5, c2: 3, kind: "rows" });
  });

  it("leaves the editable cell's editor its own arrow keys", async () => {
    const ranges: Array<HkDataRange | null> = [];
    const container = mount(() =>
      h(HkDataTable as never, { fields: FIELDS, records: RECORDS, rangeSelect: { mode: "cells" }, editable: true, "onUpdate:range": (r: HkDataRange | null) => ranges.push(r) }),
    );
    await flush();
    // A selection exists, so the table's handler has a range to move; the
    // editor then opens on another cell (double-click) and must keep its keys.
    await drag(container, { r: 2, c: 2 }, { r: 2, c: 2 });
    expect(selected(container)).toBe(1);
    cell(container, 1, 1).querySelector(".hk-data-table__cell")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await flush();
    const editor = container.querySelector<HTMLInputElement>(".hk-data-table__editor")!;
    expect(editor).not.toBeNull();
    const before = ranges.length;
    const event = new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true });
    editor.dispatchEvent(event);
    await flush();
    // MUT:range-editor-keys (let the table handle keys from the editor)
    // reddens both halves.
    expect(event.defaultPrevented).toBe(false);
    expect(ranges.length).toBe(before);
  });

  it("reports a window band once until it changes", async () => {
    const visible: Array<{ r1: number; r2: number }> = [];
    const many: HkDataRecord[] = Array.from({ length: 40 }, (_, i) => ({ id: `v${i}`, cells: { name: `row ${i}`, size: i, ok: true } }));
    const container = mount(() =>
      h(HkDataTable as never, { fields: FIELDS, records: many, virtual: { height: 60, rowHeight: 20 }, onVisibleRange: (w: { r1: number; r2: number }) => visible.push(w) }),
    );
    await flush();
    const viewport = container.querySelector<HTMLElement>(".hk-data-table__viewport")!;
    viewport.scrollTop = 200;
    viewport.dispatchEvent(new Event("scroll"));
    await flush();
    const band = visible.at(-1);
    const count = visible.length;
    viewport.scrollTop = 205;
    viewport.dispatchEvent(new Event("scroll"));
    await flush();
    // MUT:visible-range-deduped (emit on every scroll) reddens this.
    expect(visible.length).toBe(count);
    expect(visible.at(-1)).toEqual(band);
  });

  it("applies the cell decoration through HkTable's cellState hook", async () => {
    const t = mountTable();
    await drag(t.container, { r: 0, c: 0 }, { r: 0, c: 0 });
    // MUT:cellstate-unwired (HkTable drops the hook's class) reddens this.
    expect(cell(t.container, 0, 0).classList.contains("hk-data-table__cell-selected")).toBe(true);
  });
  it("does not sort on a Shift+header column pick", async () => {
    const t = mountTable();
    const header = t.container.querySelector<HTMLElement>('[data-range-col="1"]')!;
    header.dispatchEvent(pointer("pointerdown", { shiftKey: true }));
    // The gesture ends with pointerup and then the click on the same button,
    // in one task sequence: the sort must not run — MUT:range-header-pick-no-sort
    // (toggle the sort on that click) and MUT:range-pick-clears-at-pointerup
    // (disarm synchronously at the release, before the click lands) redden this.
    header.dispatchEvent(pointer("pointerup"));
    header.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    await flush();
    const sortButtons = [...t.container.querySelectorAll<HTMLElement>(".hk-data-table__sort")];
    expect(sortButtons.some((b) => b.classList.contains("hk-data-table__sort-active"))).toBe(false);
    // A plain click still sorts.
    header.dispatchEvent(pointer("pointerdown"));
    header.dispatchEvent(pointer("pointerup"));
    header.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    await flush();
    expect(header.classList.contains("hk-data-table__sort-active")).toBe(true);
    // A keyboard activation (Enter: detail 0) always sorts, even while a pick
    // is armed — here it still is: no task has run since its release. Another
    // column, so the toggle is visible.
    // MUT:range-pick-detail-gate (drop the detail > 0 gate) reddens this half.
    const other = t.container.querySelector<HTMLElement>('[data-range-col="0"]')!;
    other.dispatchEvent(pointer("pointerdown", { shiftKey: true }));
    other.dispatchEvent(pointer("pointerup"));
    other.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }));
    await flush();
    expect(other.classList.contains("hk-data-table__sort-active")).toBe(true);
  });

  it("keeps the column pick through a consumer header slot", async () => {
    const ranges: Array<HkDataRange | null> = [];
    const container = mount(() =>
      h(HkDataTable as never, {
        fields: FIELDS,
        records: RECORDS,
        rangeSelect: { mode: "any" },
        "onUpdate:range": (r: HkDataRange | null) => ranges.push(r),
      }, {
        "header-size": () => h("span", { class: "custom-head" }, "Size!"),
      }),
    );
    await flush();
    const marker = container.querySelector<HTMLElement>('.custom-head')!.closest<HTMLElement>("[data-range-col]");
    // MUT:range-header-slot-pick (no marker around a consumer header) reddens this.
    expect(marker).not.toBeNull();
    marker!.dispatchEvent(pointer("pointerdown", { shiftKey: true }));
    await nextTick();
    expect(ranges.at(-1)).toEqual({ r1: 0, c1: 1, r2: 3, c2: 1, kind: "cols" });
  });

  it("renders no row-head strip in cols mode", async () => {
    const t = mountTable({ rangeSelect: { mode: "cols" } });
    // MUT:range-cols-no-strip (render the strip for cols) reddens this.
    expect(t.container.querySelector("[data-range-row]")).toBeNull();
  });

  it("focuses the anchor on a press, so the keyboard reaches the table", async () => {
    const t = mountTable();
    await drag(t.container, { r: 1, c: 1 }, { r: 1, c: 1 });
    const anchor = t.container.querySelector<HTMLElement>(".hk-data-table__cell-anchor");
    // MUT:range-keyboard-focus (no tabindex on the anchor) reddens this.
    expect(anchor?.getAttribute("tabindex")).toBe("0");
    expect(document.activeElement).toBe(anchor);
  });

  it("reports nothing for an empty window", async () => {
    const visible: Array<{ r1: number; r2: number }> = [];
    mount(() =>
      h(HkDataTable as never, { fields: FIELDS, records: [], virtual: { height: 60, rowHeight: 20 }, onVisibleRange: (w: { r1: number; r2: number }) => visible.push(w) }),
    );
    await flush();
    // MUT:visible-range-empty (an inverted band) reddens this.
    expect(visible).toEqual([]);
  });
  it("ends the drag when the pointer leaves the table", async () => {
    const t = mountTable();
    cell(t.container, 0, 0).dispatchEvent(pointer("pointerdown"));
    await nextTick();
    const table = cell(t.container, 0, 0).closest<HTMLElement>(".hk-table-host")!;
    // Held, off the table: the drag suspends — nothing extends until the
    // pointer returns (the resume test below).
    table.dispatchEvent(pointer("pointerleave", { buttons: 1 }));
    await nextTick();
    cell(t.container, 2, 2).dispatchEvent(pointer("pointermove", { buttons: 1 }));
    await flush();
    // MUT:range-pointerleave-ends (no leave handler) reddens this.
    expect(t.last()).toEqual({ r1: 0, c1: 0, r2: 0, c2: 0, kind: "cells" });
  });

  it("never lights a cell while the host controls an empty range", async () => {
    const ranges: Array<HkDataRange | null> = [];
    const container = mount(() =>
      h(HkDataTable as never, { fields: FIELDS, records: RECORDS, rangeSelect: { mode: "cells" }, range: null as HkDataRange | null, "onUpdate:range": (r: HkDataRange | null) => ranges.push(r) }),
    );
    await flush();
    await drag(container, { r: 1, c: 1 }, { r: 1, c: 1 });
    // MUT:range-controlled-null (treat a controlled null as uncontrolled) reddens this.
    expect(selected(container)).toBe(0);
    expect(ranges.at(-1)).toEqual({ r1: 1, c1: 1, r2: 1, c2: 1, kind: "cells" });
  });

  it("puts the focus anchor on the range's first cell", async () => {
    const t = mountTable();
    await drag(t.container, { r: 2, c: 2 }, { r: 0, c: 1 });
    const anchor = t.container.querySelector<HTMLElement>(".hk-data-table__cell-anchor");
    // MUT:range-anchor-at-r1c1 (anchor on r2/c2) reddens this.
    expect(anchor).toBe(cell(t.container, 0, 1));
  });

  it("carries each cell's field index as its data column, bare of the row head", async () => {
    const t = mountTable();
    // With the strip present the first field is DOM column 1 and the strip is 0.
    // MUT:range-col-index-bare (shift the data attribute) reddens this: the
    // `cell()` helper re-derives the offset, so a structural assertion is the
    // only thing that sees a bare shift.
    expect(cell(t.container, 0, 0).dataset.colIndex).toBe("1");
    expect(t.container.querySelector<HTMLElement>("[data-range-row]")!.closest("td")!.dataset.colIndex).toBe("0");
  });

  it("ends a held pick released outside the table, so the next header click sorts", async () => {
    const t = mountTable();
    const header = t.container.querySelector<HTMLElement>('[data-range-col="1"]')!;
    header.dispatchEvent(pointer("pointerdown", { shiftKey: true }));
    await nextTick();
    // Shift+press, then the pointer is dragged off the table and released
    // THERE: the table sees no pointerup (nothing captures the pointer), so
    // the release is heard on the window instead.
    t.container.querySelector<HTMLElement>(".hk-table-host")!.dispatchEvent(pointer("pointerleave", { buttons: 1 }));
    document.body.dispatchEvent(pointer("pointerup"));
    await flush();
    // The next plain gesture: pointerdown, then click — must sort —
    // MUT:range-pick-release-outside (no window listener) and
    // MUT:range-pick-not-sticky (never disarm the pick) redden this.
    header.dispatchEvent(pointer("pointerdown"));
    header.dispatchEvent(pointer("pointerup"));
    header.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    await flush();
    expect(header.classList.contains("hk-data-table__sort-active")).toBe(true);
  });

  it("renders a consumer header bare while range selection is off", async () => {
    const container = mount(() =>
      h(HkDataTable as never, { fields: FIELDS, records: RECORDS }, { "header-size": () => h("span", { class: "custom-head" }, "Size!") }),
    );
    await flush();
    // MUT:range-header-wrapper-off (wrap the slot unconditionally) reddens this.
    expect(container.querySelector(".hk-data-table__header-pick")).toBeNull();
    expect(container.querySelector(".custom-head")).not.toBeNull();
  });

  it("turns the page when the keyboard walks past it", async () => {
    const pages: number[] = [];
    const ranges: Array<HkDataRange | null> = [];
    const container = mount(() =>
      h(HkDataTable as never, { fields: FIELDS, records: RECORDS, pageSize: 2, page: 1, rangeSelect: { mode: "cells" }, "onUpdate:page": (p: number) => pages.push(p), "onUpdate:range": (r: HkDataRange | null) => ranges.push(r) }),
    );
    await flush();
    // Page 1 holds display rows 0-1; the last cell is (1, 2).
    await drag(container, { r: 1, c: 2 }, { r: 1, c: 2 });
    cell(container, 1, 2).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    await flush();
    // MUT:range-keyboard-turns-page (no page turn) reddens this: the range names
    // display row 2, which only renders on page 2.
    expect(ranges.at(-1)).toEqual({ r1: 2, c1: 2, r2: 2, c2: 2, kind: "cells" });
    expect(pages).toContain(2);
  });

  it("scrolls the window to a row the keyboard walks to", async () => {
    const many: HkDataRecord[] = Array.from({ length: 40 }, (_, i) => ({ id: `k${i}`, cells: { name: `row ${i}`, size: i, ok: true } }));
    const ranges: Array<HkDataRange | null> = [];
    const container = mount(() =>
      h(HkDataTable as never, { fields: FIELDS, records: many, virtual: { height: 60, rowHeight: 20 }, rangeSelect: { mode: "cells" }, "onUpdate:range": (r: HkDataRange | null) => ranges.push(r) }),
    );
    await flush();
    const viewport = container.querySelector<HTMLElement>(".hk-data-table__viewport")!;
    await drag(container, { r: 0, c: 1 }, { r: 0, c: 1 });
    // Fifteen ArrowDowns from row 0: the window only shows a few rows, so the
    // later ones walk past it.
    for (let i = 0; i < 15; i++) {
      container.querySelector<HTMLElement>(".hk-data-table__cell-anchor")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
      await flush();
    }
    // MUT:range-keyboard-scrolls-window (no scroll) reddens this: without the
    // scroll the anchor walks out of the window, loses focus, and the range
    // stops short of row 15.
    expect(ranges.at(-1)).toEqual({ r1: 15, c1: 1, r2: 15, c2: 1, kind: "cells" });
    expect(viewport.scrollTop).toBeGreaterThan(0);
    expect(document.activeElement?.classList.contains("hk-data-table__cell-anchor")).toBe(true);
  });

  it("keeps a pick armed when the pointer leaves the table and comes back to release", async () => {
    const t = mountTable();
    const header = t.container.querySelector<HTMLElement>('[data-range-col="1"]')!;
    const table = t.container.querySelector<HTMLElement>(".hk-table-host")!;
    header.dispatchEvent(pointer("pointerdown", { shiftKey: true }));
    await nextTick();
    // The pointer slips off the table by a pixel and returns — the button is
    // still held, so the release on the header is still the pick's own click
    // — MUT:range-pick-leave-returns (end the gesture on pointerleave)
    // reddens this: the pick would be disarmed before the release's click.
    table.dispatchEvent(pointer("pointerleave", { buttons: 1 }));
    await flush();
    table.dispatchEvent(pointer("pointerenter", { buttons: 1 }));
    // Back on the header the operator releases: pointerup, then the click. A
    // browser delivers these as separate tasks, so a leave that had ended
    // the gesture (one task) would already have disarmed the pick.
    header.dispatchEvent(pointer("pointerup"));
    header.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    await flush();
    expect(header.classList.contains("hk-data-table__sort-active")).toBe(false);
  });

  it("resumes a drag the pointer took off the table and brought back", async () => {
    const t = mountTable();
    const table = t.container.querySelector<HTMLElement>(".hk-table-host")!;
    cell(t.container, 0, 0).dispatchEvent(pointer("pointerdown"));
    await nextTick();
    table.dispatchEvent(pointer("pointerleave", { buttons: 1 }));
    await nextTick();
    // Off the table nothing extends: the drag is suspended, not live.
    cell(t.container, 2, 2).dispatchEvent(pointer("pointermove", { buttons: 1 }));
    await nextTick();
    expect(t.last()).toEqual({ r1: 0, c1: 0, r2: 0, c2: 0, kind: "cells" });
    // Back on the table the same drag continues to the cell under the
    // pointer — MUT:range-drag-resume (no resume on return) reddens this.
    table.dispatchEvent(pointer("pointerenter", { buttons: 1 }));
    cell(t.container, 2, 2).dispatchEvent(pointer("pointermove", { buttons: 1 }));
    await nextTick();
    expect(t.last()).toEqual({ r1: 0, c1: 0, r2: 2, c2: 2, kind: "cells" });
  });

  it("ends a suspended drag when the pointer returns with no button held", async () => {
    const t = mountTable();
    const table = t.container.querySelector<HTMLElement>(".hk-table-host")!;
    cell(t.container, 0, 0).dispatchEvent(pointer("pointerdown"));
    await nextTick();
    table.dispatchEvent(pointer("pointerleave", { buttons: 1 }));
    await nextTick();
    // A release the page never saw, then the pointer back with no button,
    // then with one: the unarmed return ends whatever was suspended. (A real
    // pointer would leave once more in between, and that leave ends it too —
    // this pins the state invariant itself: no button, no drag in flight.)
    table.dispatchEvent(pointer("pointerenter", { buttons: 0 }));
    table.dispatchEvent(pointer("pointerenter", { buttons: 1 }));
    cell(t.container, 2, 2).dispatchEvent(pointer("pointermove", { buttons: 1 }));
    await nextTick();
    // MUT:range-enter-released (keep a suspended drag across an unarmed
    // return) reddens this.
    expect(t.last()).toEqual({ r1: 0, c1: 0, r2: 0, c2: 0, kind: "cells" });
  });

  it("ends the gesture when the pointer leaves with no button held", async () => {
    const t = mountTable();
    const header = t.container.querySelector<HTMLElement>('[data-range-col="1"]')!;
    const table = t.container.querySelector<HTMLElement>(".hk-table-host")!;
    header.dispatchEvent(pointer("pointerdown", { shiftKey: true }));
    await nextTick();
    // The release landed where the table could not see it, and the pointer
    // leaves with no button held: only a stale gesture can be in flight.
    table.dispatchEvent(pointer("pointerleave"));
    await flush();
    header.dispatchEvent(pointer("pointerdown"));
    header.dispatchEvent(pointer("pointerup"));
    header.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    await flush();
    // MUT:range-leave-unarmed-keeps (treat an unarmed leave as a suspension)
    // reddens this: the pick would still be armed and eat this click.
    expect(header.classList.contains("hk-data-table__sort-active")).toBe(true);
  });

  it("ends the drag on pointercancel", async () => {
    const t = mountTable();
    cell(t.container, 0, 0).dispatchEvent(pointer("pointerdown"));
    await nextTick();
    cell(t.container, 0, 0).closest<HTMLElement>(".hk-table-host")!.dispatchEvent(pointer("pointercancel"));
    await nextTick();
    cell(t.container, 2, 2).dispatchEvent(pointer("pointermove"));
    await flush();
    // MUT:range-pointercancel-ends (no cancel handler) reddens this.
    expect(t.last()).toEqual({ r1: 0, c1: 0, r2: 0, c2: 0, kind: "cells" });
  });

  it("scrolls a grouped viewport to the row the keyboard walks to", async () => {
    const many: HkDataRecord[] = Array.from({ length: 40 }, (_, i) => ({ id: `g${i}`, cells: { name: `row ${i}`, size: i % 3, ok: true } }));
    // A grouped table keeps every row in its viewport, in bands of no fixed
    // height: the row is brought into view by MEASURING the rendered cell.
    // happy-dom has no layout, so the boxes come from the flat row index and
    // the viewport's scroll offset, under a sticky header 33px tall — pinned
    // on the header CELLS (`thead th`), while `thead` itself scrolls away
    // with the content, as the component's own stylesheet lays it out.
    const box = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const flat = { left: 0, right: 0, width: 0, x: 0, y: 0, toJSON: () => ({}) };
      const offset = this.closest<HTMLElement>(".hk-data-table__viewport")?.scrollTop ?? 0;
      if (this.tagName === "THEAD") return { ...flat, top: -offset, bottom: 33 - offset, height: 33 };
      if (this.tagName === "TH") return { ...flat, top: 0, bottom: 33, height: 33 };
      if (this.classList.contains("hk-data-table__viewport")) return { ...flat, top: 0, bottom: 60, height: 60 };
      const idx = this.dataset.rowIndex;
      const top = idx === undefined ? 0 : Number(idx) * 20 - offset;
      return { ...flat, top, bottom: top + 20, height: 20 };
    });
    try {
      const container = mount(() =>
        h(HkDataTable as never, { fields: FIELDS, records: many, groupBy: "size", virtual: { height: 60, rowHeight: 20 }, rangeSelect: { mode: "cells" } }),
      );
      await flush();
      const viewport = container.querySelector<HTMLElement>(".hk-data-table__viewport")!;
      await drag(container, { r: 0, c: 1 }, { r: 0, c: 1 });
      for (let i = 0; i < 15; i++) {
        container.querySelector<HTMLElement>(".hk-data-table__cell-anchor")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
        await flush();
      }
      // Row 15 ends up below the sticky header, fully in view: its top is
      // 300 − 260 = 40. MUT:range-keyboard-scrolls-grouped (no measured
      // scroll: the row stays wherever the bands put it) reddens this.
      expect(viewport.scrollTop).toBe(260);
      // Back up one row: the anchor at row 14 would sit under the sticky
      // header (280 − 260 = 20 < 33), so the viewport scrolls up to 247 —
      // this half pins the upper edge.
      container.querySelector<HTMLElement>(".hk-data-table__cell-anchor")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }));
      await flush();
      expect(viewport.scrollTop).toBe(247);
      expect(document.activeElement?.classList.contains("hk-data-table__cell-anchor")).toBe(true);
    } finally {
      box.mockRestore();
    }
  });

  it("disarms the column pick when the gesture ends", async () => {
    const t = mountTable();
    const header = t.container.querySelector<HTMLElement>('[data-range-col="1"]')!;
    header.dispatchEvent(pointer("pointerdown", { shiftKey: true }));
    await nextTick();
    // The pointer is moved off the button before releasing (still inside the
    // table): the click lands elsewhere, so the pick has no click to disarm
    // it — one task after the release it disarms itself, and the next plain
    // click sorts. MUT:range-pick-not-sticky (never disarm) reddens this.
    t.container.querySelector<HTMLElement>(".hk-table-host")!.dispatchEvent(pointer("pointermove"));
    header.dispatchEvent(pointer("pointerup"));
    await flush();
    header.dispatchEvent(pointer("pointerdown"));
    header.dispatchEvent(pointer("pointerup"));
    header.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    await flush();
    expect(header.classList.contains("hk-data-table__sort-active")).toBe(true);
  });

  it("is inert while off and keeps a controlled range", async () => {
    const range = ref<HkDataRange | null>(null);
    const container = mount(() =>
      h(HkDataTable as never, { fields: FIELDS, records: RECORDS, range: range.value, rangeSelect: { mode: "any" } }),
    );
    range.value = normalizeRange(0, 0, 0, 0, "cells");
    await flush();
    expect(selected(container)).toBe(1);
  });

  it("reads the helpers", () => {
    expect(rangeCovers({ ...normalizeRange(1, 1, 2, 2, "cells"), kind: "rows" }, 2, 0)).toBe(true);
    expect(rangeCovers({ ...normalizeRange(1, 1, 2, 2, "cols"), kind: "cols" }, 0, 2)).toBe(true);
    expect(rangeCovers(normalizeRange(1, 1, 2, 2, "cells"), 0, 1)).toBe(false);
    expect(globalWindow(2, 3, 0, 0)).toEqual({ r1: 3, r2: 3 });
    expect(globalWindow(1, 0, 4, 9)).toEqual({ r1: 4, r2: 9 });
  });
});
