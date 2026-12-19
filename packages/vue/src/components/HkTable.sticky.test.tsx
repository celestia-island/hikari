import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, type VNode } from "vue";

import { HkTable } from "../index";

/**
 * The sticky pins (2026-12-19 user ruling: sticky belongs UPSTREAM).
 * A comparison table's identity columns and its pinned header used to be
 * per-host copies; the flags move that into the component so every
 * downstream table shares one implementation.
 *
 * Pins:
 * - `MUT:table-sticky-column` — a `sticky` column writes the pinned class,
 *   the `data-sticky` edge and the accumulated inline inset on BOTH its
 *   header and body cells; a plain column writes none of them;
 * - `MUT:table-sticky-stack` — consecutive columns pinned to one edge
 *   ACCUMULATE (the second starts where the first ends), and the running
 *   total resets across edges;
 * - `MUT:table-sticky-header` — `stickyHeader` marks the table root only,
 *   never the cells (the sheet pins the header row off the root class);
 * - `MUT:table-sticky-axis` — a start pin rides `inset-inline-start` and an
 *   end pin `inset-inline-end` (logical edges, so RTL mirrors for free).
 *
 * (Repo test convention: raw createApp + document queries, no
 * @vue/test-utils.)
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

afterEach(() => {
  while (mounts.length) {
    const { app, container } = mounts.pop()!;
    app.unmount();
    container.remove();
  }
});

function mountTable(table: () => VNode): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: table });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

const ROWS = [
  { id: "r1", tier: "X", name: "Alpha", hp: "100" },
  { id: "r2", tier: "IX", name: "Beta", hp: "200" },
];

const COLUMNS = [
  { key: "id", title: "ID", width: "44px", sticky: "start" as const },
  { key: "tier", title: "Tier", width: "56px", sticky: "start" as const },
  { key: "name", title: "Name", width: "120px" },
  { key: "hp", title: "HP", width: "80px", sticky: "end" as const },
  // A SECOND end pin: the end edge keeps its own running total, so a test
  // with one end column cannot tell a stacked offset from a flat zero.
  { key: "xp", title: "XP", width: "30px", sticky: "end" as const },
];

describe("HkTable sticky columns", () => {
  it("pins a sticky column on both its header and body cells", () => {
    const root = mountTable(() => h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "id" }));

    const headers = [...root.querySelectorAll<HTMLElement>("thead th")];
    expect(headers).toHaveLength(5);
    // The pinned header cells carry the class + edge; the plain one carries neither.
    expect(headers[0]!.classList.contains("hk-table-cell-pinned")).toBe(true);
    expect(headers[0]!.dataset.sticky).toBe("start");
    expect(headers[2]!.classList.contains("hk-table-cell-pinned")).toBe(false);
    expect(headers[2]!.dataset.sticky).toBeUndefined();

    const firstRow = root.querySelector<HTMLElement>("tbody tr")!;
    const cells = [...firstRow.querySelectorAll<HTMLElement>("td")];
    expect(cells[0]!.classList.contains("hk-table-cell-pinned")).toBe(true);
    expect(cells[0]!.dataset.sticky).toBe("start");
    expect(cells[2]!.classList.contains("hk-table-cell-pinned")).toBe(false);
  });

  it("stacks consecutive pins on one edge and resets across edges", () => {
    const root = mountTable(() => h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "id" }));
    const headers = [...root.querySelectorAll<HTMLElement>("thead th")];

    // The first start pin sits flush; the second starts after the first's width.
    expect(headers[0]!.style.insetInlineStart).toBe("calc(var(--hk-table-sticky-inset-start,0px) + 0px)");
    expect(headers[1]!.style.insetInlineStart).toBe("calc(var(--hk-table-sticky-inset-start,0px) + 44px)");
    // The end pin keeps its own running total, independent of the start edge.
    expect(headers[3]!.style.insetInlineEnd).toBe("calc(var(--hk-table-sticky-inset-end,0px) + 0px)");
    // The second end pin starts after the first's width.
    expect(headers[4]!.style.insetInlineEnd).toBe("calc(var(--hk-table-sticky-inset-end,0px) + 80px)");
    expect(headers[4]!.dataset.sticky).toBe("end");
    // A plain column writes no inset at all.
    expect(headers[2]!.style.insetInlineStart).toBe("");
    expect(headers[2]!.style.insetInlineEnd).toBe("");
  });

  it("carries a start pin on the inline START edge and an end pin on the END edge", () => {
    const root = mountTable(() => h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "id" }));
    const headers = [...root.querySelectorAll<HTMLElement>("thead th")];
    // Logical properties, not left/right: an RTL host mirrors for free.
    expect(headers[0]!.style.insetInlineStart).not.toBe("");
    expect(headers[0]!.style.insetInlineEnd).toBe("");
    expect(headers[3]!.style.insetInlineEnd).not.toBe("");
    expect(headers[3]!.style.insetInlineStart).toBe("");
  });
});

describe("HkTable sticky offsets and the header scroller", () => {
  it("counts only px widths in the stacking sum", () => {
    // MUT:table-sticky-px-only — a bare parseFloat would read 12rem as 12px
    // and split this renderer from the Rust mirror (which reads only px).
    const root = mountTable(() => h(HkTable, {
      columns: [
        { key: "id", title: "ID", width: "40px", sticky: "start" as const },
        { key: "tier", title: "Tier", width: "12rem", sticky: "start" as const },
        { key: "name", title: "Name", width: "50%", sticky: "start" as const },
      ],
      rows: ROWS,
      rowKey: "id",
    }));
    const headers = [...root.querySelectorAll<HTMLElement>("thead th")];
    // 40px accumulates; 12rem and 50% contribute zero on both sides.
    expect(headers[1]!.style.insetInlineStart).toBe("calc(var(--hk-table-sticky-inset-start,0px) + 40px)");
    expect(headers[2]!.style.insetInlineStart).toBe("calc(var(--hk-table-sticky-inset-start,0px) + 40px)");
  });

  it("drops the wrapper's own scroll role so the header can pin to an ancestor", () => {
    // MUT:table-sticky-wrapper-scroller — with `overflow-x: auto` on the
    // wrapper, `position: sticky; top: 0` pins against THAT box, which never
    // scrolls vertically (measured: the header tracked the host). The sheet
    // hands the scroller role to the ancestor while a sticky header is on.
    const sheet = readFileSync(join(import.meta.dirname, "HkTable.scss"), "utf8");
    expect(sheet).toMatch(/&:has\(> \.hk-table-sticky-header\)\s*\{\s*overflow-x:\s*visible;/);
  });
});

describe("HkTable sticky body cells", () => {
  it("writes the same logical inset on body cells as on the header", () => {
    // The header's inset is pinned above; this is the BODY half. A body
    // cell retargeted to a physical `left` / `right` (or stripped of the
    // inset) would otherwise pass every test in the file. 
    // MUT:table-sticky-body-inset reddens this.
    const root = mountTable(() => h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "id" }));
    const cells = [...root.querySelector("tbody tr")!.querySelectorAll<HTMLElement>("td")];
    expect(cells[0]!.style.insetInlineStart).toBe("calc(var(--hk-table-sticky-inset-start,0px) + 0px)");
    expect(cells[0]!.style.insetInlineEnd).toBe("");
    expect(cells[1]!.style.insetInlineStart).toBe("calc(var(--hk-table-sticky-inset-start,0px) + 44px)");
    expect(cells[2]!.style.insetInlineStart).toBe("");
    expect(cells[3]!.style.insetInlineEnd).toBe("calc(var(--hk-table-sticky-inset-end,0px) + 0px)");
    expect(cells[3]!.style.insetInlineStart).toBe("");
    expect(cells[4]!.style.insetInlineEnd).toBe("calc(var(--hk-table-sticky-inset-end,0px) + 80px)");
  });
});

describe("HkTable sticky header", () => {
  it("marks the table root only, never the cells", () => {
    const root = mountTable(() => h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "id", stickyHeader: true }));
    const table = root.querySelector<HTMLElement>("table.hk-table")!;
    expect(table.classList.contains("hk-table-sticky-header")).toBe(true);
    // The header cells themselves are untouched: the sheet pins the ROW off
    // the root class, so a per-cell flag would be a second source of truth.
    const headerCells = [...root.querySelectorAll<HTMLElement>("thead th")];
    for (const th of headerCells) {
      expect(th.classList.contains("hk-table-sticky-header")).toBe(false);
    }
  });

  it("leaves the root unmarked by default", () => {
    const root = mountTable(() => h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "id" }));
    const table = root.querySelector<HTMLElement>("table.hk-table")!;
    expect(table.classList.contains("hk-table-sticky-header")).toBe(false);
  });
});
