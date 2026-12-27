// HkDataTable's data layer — pure functions only.
//
// The component (HkDataTable) is a thin shell over these: sort, filter, CSV,
// grouping, pagination, summaries, virtualization windows and the relation
// helpers. Keeping them free of Vue and of the DOM is what makes the table's
// rules unit-testable; the formula engine is NOT here — it is the
// hikari-wasm-formula component, reached through `useFormula`.
//
// The field model is the Feishu/Airtable one: typed fields, stable record ids,
// cells addressed by field key. A relation cell stores the TARGET record id(s)
// only; resolving them is the consumer's hook (a table component cannot know
// what other tables exist).

import type { FormulaCell } from "../composables/useFormula";

/** The typed-field families a table column can carry. */
export type HkDataFieldType =
  | "text"
  | "number"
  | "select"
  | "multi-select"
  | "date"
  | "boolean"
  | "status"
  | "formula"
  | "relation";

/** A relation field's shape. `table` is the CONSUMER's own key for the
 *  target table (the component never resolves it — the resolver hooks do).
 *  `labelField` names the target field the display text reads. */
export interface HkDataRelationConfig {
  /** The CONSUMER's own key for the target table. Required: the component
   *  never resolves it (a resolver hook does), so a relation field that names
   *  no table is meaningless — and a payload that only carries the old
   *  `targetTable` name is rejected at the type level instead of silently
   *  rendering every cell as a dash. */
  table: string;
  multiple?: boolean;
  labelField?: string;
}

export interface HkDataField {
  /** Stable field key — the column identity and the cell address. */
  key: string;
  /** Display label; falls back to `key`. */
  label?: string;
  type: HkDataFieldType;
  /** Column width, as a CSS length ("8rem", "150px"); omitted = the column
   *  sizes to its content (HkTable's own column model). */
  width?: string;
  /** Horizontal alignment of the header and every cell in this column. */
  align?: "left" | "center" | "right";
  /** Allowed values for select / multi-select / status fields. */
  options?: string[];
  /** Formula expression for `formula` fields (`{{colKey}}` references). */
  formula?: string;
  /** Display format hint (a number format such as `"0.00"`); rendering is the
   *  consumer's. */
  format?: string;
  /** The cell must be non-empty before the record counts as complete. */
  required?: boolean;
  /** Cross-table reference shape (see [`HkDataRelationConfig`]). */
  relation?: HkDataRelationConfig;
}

export interface HkDataRecord {
  /** Stable row identity — the row address for edits. */
  id: string;
  cells: Record<string, unknown>;
}

/** A filter map: field key → expected value. A value present here must match
 *  (exact for enum-ish fields, case-insensitive substring otherwise); an
 *  empty value is ignored. */
export type HkDataFilter = Record<string, string>;

/** A cell range in the DISPLAY index space: rows over every page in the
 *  sorted, filtered order; columns in `fields` order. 0-based and inclusive
 *  on both ends. `kind` says what was picked: a rectangle of cells, whole
 *  rows (the columns then span the table), or whole columns (the rows span
 *  every record). */
export interface HkDataRange {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  kind: "cells" | "rows" | "cols";
}

/** Normalised so r1 <= r2 and c1 <= c2 (a drag that went up or left). */
export function normalizeRange(r1: number, c1: number, r2: number, c2: number, kind: HkDataRange["kind"]): HkDataRange {
  return {
    r1: Math.min(r1, r2),
    c1: Math.min(c1, c2),
    r2: Math.max(r1, r2),
    c2: Math.max(c1, c2),
    kind,
  };
}

/** Does the range cover the cell at (row, col)? A row pick covers every
 *  column, a column pick every row. */
export function rangeCovers(range: HkDataRange, row: number, col: number): boolean {
  if (range.kind === "rows") return row >= range.r1 && row <= range.r2;
  if (range.kind === "cols") return col >= range.c1 && col <= range.c2;
  return row >= range.r1 && row <= range.r2 && col >= range.c1 && col <= range.c2;
}

/** The page's offset into the filtered set (`0` without pagination). */
export function pageOffsetOf(page: number, pageSize: number): number {
  return pageSize > 0 ? (page - 1) * pageSize : 0;
}

