import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "vue";

import { HkTable } from "../index";

const COLUMNS = [
  { key: "label", title: "Label" },
  { key: "count", title: "Count" },
];
const ROWS = [
  { id: "r1", label: "One", count: 1 },
  { id: "r2", label: "Two", count: 2 },
];

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

function mountTable(props: Record<string, unknown> = {}): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp(HkTable, { columns: COLUMNS, rows: ROWS, rowKey: "id", ...props });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

describe("HkTable headerless", () => {
  it("renders the column header row by default", () => {
    const c = mountTable();
    expect(c.querySelectorAll(".hk-table-header-cell").length).toBeGreaterThan(0);
  });

  it("renders no header cells with headerless (2026-12-24, chest key:value meta)", () => {
    const c = mountTable({ headerless: true });
    expect(c.querySelectorAll(".hk-table-header-cell")).toHaveLength(0);
    expect(c.querySelector("thead")).toBeNull();
  });

  it("keeps the body rows visible with headerless", () => {
    const c = mountTable({ headerless: true });
    expect(c.querySelectorAll("tbody tr").length).toBe(ROWS.length);
    expect(c.textContent).toContain("One");
  });

  it("moves the column width onto the body cells when there is no header", () => {
    // The <th> is what sizes an auto-layout column; without it the FIRST
    // body cell is what the engine measures, so the td must carry the width
    // or a 42% label column collapses to content width.
    const c = mountTable({
      headerless: true,
      columns: [
        { key: "label", title: "Label", width: "42%" },
        { key: "count", title: "Count" },
      ],
    });
    const firstLabelCell = c.querySelector<HTMLElement>("tbody tr td:first-child");
    expect(firstLabelCell?.style.width).toBe("42%");
    // And the default (headered) table leaves the td alone: the th owns it.
    const headed = mountTable({
      columns: [
        { key: "label", title: "Label", width: "42%" },
        { key: "count", title: "Count" },
      ],
    });
    expect(headed.querySelector<HTMLElement>("tbody tr td:first-child")?.style.width).toBe("");
  });

  it("drops the sticky-header class when there is no header to pin (review r2)", () => {
    // The wrapper rule `:has(> .hk-table-sticky-header)` hands the scroller
    // role to the ancestor; with no header to pin that would silently strip
    // the inner horizontal scroller from a wide headerless table.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const c = mountTable({ headerless: true, stickyHeader: true });
      expect(c.querySelector(".hk-table-sticky-header")).toBeNull();
      const headed = mountTable({ stickyHeader: true });
      expect(headed.querySelector(".hk-table-sticky-header")).not.toBeNull();
    } finally {
      warn.mockRestore();
    }
  });

  it("tells a developer once when headerless is combined with a header-bound control", () => {
    // Dev-only drift alarm (the HkTabs warnOnce convention): the combination
    // renders half-working rather than crashing, so the caller is told.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      mountTable({ headerless: true, selectable: true });
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).toMatch(/headerless.*selectable/);
      // A clean headerless table stays silent.
      warn.mockClear();
      mountTable({ headerless: true });
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });
});
