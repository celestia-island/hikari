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
    const seen: Array<{ sortKey: string | null; dir: string }> = [];
    const root = mount(() =>
      h(
        HkTable,
        { columns: COLUMNS, rows: ROWS, rowKey: "name", sortable: true },
        {
          "header-name": (payload: {
            sortKey: string | null;
            sortDirection: string;
            toggleSort: () => void;
          }) => {
            seen.push({ sortKey: payload.sortKey, dir: payload.sortDirection });
            return h(
              "button",
              { class: "custom-sort", onClick: payload.toggleSort },
              `sort:${payload.sortKey ?? "none"}`,
            );
          },
        },
      ),
    );
    // The payload starts unsorted...
    expect(seen.at(-1)).toEqual({ sortKey: null, dir: "asc" });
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
});