/** A virtual window's first row, derived from the window's own pad — the
 *  same arithmetic `virtualizeRecords` used, so the two can never disagree. */
export function windowStartOf(padTop: number, rowHeight: number): number {
  return Math.round(padTop / Math.max(1, rowHeight));
}

/** The visible row window as GLOBAL display indices: the window's first
 *  row plus the page's offset into the filtered set. */
export function globalWindow(page: number, pageSize: number, windowStart: number, windowEnd: number): { r1: number; r2: number } | null {
  // An empty window (no records, or a page past the last one) is no band:
  // its end would sit before its start.
  if (windowEnd < windowStart) return null;
  const offset = pageOffsetOf(page, pageSize);
  return { r1: offset + windowStart, r2: offset + windowEnd };
}

export type HkDataSummaryMode = "sum" | "avg" | "count" | "min" | "max";

/** One entry of a table's sort STACK: the field plus its direction. The
 *  array order IS the priority order (index 0 = primary), which is what a
 *  multi-column sort needs and what the component emits as
 *  `update:multiSort` / `sorts-change`. */
export interface HkDataSort {
  field: string;
  direction: "asc" | "desc";
}

/** A stack entry resolved for comparison: the field key, its direction and
 *  the OPTIONAL field descriptor that makes the comparison type-aware (a
 *  formula column passes the runtime type its displayed values have). */
export interface HkDataSortColumn {
  fieldKey: string;
  direction: "asc" | "desc";
  descriptor?: HkDataField;
}

export interface HkDataColumnSummary {
  key: string;
  mode: HkDataSummaryMode;
  value: number;
}

// ── sorting ───────────────────────────────────────────────────────────────

/** Type-aware comparison: numbers numerically, booleans as 0/1, everything
 *  else as a numeric-aware locale string compare. */
function compareValues(a: unknown, b: unknown, type?: HkDataFieldType): number {
  if (type === "number") {
    const na = typeof a === "number" ? a : parseFloat(String(a ?? ""));
    const nb = typeof b === "number" ? b : parseFloat(String(b ?? ""));
    if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
  }
  if (type === "boolean") {
    return Number(Boolean(a)) - Number(Boolean(b));
  }
  return String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true });
}

/** Sort a copy of `records` by one field. `field` supplies the type-aware
 *  comparison; without it the compare is the string one (a consumer sorting a
 *  column it did not type). A null key returns the list unchanged. */
export function sortRecords(
  records: HkDataRecord[],
  fieldKey: string | null,
  direction: "asc" | "desc",
  field?: HkDataField,
): HkDataRecord[] {
  if (!fieldKey) return [...records];
  const dir = direction === "asc" ? 1 : -1;
  return [...records].sort(
    (a, b) => dir * compareValues(a.cells[fieldKey], b.cells[fieldKey], field?.type),
  );
}

/** Sort a copy of `records` by a whole STACK: entries are compared in array
 *  order (index 0 = primary), each with its own direction and typed
 *  comparison, and the first non-zero comparison decides the row. Ties fall
 *  through to the next entry and finally to the input order (Array.sort is
 *  stable), so a two-column sort is lexicographic, not a re-sort of the
 *  first key only. An empty stack returns a copy unchanged. */
export function sortRecordsBy(
  records: HkDataRecord[],
  sorts: readonly HkDataSortColumn[],
): HkDataRecord[] {
  if (sorts.length === 0) return [...records];
  return [...records].sort((a, b) => {
    for (const sort of sorts) {
      const dir = sort.direction === "asc" ? 1 : -1;
      const compared =
        compareValues(a.cells[sort.fieldKey], b.cells[sort.fieldKey], sort.descriptor?.type) * dir;
      if (compared !== 0) return compared;
    }
    return 0;
  });
}

// ── filtering & search ────────────────────────────────────────────────────

export function filterRecords(
  records: HkDataRecord[],
  filters: HkDataFilter,
  fields: HkDataField[],
): HkDataRecord[] {
  const active = Object.entries(filters).filter(([, v]) => v.trim().length > 0);
  if (active.length === 0) return [...records];

  return records.filter((record) =>
    active.every(([key, expected]) => {
      const field = fields.find((f) => f.key === key);
      const value = record.cells[key];
      if (field?.type === "select" || field?.type === "status" || field?.type === "boolean") {
        return String(value ?? "") === expected;
      }
      return String(value ?? "").toLowerCase().includes(expected.toLowerCase());
    }),
  );
}

