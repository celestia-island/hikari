/**
 * The `header-<key>` slot (2026-12-20): a composing consumer takes over the
 * column header LABEL only. The <th>, its classes, the sticky inset and the
 * sort click stay the table's — that is the line `HkDataTable`'s typed fields
 * need (a type icon, a per-column menu, a formula badge) without HkTable
 * having to know what any of it means.
 *
 * Pins (each red on its mutation):
 *  - `MUT:header-slot-label` — with a `header-<key>` slot the default label
 *    span is NEVER rendered and the slot's node is in its place; without one the
 *    default label renders as before;
 *  - `MUT:header-slot-sort` — the payload carries the live sort state and a
 *    `toggleSort` that sorts the table, and the header keeps its own click
 *    affordance (a press on the <th> still sorts when the column can).
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, type App, type VNode } from "vue";

import { HkTable } from "../index";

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
  { key: "name", title: "Name" },
  { key: "size", title: "Size" },
];
const ROWS = [
  { name: "b", size: 2 },
  { name: "a", size: 1 },
];

function headerCells(root: HTMLElement): HTMLTableCellElement[] {
  return [...root.querySelectorAll("thead th")] as HTMLTableCellElement[];
}

describe("HkTable header slot", () => {
  it("renders the slot's node in place of the default label", () => {
    const root = mount(() =>
      h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "name" }, {
        "header-name": ({ col }: { col: { title?: string } }) =>
          h("span", { class: "custom-header" }, `sort:${col.title}`),
      }),
    );
    const [nameTh, sizeTh] = headerCells(root);
    // The slot took over THIS column's label...
    expect(nameTh!.querySelector(".custom-header")!.textContent).toBe("sort:Name");
    expect(nameTh!.querySelector(".hk-table-header-label")).toBeNull();
    // ...and only this one: the other column keeps the default.
    expect(sizeTh!.querySelector(".hk-table-header-label")!.textContent).toBe("Size");
  });

  it("hands the slot the live sort state and a working toggleSort", async () => {
    const seen: Array<{ sortKey: string | null; dir: string; index: number; canSort: boolean }> = [];
    const root = mount(() =>
      h(
        HkTable,
        { columns: COLUMNS, rows: ROWS, rowKey: "name", sortable: true },
        {
          "header-name": (payload: {
            col: { key: string };
            colIndex: number;
            canSort: boolean;
            sortKey: string | null;
            sortDirection: string;
            toggleSort: () => void;
          }) => {
            seen.push({
              sortKey: payload.sortKey,
              dir: payload.sortDirection,
              index: payload.colIndex,
              canSort: payload.canSort,
            });
            return h(
              "button",
              { class: "custom-sort", onClick: payload.toggleSort },
              `sort:${payload.sortKey ?? "none"}`,
            );
          },
        },
      ),
    );
    // The payload starts unsorted, and carries the column's position + whether
    // it can sort at all (a per-column menu needs both).
    expect(seen.at(-1)).toEqual({ sortKey: null, dir: "asc", index: 0, canSort: true });
    // ...and the slot's own control sorts the table.
    (root.querySelector(".custom-sort") as HTMLButtonElement).click();
    await nextTick();
    expect(seen.at(-1)?.sortKey).toBe("name");
    // ONE click sorted ONE step: the press did not also bubble to the <th>.
    expect(seen.at(-1)?.dir).toBe("asc");
    // The rendered body order follows the sort (the table's own mechanism).
    const firstCell = root.querySelector("tbody tr td")!;
    expect(firstCell.textContent?.trim()).toBe("a");
  });

  it("the <th> still sorts on its own click when the column can sort", async () => {
    const root = mount(() =>
      h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "name", sortable: true }, {
        "header-name": () => h("span", "custom"),
      }),
    );
    const [nameTh] = headerCells(root);
    nameTh!.click();
    await nextTick();
    const firstCell = root.querySelector("tbody tr td")!;
    expect(firstCell.textContent?.trim()).toBe("a");
  });

  it("a slot control inside the header does not disable an ancestor-owned click path", async () => {
    // Guard regression pin: the `closest` hit must be INSIDE the <th>. A
    // `data-no-copy` wrapper around the whole table is an interactive
    // ancestor, not a header control, and must never silence the sort.
    // MUT:header-slot-ancestor-guard — dropping the currentTarget containment
    // check makes this case sort nothing (the ancestor hit returns early).
    const container = document.createElement("div");
    container.setAttribute("data-no-copy", "");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "name", sortable: true }),
    });
    app.mount(container);
    mounts.push({ app, container });
    const nameTh = container.querySelector("thead th") as HTMLTableCellElement;
    nameTh.click();
    await nextTick();
    expect(container.querySelector("tbody tr td")!.textContent?.trim()).toBe("a");
  });

  it("keeps the table's sort chevron and the th's aria-label in slot mode", async () => {
    const root = mount(() =>
      h(
        HkTable,
        {
          columns: [{ key: "name", title: "Name", headerLabel: "Ship name" }, { key: "size", title: "Size" }],
          rows: ROWS,
          rowKey: "name",
          sortable: true,
        },
        { "header-name": () => h("span", { class: "icon-only" }, "★") },
      ),
    );
    const nameTh = root.querySelector("thead th") as HTMLTableCellElement;
    expect(nameTh.getAttribute("aria-label")).toBe("Ship name");
    expect(nameTh.querySelector(".icon-only")).not.toBeNull();
    expect(nameTh.querySelector(".hk-table-header-label")).toBeNull();
    expect(nameTh.querySelector(".hk-table-sort-icon")).toBeNull();
    (root.querySelector("thead th") as HTMLTableCellElement).click();
    await nextTick();
    expect(nameTh.querySelector(".hk-table-sort-icon")).not.toBeNull();
  });

  it("a click on plain text inside the slot still bubbles into the sort", async () => {
    const root = mount(() =>
      h(
        HkTable,
        { columns: COLUMNS, rows: ROWS, rowKey: "name", sortable: true },
        { "header-name": () => h("span", { class: "plain-label" }, "Name") },
      ),
    );
    const text = root.querySelector(".plain-label") as HTMLElement;
    text.click();
    await nextTick();
    expect(root.querySelector("tbody tr td")!.textContent?.trim()).toBe("a");
  });

  it("a slot's popup-owner menu and its nested icon never sort", async () => {
    const root = mount(() =>
      h(
        HkTable,
        { columns: COLUMNS, rows: ROWS, rowKey: "name", sortable: true },
        {
          "header-name": () =>
            // Deliberately NOT a <button>: the only token matching this
            // control is [aria-haspopup], so removing that token from
            // INTERACTIVE_SELECTOR reddens this case.
            // MUT:header-slot-aria-haspopup — removing the token makes this
            // control sort, so both assertions below fail.
            h("div", { class: "hdr-menu", "aria-haspopup": "menu" }, [
              h("span", { class: "hdr-ico" }, "⋮"),
            ]),
        },
      ),
    );
    // The nested icon (not the button itself) is the target a user actually hits.
    (root.querySelector(".hdr-ico") as HTMLElement).click();
    await nextTick();
    expect(root.querySelector("tbody tr td")!.textContent?.trim()).toBe("b");
    (root.querySelector(".hdr-menu") as HTMLElement).click();
    await nextTick();
    expect(root.querySelector("tbody tr td")!.textContent?.trim()).toBe("b");
  });

  it("a slot's toggleSort sorts ITS column and reports the desc state", async () => {
    const seen: Array<{ key: string | null; dir: string }> = [];
    const cols = [
      { key: "name", title: "Name" },
      { key: "size", title: "Size" },
      { key: "sticky", title: "S", sticky: "start" as const },
    ];
    const rows = [
      { name: "b", size: 2, sticky: "y" },
      { name: "a", size: 1, sticky: "x" },
    ];
    const root = mount(() =>
      h(HkTable, { columns: cols, rows, rowKey: "name", sortable: true }, {
        "header-size": (p: { sortKey: string | null; sortDirection: string; toggleSort: () => void }) => {
          seen.push({ key: p.sortKey, dir: p.sortDirection });
          return h("button", { class: "sort-size", onClick: p.toggleSort }, "size");
        },
        "header-sticky": () => h("span", { class: "slot-sticky" }, "S"),
      }),
    );
    // The sticky column keeps its data-sticky marker with a slot in place.
    const stickyTh = root.querySelectorAll("thead th")[2] as HTMLElement;
    expect(stickyTh.getAttribute("data-sticky")).toBe("start");
    // The pinned CLASS is what the stylesheet actually matches; losing it
    // under a slot would unpin the column silently.
    expect(stickyTh.classList.contains("hk-table-cell-pinned")).toBe(true);
    expect(stickyTh.querySelector(".slot-sticky")).not.toBeNull();
    // Sorting by the SECOND column (not column 0), then a second press -> desc.
    (root.querySelector(".sort-size") as HTMLElement).click();
    await nextTick();
    expect(seen.at(-1)).toEqual({ key: "size", dir: "asc" });
    expect(root.querySelector("tbody tr td:nth-child(2)")!.textContent?.trim()).toBe("1");
    (root.querySelector(".sort-size") as HTMLElement).click();
    await nextTick();
    expect(seen.at(-1)).toEqual({ key: "size", dir: "desc" });
    expect(root.querySelector("tbody tr td:nth-child(2)")!.textContent?.trim()).toBe("2");
  });

  it("reports each column's own index and its own sortability", () => {
    const seen: Array<{ key: string; index: number; canSort: boolean }> = [];
    const root = mount(() =>
      h(
        HkTable,
        {
          columns: [
            { key: "name", title: "Name" },
            { key: "size", title: "Size", sortable: true },
          ],
          rows: ROWS,
          rowKey: "name",
          sortable: false,
        },
        {
          "header-name": (p: { col: { key: string }; colIndex: number; canSort: boolean }) => {
            seen.push({ key: p.col.key, index: p.colIndex, canSort: p.canSort });
            return h("span", null, "n");
          },
          "header-size": (p: { col: { key: string }; colIndex: number; canSort: boolean }) => {
            seen.push({ key: p.col.key, index: p.colIndex, canSort: p.canSort });
            return h("span", null, "s");
          },
        },
      ),
    );
    void root;
    // each slot gets ITS column: the index is the column's place, not 0
    expect(seen).toEqual([
      { key: "name", index: 0, canSort: false },
      { key: "size", index: 1, canSort: true },
    ]);
  });

  it("a slot's toggleSort is inert on an unsortable table", async () => {
    const seen: boolean[] = [];
    const root = mount(() =>
      h(
        HkTable,
        { columns: COLUMNS, rows: ROWS, rowKey: "name", sortable: false },
        {
          "header-name": (p: { canSort: boolean; toggleSort: () => void }) => {
            seen.push(p.canSort);
            return h("button", { class: "sort-inert", onClick: p.toggleSort }, "x");
          },
        },
      ),
    );
    // canSort reports whether the column can sort at all (false here).
    expect(seen.at(-1)).toBe(false);
    (root.querySelector(".sort-inert") as HTMLElement).click();
    await nextTick();
    expect(root.querySelector("tbody tr td")!.textContent?.trim()).toBe("b");
  });

  it("counts colIndex over COLUMNS, not DOM cells, when utility columns lead", () => {
    // MUT:header-slot-col-index — a consumer that indexes its own header cells
    // must not mistake the drag grip / selection box for a data column: with
    // both enabled the first data column is DOM cell #3 and `fields` index 0.
    const seen: number[] = [];
    mount(() =>
      h(
        HkTable,
        {
          columns: [
            { key: "name", title: "Name" },
            { key: "size", title: "Size" },
          ],
          rows: ROWS,
          rowKey: "name",
          selectable: true,
          draggable: true,
        },
        {
          "header-name": (p: { colIndex: number }) => {
            seen.push(p.colIndex);
            return h("span", null, "n");
          },
          "header-size": (p: { colIndex: number }) => {
            seen.push(p.colIndex);
            return h("span", null, "s");
          },
        },
      ),
    );
    expect(seen).toEqual([0, 1]);
  });
});
