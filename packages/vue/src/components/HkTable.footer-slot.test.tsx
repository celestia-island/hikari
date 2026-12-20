/**
 * The footer row (`footer-<key>` slots): a summary band under the grid, the
 * line a composed consumer (HkDataTable's column totals) needs.
 *
 * Pins (each red on its mutation):
 *  - `MUT:table-footer-only-with-slots` — no footer slot means NO <tfoot>
 *    at all (the row never renders empty chrome);
 *  - `MUT:table-footer-cells` — one <td> per column in column order, the
 *    slot's node inside it, the column's align class, and a spacer cell for
 *    each enabled utility column (selection / drag / manage) so the grid
 *    stays aligned.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, type App, type VNode } from "vue";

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
  { key: "size", title: "Size", align: "right" as const },
];
const ROWS = [{ name: "a", size: 1 }];

describe("HkTable footer slots", () => {
  it("renders no <tfoot> without a footer slot", () => {
    const root = mount(() => h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "name" }));
    expect(root.querySelector("tfoot")).toBeNull();
    expect(root.querySelector(".hk-table-footer-row")).toBeNull();
  });

  it("renders one cell per column with the slot's node and the column align", () => {
    const root = mount(() =>
      h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "name" }, {
        "footer-name": () => h("span", { class: "custom-foot" }, "Name total"),
        "footer-size": ({ col }: { col: { key: string } }) =>
          h("span", { class: "custom-foot" }, `sum:${col.key}`),
      }),
    );
    const row = root.querySelector("tr.hk-table-footer-row") as HTMLElement;
    expect(row).not.toBeNull();
    const cells = [...row.querySelectorAll("td")] as HTMLElement[];
    expect(cells).toHaveLength(2);
    expect(cells[0]!.querySelector(".custom-foot")!.textContent).toBe("Name total");
    expect(cells[1]!.querySelector(".custom-foot")!.textContent).toBe("sum:size");
    expect(cells[1]!.classList.contains("hk-text-right")).toBe(true);
  });

  it("keeps the grid aligned when utility columns are enabled", () => {
    const root = mount(() =>
      h(
        HkTable,
        { columns: COLUMNS, rows: ROWS, rowKey: "name", selectable: true, draggable: true, manageable: true },
        { "footer-name": () => h("span", "total") },
      ),
    );
    const cells = [...root.querySelectorAll("tr.hk-table-footer-row td")] as HTMLElement[];
    // drag grip + checkbox + 2 data columns + row actions = 5
    expect(cells).toHaveLength(5);
    expect(cells[2]!.textContent?.trim()).toBe("total");
    // the other cells are inert spacers
    expect(cells[0]!.textContent?.trim()).toBe("");
    expect(cells[1]!.textContent?.trim()).toBe("");
    expect(cells[4]!.textContent?.trim()).toBe("");
    // ...and hidden from assistive tech: a spacer names nothing
    for (const index of [0, 1, 4]) {
      expect(cells[index]!.getAttribute("aria-hidden")).toBe("true");
    }
    expect(cells[2]!.getAttribute("aria-hidden")).toBeNull();
  });

  it("a footer slot on one column still leaves the others empty", () => {
    const root = mount(() =>
      h(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "name" }, { "footer-size": () => h("span", "3") }),
    );
    const cells = [...root.querySelectorAll("tr.hk-table-footer-row td")] as HTMLElement[];
    expect(cells).toHaveLength(2);
    expect(cells[0]!.textContent?.trim()).toBe("");
    expect(cells[1]!.textContent?.trim()).toBe("3");
  });
});