/** Free-text search across every cell (stringified, case-insensitive). */
export function searchRecords(records: HkDataRecord[], query: string): HkDataRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...records];
  return records.filter((record) =>
    Object.values(record.cells).some((v) => String(v ?? "").toLowerCase().includes(q)),
  );
}

// ── cell coercion ─────────────────────────────────────────────────────────

/** Best-effort parse of an editor's string into the field's typed value.
 *  A number that does not parse stays the raw string (visible, not silently
 *  0); a boolean accepts the usual spellings case-insensitively and a blank
 *  stays blank; select/status/date are trimmed; multi-select (and a
 *  `multiple` relation) splits on commas into an array. */
export function coerceCellValue(field: HkDataField, raw: string): unknown {
  const text = raw.trim();
  switch (field.type) {
    case "number": {
      // An empty editor stays empty (never a silent 0).
      if (text === "") return raw;
      const n = Number(text);
      return Number.isFinite(n) ? n : raw;
    }
    case "boolean": {
      if (text === "") return raw;
      const s = text.toLowerCase();
      return s === "true" || s === "1" || s === "yes";
    }
    case "select":
    case "status":
      return text;
    case "multi-select":
      return text === "" ? [] : text.split(",").map((v) => v.trim()).filter((v) => v !== "");
    case "relation":
      if (text === "") return field.relation?.multiple ? [] : "";
      return field.relation?.multiple ? text.split(",").map((v) => v.trim()).filter((v) => v !== "") : text;
    case "date":
      return text;
    default:
      return raw;
  }
}

// ── CSV ───────────────────────────────────────────────────────────────────

