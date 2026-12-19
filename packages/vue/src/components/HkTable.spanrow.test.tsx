/**
 * Span rows (2026-12-19): a row carrying `HkTableRowSpanField` renders its
 * start-pinned identity cells normally — the frozen block stays aligned and
 * pinned — and ONE cell across everything after them, fed by the `span-row`
 * slot. Built for summary / not-applicable rows that a columnar table cannot
 * express (a compare table's `N squadrons` cell, a not-applicable band).
 *
 * Pins (each verified red on its mutation):
 *  - `MUT:span-cells` — a span row renders the pinned identity cells EMPTY
 *    (no payload, no copy marker) and ONE spanning cell with the slot
 *    content; `colspan` counts the remaining columns exactly (utility
 *    columns included when enabled);
 *  - `MUT:span-exclusive` — a span row renders NO checkbox, NO drag grip,
 *    NO manage cell and is NOT selectable (emitting the utility columns
 *    empty keeps the grid aligned without promising affordances);
 *  - `MUT:span-plain-rows` — plain rows in the same table are untouched
 *    (every per-column cell still there).
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, type App, type VNode } from "vue";

import { HkTable, HkTableRowSpanField } from "../index";

const mounts: Array<{ app: App; container: HTMLElement }> = [];

afterEach(() => {
  while (mounts.length) {
    const { app, container } = mounts.pop()!;
    app.unmount();
    container.remove();
  }
});

function mount(table: () => VNode): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: table });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

const COLUMNS = [
  { key: "id", title: "ID", width: "44px", sticky: "start" as const },
  { key: "tier", title: "Tier", width: "56px", sticky: "start" as const },
  { key: "a", title: "A" },
  { key: "b", title: "B" },
  { key: "c", title: "C" },
];

const SPAN_ROW = { id: "sum", [HkTableRowSpanField]: true };
const PLAIN_ROWS = [
  { id: "r1", tier: "X", a: "1", b: "2", c: "3" },
  { id: "r2", tier: "IX", a: "4", b: "5", c: "6" },
];

describe("HkTable span rows", () => {
  it("renders the pinned identity cells empty and ONE spanning cell with the slot content", () => {
    const root = mount(() =>
      h(HkTable, { columns: COLUMNS, rows: [SPAN_ROW, ...PLAIN_ROWS], rowKey: "id" }, {
        "span-row": ({ row }: { row: Record<string, unknown> }) => h("span", { class: "span-payload" }, String(row.id)),
      }),
    );
    // MUT:span-cells — the identity cells stay in the frozen block, EMPTY;
    // the payload rides the one spanning cell.
    const spanTr = root.querySelector("tbody tr")!;
    const cells = [...spanTr.querySelectorAll("td")];
    // No selectable/draggable here: 2 pinned identity cells + 1 span cell.
    expect(cells).toHaveLength(3);
    expect(cells[0]!.classList.contains("hk-table-cell-pinned")).toBe(true);
    expect(cells[0]!.dataset.sticky).toBe("start");
    expect(cells[0]!.textContent!.trim()).toBe("");
    expect(cells[1]!.classList.contains("hk-table-cell-pinned")).toBe(true);
    const spanCell = root.querySelector("td.hk-table-span-cell")!;
    expect(spanCell.textContent!.trim()).toBe("sum");
    // colspan covers the NON-pinned columns exactly (3 of 5 total).
    expect(spanCell.getAttribute("colspan")).toBe("3");
    // No copy affordance on a span row: the payload is structured content.
    expect(spanCell.hasAttribute("data-copy-cell")).toBe(false);
  });

  it("is inert: no checkbox, no drag grip, no manage cell", () => {
    // MUT:span-exclusive — the utility columns render EMPTY on a span row,
    // keeping the grid aligned without promising affordances.
    const root = mount(() =>
      h(HkTable, {
        columns: COLUMNS,
        rows: [SPAN_ROW],
        rowKey: "id",
        draggable: true,
        selectable: true,
        manageable: true,
      }, {
        "span-row": ({ row }: { row: Record<string, unknown> }) => h("span", String(row.id)),
        manage: () => null,
      }),
    );
    const spanTr = root.querySelector("tbody tr")!;
    // drag + select + 2 pinned identity + span + manage = 6 cells, aligned.
    const cells = [...spanTr.querySelectorAll("td")];
    expect(cells).toHaveLength(6);
    expect(spanTr.querySelector("input[type=checkbox]")).toBeNull();
    expect(spanTr.querySelector(".hk-table-drag-handle")).toBeNull();
    // The manage cell stays EMPTY too (no trigger promised).
    expect(cells[cells.length - 1]!.querySelector("button")).toBeNull();

    // S1-1: the colspan must count the remaining columns EXACTLY (utility
    // columns subtracted) so the row grid matches the header width.
    const totalGridCols = cells.reduce((sum, td) => sum + (Number(td.getAttribute("colspan")) || 1), 0);
    expect(totalGridCols).toBe(5 + 3); // 5 data columns + 3 utility columns
    // Selecting every other row never selects the span row: it carries no
    // checkbox, so it cannot join (the header's select-all walks rows with
    // keys, and a span row's payload is not a data row).
  });

  it("leaves plain rows untouched in the same table", async () => {
    // MUT:span-plain-rows — the span marker is per-ROW, never table-wide.
    const root = mount(() =>
      h(HkTable, { columns: COLUMNS, rows: [...PLAIN_ROWS, SPAN_ROW], rowKey: "id", selectable: true }, {
        "span-row": ({ row }: { row: Record<string, unknown> }) => h("span", String(row.id)),
      }),
    );
    const rows = [...root.querySelectorAll("tbody tr")];
    expect(rows).toHaveLength(3);
    const plain = rows[0]!;
    expect(plain.querySelectorAll("td")).toHaveLength(6);
    expect(plain.querySelectorAll("td")[3]!.textContent!.trim()).toBe("1");
    // The span row stays last, as fed.
    expect(rows[2]!.querySelector(".hk-table-span-cell")).not.toBeNull();

    // S1-2: select-all must NOT include the span row. The checked-COUNT
    // assertion cannot see a span row (it has no checkbox), so this test
    // does NOT guard the filter directly. Here we pin only that span rows
    // get NO checkbox.
    const checkbox = root.querySelector("thead input[type=checkbox]") as HTMLInputElement;
    checkbox.click();
    await new Promise((r) => setTimeout(r, 0));
    const checked = [...root.querySelectorAll("tbody input[type=checkbox]:checked")];
    expect(checked).toHaveLength(2);
  });

  it("excludes the span row from select-all when rows have no key", async () => {
    // MUT:span-select-all-flat-index — without `rowKey`, `getRowKey` falls
    // back to the display index. A `selectableRows` filter that re-indexes
    // from 0 (instead of preserving the flat index) would produce different
    // keys than the checkboxes use, so only the first non-span row would
    // get checked. The span row is placed FIRST to trigger the shift.
    const spanFirst = [SPAN_ROW, { a: "1" }, { a: "2" }];
    const root = mount(() =>
      h(HkTable, { columns: [{ key: "a", title: "A" }], rows: spanFirst, selectable: true }, {
        "span-row": ({ row }: { row: Record<string, unknown> }) => h("span", String(row.a)),
      }),
    );
    const checkbox = root.querySelector("thead input[type=checkbox]") as HTMLInputElement;
    checkbox.click();
    await new Promise((r) => setTimeout(r, 0));
    const checked = [...root.querySelectorAll("tbody input[type=checkbox]:checked")];
    expect(checked).toHaveLength(2);
  });
});
