// Pins for HkDataTable's pure data layer. Every function here is a rule the
// component (and a consumer with its own chrome) depends on, so each family
// gets a table-driven case list rather than one happy path.
import { describe, expect, it } from "vitest";
import {
  coerceCellValue,
  csvToRecords,
  filterRecords,
  filterVisibleRecords,
  groupRecords,
  isRowHidden,
  isRowReadonly,
  paginateRecords,
  relationCellIds,
  relationDisplayText,
  relationPickerOptions,
  relationTargetRecords,
  reverseRelationCounts,
  searchRecords,
  sortRecords,
  summarizeColumns,
  summarizeField,
  tableToCsv,
  virtualizeRecords,
  type HkDataField,
  type HkDataRecord,
} from "./HkDataTable.ops";

const rec = (id: string, cells: Record<string, unknown>): HkDataRecord => ({ id, cells });

describe("sortRecords", () => {
  const rows = [rec("r1", { n: 10, s: "b" }), rec("r2", { n: 2, s: "a" }), rec("r3", { n: 1, s: "c" })];

  it("sorts numbers numerically, not lexically", () => {
    const asc = sortRecords(rows, "n", "asc", { key: "n", type: "number" });
    expect(asc.map((r) => r.id)).toEqual(["r3", "r2", "r1"]);
    const desc = sortRecords(rows, "n", "desc", { key: "n", type: "number" });
    expect(desc.map((r) => r.id)).toEqual(["r1", "r2", "r3"]);
  });

  it("is numeric-aware for strings ('item2' before 'item10')", () => {
    const items = [rec("a", { s: "item10" }), rec("b", { s: "item2" })];
    expect(sortRecords(items, "s", "asc", { key: "s", type: "text" }).map((r) => r.id)).toEqual(["b", "a"]);
  });

  it("sorts booleans false-before-true", () => {
    const flags = [rec("t", { b: true }), rec("f", { b: false })];
    expect(sortRecords(flags, "b", "asc", { key: "b", type: "boolean" }).map((r) => r.id)).toEqual(["f", "t"]);
  });

  it("returns a copy unchanged for a null key and never mutates the input", () => {
    const before = rows.map((r) => r.id);
    const out = sortRecords(rows, null, "asc");
    expect(out).toEqual(rows);
    expect(out).not.toBe(rows);
    sortRecords(rows, "n", "desc", { key: "n", type: "number" });
    expect(rows.map((r) => r.id)).toEqual(before);
  });
});

describe("filterRecords", () => {
  const fields: HkDataField[] = [
    { key: "name", type: "text" },
    { key: "status", type: "status" },
    { key: "n", type: "number" },
  ];
  const rows = [
    rec("r1", { name: "Alpha", status: "OK", n: 1 }),
    rec("r2", { name: "beta", status: "Alarm", n: 12 }),
    rec("r3", { name: "gamma", status: "ok", n: 30 }),
  ];

  it("is a case-insensitive substring match for free text", () => {
    expect(filterRecords(rows, { name: "ALP" }, fields).map((r) => r.id)).toEqual(["r1"]);
  });

  it("is an EXACT match for select / status / boolean fields", () => {
    expect(filterRecords(rows, { status: "OK" }, fields).map((r) => r.id)).toEqual(["r1"]);
    expect(filterRecords(rows, { status: "ok" }, fields).map((r) => r.id)).toEqual(["r3"]);
  });

  it("ignores empty filter values and combines several keys with AND", () => {
    expect(filterRecords(rows, { name: "", status: "" }, fields)).toHaveLength(3);
    expect(filterRecords(rows, { name: "a", status: "Alarm" }, fields).map((r) => r.id)).toEqual(["r2"]);
  });

  it("matches numbers by their string form", () => {
    expect(filterRecords(rows, { n: "12" }, fields).map((r) => r.id)).toEqual(["r2"]);
  });
});

describe("searchRecords", () => {
  const rows = [rec("r1", { a: "hello", b: 1 }), rec("r2", { a: "world", b: 2 })];

  it("matches any cell, case-insensitively, and trims the query", () => {
    expect(searchRecords(rows, "  HELL ").map((r) => r.id)).toEqual(["r1"]);
    expect(searchRecords(rows, "2").map((r) => r.id)).toEqual(["r2"]);
  });

  it("an empty query keeps every row", () => {
    expect(searchRecords(rows, "   ")).toHaveLength(2);
  });
});