function csvEscape(value: unknown): string {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

/** Serialize fields + records to CSV; the header row uses field LABELS. */
export function tableToCsv(fields: HkDataField[], records: HkDataRecord[]): string {
  const header = fields.map((f) => csvEscape(f.label ?? f.key)).join(",");
  const rows = records.map((r) =>
    fields.map((f) => csvEscape(r.cells[f.key] ?? "")).join(","),
  );
  return [header, ...rows].join("\n");
}

/**
 * Parse CSV into records, mapping header labels back to field keys and
 * coercing each cell by its field's type. Returns null when the text has no
 * data row (a lone header is not a table).
 *
 * Quotes are honoured ACROSS newlines: a quoted field may contain commas,
 * quotes (doubled) and line breaks, which is what makes the export side's
 * escapes round-trip. A UTF-8 BOM is stripped and header labels are trimmed.
 *
 * KNOWN LIMIT: a table with ONE field cannot round-trip a record whose cell
 * is blank — its CSV line is indistinguishable from an empty line, so it
 * comes back as no record. A multi-field record whose cells are all blank
 * round-trips fine (the separators keep it a data line).
 */
export function csvToRecords(
  csv: string,
  fields: HkDataField[],
  /** Row-id prefix. A second import into the SAME table must pass a distinct
   *  prefix: ids are the row address for edits, so `import-1` twice would make
   *  two rows indistinguishable. */
  idPrefix = "import",
): HkDataRecord[] | null {
  const rows = parseCsv(csv.replace(/^\uFEFF/, ""));
  if (rows.length < 2) return null;
  const header = rows[0]!.map((label) => label.trim());
  const byLabel = new Map(fields.map((f) => [(f.label ?? f.key).trim(), f.key]));
  const keyFor = (label: string) => byLabel.get(label) ?? byLabel.get(label.trim()) ?? label;

  return rows.slice(1).map((cells, i) => {
    const record: Record<string, unknown> = {};
    header.forEach((label, ci) => {
      const key = keyFor(label);
      const field = fields.find((f) => f.key === key);
      record[key] = field ? coerceCellValue(field, cells[ci] ?? "") : (cells[ci] ?? "");
    });
    return { id: `${idPrefix}-${i + 1}`, cells: record };
  });
}

/** Split CSV text into records; a newline inside a quoted field is data. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (inQuotes) {
      // Inside quotes only a doubled quote is special; `\r` / `\n` are data
      // and survive the round-trip verbatim.
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      // A line break outside quotes ends the record (`\r\n` counts once).
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  // A line of separators (`,`) is a DATA record with empty cells; only a
  // genuinely blank line (no content and no separator) is skipped.
  return rows.filter((r) => r.length > 1 || r[0] !== "");
}

// ── grouping & pagination ────────────────────────────────────────────────

/** Group records by a field key, in first-seen order. A null key returns the
 *  whole list under one empty group — sharing the input array's identity,
 *  since grouping by nothing copies nothing. */
export function groupRecords(
  records: HkDataRecord[],
  fieldKey: string | null,
): Array<[string, HkDataRecord[]]> {
  if (!fieldKey) return [[ "", records ]];
  const map = new Map<string, HkDataRecord[]>();
  for (const record of records) {
    const key = String(record.cells[fieldKey] ?? "—");
    const list = map.get(key) ?? [];
    list.push(record);
    map.set(key, list);
  }
  return [...map.entries()];
}

/** The slice for one 1-based page. */
export function paginateRecords(
  records: HkDataRecord[],
  page: number,
  pageSize: number,
): HkDataRecord[] {
  // A page is 1-based; a zero/negative/fractional page or size is out of
  // range rather than "the first page" (an off-by-one a caller would not see).
  if (!Number.isInteger(page) || page < 1) return [];
  if (!Number.isInteger(pageSize) || pageSize < 1) return [];
  const start = (page - 1) * pageSize;
  return records.slice(start, start + pageSize);
}

// ── summaries ────────────────────────────────────────────────────────────

/** Summary value over one numeric-ish field. Blanks and unparsable values are
 *  skipped; an empty column summarizes as 0 (the caller decides whether to
 *  render it). */
export function summarizeField(
  records: HkDataRecord[],
  fieldKey: string,
  mode: HkDataSummaryMode,
): number {
  const nums = records
    .map((r) => {
      const v = r.cells[fieldKey];
      const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
      return Number.isFinite(n) ? n : NaN;
    })
    .filter((n) => !Number.isNaN(n));
  if (nums.length === 0) return 0;
  switch (mode) {
    case "sum":
      return nums.reduce((a, b) => a + b, 0);
    case "avg":
      return nums.reduce((a, b) => a + b, 0) / nums.length;
    case "count":
      return nums.length;
    case "min":
      return Math.min(...nums);
    case "max":
      return Math.max(...nums);
  }
}

/** Summaries for every NUMBER field with a configured mode (a mode on a
 *  non-number field is ignored — a text column has no sum). */
export function summarizeColumns(
  records: HkDataRecord[],
  fields: HkDataField[],
  modes: Record<string, HkDataSummaryMode>,
): HkDataColumnSummary[] {
  const out: HkDataColumnSummary[] = [];
  for (const field of fields) {
    const mode = modes[field.key];
    if (!mode || field.type !== "number") continue;
    out.push({ key: field.key, mode, value: summarizeField(records, field.key, mode) });
  }
  return out;
}

// ── virtualization ───────────────────────────────────────────────────────

/** The window of records a fixed-row-height viewport shows, plus the padding
 *  heights above and below it. `overscan` rows render beyond each edge so a
 *  fast scroll does not show a blank band. */
export function virtualizeRecords(
  records: HkDataRecord[],
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  overscan = 6,
): { rows: HkDataRecord[]; padTop: number; padBottom: number; totalHeight: number } {
  // A non-positive viewport or row height cannot produce a window (the math
  // divides by zero and renders nothing): fall back to the plain table.
  if (!(viewportHeight > 0) || !(rowHeight > 0)) {
    return { rows: [...records], padTop: 0, padBottom: 0, totalHeight: records.length * Math.max(rowHeight, 0) };
  }
  const totalHeight = records.length * rowHeight;
  const visibleCount = Math.ceil(viewportHeight / rowHeight) + overscan * 2;
  const maxStart = Math.max(0, records.length - visibleCount);
  const startIdx = Math.min(maxStart, Math.max(0, Math.floor(scrollTop / rowHeight) - overscan));
  const endIdx = Math.min(records.length, startIdx + visibleCount);
  return {
    rows: records.slice(startIdx, endIdx),
    padTop: startIdx * rowHeight,
    padBottom: Math.max(0, (records.length - endIdx) * rowHeight),
    totalHeight,
  };
}

// ── relations ────────────────────────────────────────────────────────────

/** Normalise a relation cell into a list of target record ids (empty for an
 *  unset cell). A single-value field stores a string, a multiple one an
 *  array — both are accepted. */
export function relationCellIds(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((v): v is string => typeof v === "string" && v.length > 0);
  }
  if (typeof value === "string" && value.length > 0) return [value];
  return [];
}

