import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, type VNode } from "vue";

import { HkTable } from "../index";

/**
 * The singleLine column contract (2026-12-05 user ruling): identity/label
 * columns render ONE line — the td clips past the column's `width` with an
 * ellipsis (sheet class carries the nowrap+hidden+ellipsis recipe; the td's
 * inline `max-width` is the bound), `minWidth` floors the column, the
 * header label stays on one line, and a clipped DEFAULT text cell keeps
 * its full value reachable through the hover title. Pins:
 *
 * - the td/th classes and inline bounds land on singleLine columns only;
 * - the auto hover title rides DEFAULT text cells only (slot cells own
 *   their hints), and the copy affordance keeps title priority;
 * - absent `minWidth` stays absent (no "undefined" leaking into style).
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

describe("HkTable singleLine columns", () => {
  it("clips a default cell to one line with the column bounds and the full-value hover title", () => {
    const container = mountTable(() => h(HkTable, {
      columns: [
        {
          key: "name",
          title: "Provider",
          singleLine: true,
          width: "200px",
          minWidth: "96px",
        },
        { key: "count", title: "Count" },
      ],
      // Padded on purpose: the hover title must carry the TRIMMED value
      // while the cell renders the raw one (the trim pin at Vue level —
      // the Rust suite has its own padded fixture).
      rows: [{ name: "  newapi-sc-test  ", count: 2 }],
      rowKey: "name",
      // Off so the cell's ONLY title is the singleLine full-value one.
      copyCells: false,
    }));

    const nameTd = container.querySelector("tbody td")!;
    expect(nameTd.className).toContain("hk-table-cell-singleline");
    expect(nameTd.getAttribute("style")).toContain("max-width: 200px");
    expect(nameTd.getAttribute("style")).toContain("min-width: 96px");
    // The full value stays reachable — the clip never eats the name.
    // MUT:title-ternary — dropping the ternary's singleLine branch
    // turns this pin red; the padding makes the .trim() inside
    // renderedText load-bearing for THIS pin too (a dropped trim leaks
    // the padding into the title).
    expect(nameTd.getAttribute("title")).toBe("newapi-sc-test");
    // The cell renders the RAW value; only the title trims.
    expect(nameTd.textContent).toBe("  newapi-sc-test  ");

    // The neighbour column carries none of it.
    const countTd = container.querySelectorAll("tbody td")[1]!;
    expect(countTd.className).not.toContain("hk-table-cell-singleline");
    expect(countTd.getAttribute("style")).toBe(null);
    expect(countTd.getAttribute("title")).toBe(null);

    // The header carries the floor and keeps its width. (No per-column
    // nowrap class: every header cell is already nowrap.)
    const nameTh = container.querySelector("thead th")!;
    expect(nameTh.getAttribute("style")).toContain("width: 200px");
    expect(nameTh.getAttribute("style")).toContain("min-width: 96px");
    const countTh = container.querySelectorAll("thead th")[1]!;
    expect(countTh.getAttribute("style")).toBe(null);
  });

  it("drops the floor when minWidth is absent instead of leaking undefined into the style", () => {
    const container = mountTable(() => h(HkTable, {
      columns: [{ key: "name", title: "Provider", singleLine: true, width: "200px" }],
      rows: [{ name: "a" }],
      rowKey: "name",
    }));

    const td = container.querySelector("tbody td")!;
    expect(td.getAttribute("style")).toBe("max-width: 200px;");
    const th = container.querySelector("thead th")!;
    expect(th.getAttribute("style")).toBe("width: 200px;");
  });

  it("gives slot cells the containment class but never an auto hover title", () => {
    // copyCells stays ON: with it off, dropping either `!isSlotCell`
    // clause would be invisible (the copy branch never fires anyway) —
    // comment-gate-ok: that is precisely WHY copyCells stays on here; the
    // load-bearing pins are MUT:slot-is-slot-cell and MUT:title-ternary
    // below, both mutation-proven in the PR's mutation record.
    // With it on, both isSlotCell sites are pinned below with distinct
    // received values.
    const container = mountTable(() =>
      h(
        HkTable,
        {
          columns: [{ key: "name", title: "Provider", singleLine: true, width: "200px" }],
          rows: [{ name: "newapi-sc-test" }],
          rowKey: "name",
          copyCells: true,
        },
        {
          "cell-name": () => h("span", { class: "slot-chip" }, "newapi-sc-test"),
        },
      ),
    );

    const td = container.querySelector("tbody td")!;
    expect(td.className).toContain("hk-table-cell-singleline");
    expect(td.querySelector(".slot-chip")).not.toBeNull();
    // MUT:slot-is-slot-cell — the slot owns its tooltips; dropping
    // EITHER isSlotCell site turns this pin red with a distinct value
    // (predicate site → 'Click to copy', guard site → the value text).
    // The auto full-value title is a DEFAULT text cell feature only.
    expect(td.getAttribute("title")).toBe(null);
  });

  it("keeps the copy affordance's title priority on a singleLine copyable cell", () => {
    const container = mountTable(() => h(HkTable, {
      columns: [{ key: "name", title: "Provider", singleLine: true, width: "200px" }],
      rows: [{ name: "newapi-sc-test" }],
      rowKey: "name",
      copyCells: true,
    }));

    const td = container.querySelector("tbody td")!;
    expect(td.getAttribute("data-copy-cell")).toBe("");
    // One title attribute; the affordance that owns the click wins.
    expect(td.getAttribute("title")).toContain("copy");
    expect(td.getAttribute("title")).not.toBe("newapi-sc-test");
  });
});