describe("coerceCellValue", () => {
  it("parses numbers, keeping an unparsable string visible", () => {
    const f: HkDataField = { key: "n", type: "number" };
    expect(coerceCellValue(f, "12.5")).toBe(12.5);
    expect(coerceCellValue(f, "abc")).toBe("abc");
    expect(coerceCellValue(f, "")).toBe("");
  });

  it("parses the boolean spellings", () => {
    const f: HkDataField = { key: "b", type: "boolean" };
    expect(coerceCellValue(f, "true")).toBe(true);
    expect(coerceCellValue(f, "1")).toBe(true);
    expect(coerceCellValue(f, "yes")).toBe(true);
    expect(coerceCellValue(f, "false")).toBe(false);
  });

  it("leaves select / status / text raw", () => {
    expect(coerceCellValue({ key: "s", type: "select" }, "OK")).toBe("OK");
    expect(coerceCellValue({ key: "t", type: "text" }, "  x ")).toBe("  x ");
  });
});

describe("CSV", () => {
  const fields: HkDataField[] = [
    { key: "name", label: "Name", type: "text" },
    { key: "n", label: "Count", type: "number" },
    { key: "flag", label: "Flag", type: "boolean" },
  ];

  it("writes the header from field LABELS and escapes commas/quotes/newlines", () => {
    const csv = tableToCsv(fields, [rec("r1", { name: 'a,b"c', n: 2, flag: true })]);
    expect(csv.split("\n")[0]).toBe("Name,Count,Flag");
    expect(csv.split("\n")[1]).toBe('"a,b""c",2,true');
  });

  it("round-trips through csvToRecords with type coercion", () => {
    const csv = tableToCsv(fields, [rec("r1", { name: "x", n: 7, flag: true }), rec("r2", { name: "y", n: 8, flag: false })]);
    const back = csvToRecords(csv, fields)!;
    expect(back.map((r) => ({ ...r.cells }))).toEqual([
      { name: "x", n: 7, flag: true },
      { name: "y", n: 8, flag: false },
    ]);
    // ids are generated, unique and stable within the parse
    expect(back.map((r) => r.id)).toEqual(["import-1", "import-2"]);
  });

  it("a lone header row (or empty text) is not a table", () => {
    expect(csvToRecords("Name,Count,Flag", fields)).toBeNull();
    expect(csvToRecords("", fields)).toBeNull();
  });

  it("maps a header back to a field KEY when labels are absent", () => {
    const bare: HkDataField[] = [{ key: "a", type: "number" }];
    const back = csvToRecords("a\n5", bare)!;
    expect(back[0]!.cells).toEqual({ a: 5 });
  });
});

describe("groupRecords / paginateRecords", () => {
  const rows = [rec("r1", { g: "A", n: 1 }), rec("r2", { g: "B", n: 2 }), rec("r3", { g: "A", n: 3 })];

  it("groups in first-seen order and keeps each group's row order", () => {
    expect(groupRecords(rows, "g")).toEqual([
      ["A", [rows[0], rows[2]]],
      ["B", [rows[1]]],
    ]);
  });

  it("puts a missing cell in the dash group and returns one group for a null key", () => {
    expect(groupRecords([rec("x", {})], "g")).toEqual([["—", [rec("x", {})]]]);
    expect(groupRecords(rows, null)).toEqual([["", rows]]);
  });

  it("paginates with 1-based pages and clamps out-of-range pages to []", () => {
    expect(paginateRecords(rows, 1, 2).map((r) => r.id)).toEqual(["r1", "r2"]);
    expect(paginateRecords(rows, 2, 2).map((r) => r.id)).toEqual(["r3"]);
    expect(paginateRecords(rows, 3, 2)).toEqual([]);
  });
});