/** The target records a relation cell points at, in cell order. */
export function relationTargetRecords(
  value: unknown,
  targetRecords: HkDataRecord[],
): HkDataRecord[] {
  const ids = relationCellIds(value);
  if (ids.length === 0 || targetRecords.length === 0) return [];
  const byId = new Map(targetRecords.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter((r): r is HkDataRecord => r !== undefined);
}

function firstFieldKey(targetRecords: HkDataRecord[]): string {
  const first = targetRecords[0];
  return first ? Object.keys(first.cells)[0] ?? "" : "";
}

/** Display text for a relation cell — the label field of each target record,
 *  comma-joined, "—" when nothing resolves. */
export function relationDisplayText(
  value: unknown,
  targetRecords: HkDataRecord[],
  labelField: string | undefined,
): string {
  const targets = relationTargetRecords(value, targetRecords);
  if (targets.length === 0) return "—";
  const key = labelField ?? firstFieldKey(targetRecords);
  return targets
    .map((r) => {
      const v = key ? r.cells[key] : undefined;
      return v === undefined || v === null || v === "" ? "—" : String(v);
    })
    .join(", ");
}

/** How many records point at each target id through one relation field. */
export function reverseRelationCounts(
  records: HkDataRecord[],
  relationFieldKey: string,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const record of records) {
    for (const id of relationCellIds(record.cells[relationFieldKey])) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return counts;
}

/** Picker options for a relation field: every target record id + label. */
export function relationPickerOptions(
  targetRecords: HkDataRecord[],
  labelField: string | undefined,
): Array<{ id: string; label: string }> {
  const key = labelField ?? firstFieldKey(targetRecords);
  return targetRecords.map((r) => {
    const v = key ? r.cells[key] : undefined;
    const label = v === undefined || v === null || v === "" ? "—" : String(v);
    return { id: r.id, label };
  });
}

// ── formula projection ───────────────────────────────────────────────────

/** Project a record's cells onto the formula engine's value domain.
 *
 * `HkDataRecord.cells` is `unknown` (a relation/multi-select cell is an
 * ARRAY), while `evalFormula` takes `Record<string, FormulaCell>` (text /
 * number / boolean / blank). A relation or multi-select cell joins with `,`
 * — the same text the CSV carries — and an object (never a valid cell) reads
 * as blank rather than leaking `[object Object]` into a formula. */
export function toFormulaCells(record: HkDataRecord): Record<string, FormulaCell> {
  const out: Record<string, FormulaCell> = {};
  for (const [key, value] of Object.entries(record.cells)) {
    if (value === null || value === undefined) out[key] = null;
    else if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") out[key] = value;
    else if (Array.isArray(value)) out[key] = value.map((v) => String(v)).join(",");
    else out[key] = null;
  }
  return out;
}

// ── record-level visibility ──────────────────────────────────────────────

export function isRowHidden(recordId: string, hiddenRowIds: string[]): boolean {
  return hiddenRowIds.includes(recordId);
}

export function isRowReadonly(recordId: string, readonlyRowIds: string[]): boolean {
  return readonlyRowIds.includes(recordId);
}

/** Drop the records a permission hook hides, keeping order. With an empty
 *  list the SAME array is returned: a filter that hides nothing is a no-op
 *  by identity as well as by value. */
export function filterVisibleRecords(
  records: HkDataRecord[],
  hiddenRowIds: string[],
): HkDataRecord[] {
  if (hiddenRowIds.length === 0) return records;
  const hidden = new Set(hiddenRowIds);
  return records.filter((r) => !hidden.has(r.id));
}
