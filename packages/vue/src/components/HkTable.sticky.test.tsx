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
];

describe("HkTable sticky columns", () => {
  it("pins a sticky column on both its header and body cells", () => {
    const root = mountTable(() => h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "id" }));

    const headers = [...root.querySelectorAll<HTMLElement>("thead th")];
    expect(headers).toHaveLength(4);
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
    expect(headers[0]!.style.insetInlineStart).toContain("var(--hk-table-sticky-inset-start, 0px) + 0px");
    expect(headers[1]!.style.insetInlineStart).toContain("var(--hk-table-sticky-inset-start, 0px) + 44px");
    // The end pin keeps its own running total, independent of the start edge.
    expect(headers[3]!.style.insetInlineEnd).toContain("var(--hk-table-sticky-inset-end, 0px) + 0px");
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