describe("summaries", () => {
  const rows = [rec("r1", { n: 1 }), rec("r2", { n: 2 }), rec("r3", { n: "" }), rec("r4", { n: 4 })];

  it("sums / averages / counts / min / max while skipping blanks", () => {
    expect(summarizeField(rows, "n", "sum")).toBe(7);
    expect(summarizeField(rows, "n", "avg")).toBeCloseTo(7 / 3);
    expect(summarizeField(rows, "n", "count")).toBe(3);
    expect(summarizeField(rows, "n", "min")).toBe(1);
    expect(summarizeField(rows, "n", "max")).toBe(4);
  });

  it("an all-blank column summarizes as 0 (the caller decides whether to show it)", () => {
    expect(summarizeField([rec("r", { n: "" })], "n", "avg")).toBe(0);
  });

  it("summarizeColumns covers ONLY number fields that have a mode", () => {
    const fields: HkDataField[] = [
      { key: "n", type: "number" },
      { key: "t", type: "text" },
      { key: "m", type: "number" },
    ];
    const out = summarizeColumns(rows, fields, { n: "sum", t: "sum", m: undefined as never });
    expect(out).toEqual([{ key: "n", mode: "sum", value: 7 }]);
  });
});

describe("virtualizeRecords", () => {
  const rows = Array.from({ length: 100 }, (_, i) => rec(`r${i}`, { n: i }));

  it("returns the visible window plus the padding on both sides", () => {
    const v = virtualizeRecords(rows, 200, 100, 20, 2);
    // scrollTop 200 -> row 10; overscan 2 -> start 8; viewport 5 + 4 = 9 rows
    expect(v.rows.length).toBe(9);
    expect(v.rows[0]!.id).toBe("r8");
    expect(v.padTop).toBe(8 * 20);
    expect(v.padBottom).toBe((100 - 17) * 20);
    expect(v.totalHeight).toBe(2000);
  });

  it("clamps the window at the end of the list", () => {
    const v = virtualizeRecords(rows, 100000, 100, 20, 2);
    expect(v.rows[v.rows.length - 1]!.id).toBe("r99");
    expect(v.padBottom).toBe(0);
  });

  it("a list shorter than the viewport renders once with no padding", () => {
    const v = virtualizeRecords(rows.slice(0, 3), 0, 500, 20);
    expect(v.rows).toHaveLength(3);
    expect(v.padTop).toBe(0);
    expect(v.padBottom).toBe(0);
  });
});

describe("relations", () => {
  const targets = [rec("t1", { name: "Alpha" }), rec("t2", { name: "Beta" })];

  it("normalises single and multiple relation cells into id lists", () => {
    expect(relationCellIds("t1")).toEqual(["t1"]);
    expect(relationCellIds(["t1", "t2"])).toEqual(["t1", "t2"]);
    expect(relationCellIds("")).toEqual([]);
    expect(relationCellIds(undefined)).toEqual([]);
    expect(relationCellIds([1, "t1", ""])).toEqual(["t1"]);
  });

  it("resolves target records in cell order and drops unknown ids", () => {
    expect(relationTargetRecords(["t2", "nope", "t1"], targets).map((r) => r.id)).toEqual(["t2", "t1"]);
  });

  it("display text joins the label field and reads a dash when nothing resolves", () => {
    expect(relationDisplayText(["t2", "t1"], targets, "name")).toBe("Beta, Alpha");
    expect(relationDisplayText("t1", targets, undefined)).toBe("Alpha");
    expect(relationDisplayText("gone", targets, "name")).toBe("—");
  });

  it("counts reverse relations per target id", () => {
    const rows = [rec("a", { rel: ["t1", "t2"] }), rec("b", { rel: "t1" })];
    const counts = reverseRelationCounts(rows, "rel");
    expect(counts.get("t1")).toBe(2);
    expect(counts.get("t2")).toBe(1);
  });

  it("builds picker options from the target records", () => {
    expect(relationPickerOptions(targets, "name")).toEqual([
      { id: "t1", label: "Alpha" },
      { id: "t2", label: "Beta" },
    ]);
  });
});

describe("record-level visibility", () => {
  const rows = [rec("r1", {}), rec("r2", {}), rec("r3", {})];

  it("predicates answer per record id", () => {
    expect(isRowHidden("r2", ["r2"])).toBe(true);
    expect(isRowHidden("r1", ["r2"])).toBe(false);
    expect(isRowReadonly("r3", ["r3"])).toBe(true);
  });

  it("filterVisibleRecords drops hidden ids and keeps order", () => {
    expect(filterVisibleRecords(rows, ["r2"]).map((r) => r.id)).toEqual(["r1", "r3"]);
    expect(filterVisibleRecords(rows, [])).toBe(rows);
  });
});
