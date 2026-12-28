import { Check } from "lucide-vue-next";

import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  nextTick,
  provide,
  ref,
  watch,
  type PropType,
  type Slot,
  type Slots,
} from "vue";

import { evalFormulaBatch, type FormulaCell, type FormulaResult } from "../composables/useFormula";
import { useI18n } from "../i18n/context";
import HkTable from "./HkTable";
import type { HkTableRow } from "./HkTable";
import type { HkTableSection } from "./HkTable";
import HkPagination from "./HkPagination";
import HkScrollProgressDock, { HK_SCROLL_PROGRESS_HOST, HK_SCROLL_PROGRESS_VIEWPORT } from "./HkScrollProgressDock";
import {
  coerceCellValue,
  filterRecords,
  paginateRecords,
  relationCellIds,
  searchRecords,
  sortRecordsBy,
  summarizeColumns,
  toFormulaCells,
  virtualizeRecords,
  type HkDataField,
  type HkDataFieldType,
  type HkDataFilter,
  type HkDataRange,
  type HkDataRecord,
  type HkDataSort,
  type HkDataSummaryMode,
  globalWindow,
  normalizeRange,
  pageOffsetOf,
  rangeCovers,
  windowStartOf,
} from "./HkDataTable.ops";
import "./HkDataTable.scss";

/** A short glyph per field family — the header's type hint. A consumer can
 *  replace the header LABEL through its own `header-<key>` slot (it then
 *  receives this table's live sort state); this glyph is only the default
 *  so a table is readable with nothing configured. */
const TYPE_GLYPH: Record<HkDataFieldType, string> = {
  text: "A",
  number: "#",
  select: "▾",
  "multi-select": "☰",
  date: "◷",
  boolean: "☑",
  status: "●",
  formula: "ƒ",
  relation: "⇄",
};

/** The cell a formula result reads as. A typed error keeps its code in
 *  `title` (hover) rather than painting the row red. */
function formulaText(result: FormulaResult | undefined): string {
  if (!result) return "…";
  if (!result.ok) return "⚠";
  return result.value === null ? "" : String(result.value);
}

export default defineComponent({
  name: "HkDataTable",
  props: {
    /** The typed field model. Order is column order. */
    fields: { type: Array as PropType<HkDataField[]>, required: true },
    records: { type: Array as PropType<readonly HkDataRecord[]>, default: () => [] },
    size: { type: String as PropType<"sm" | "md" | "lg">, default: "md" },
    bordered: { type: Boolean, default: false },
    striped: { type: Boolean, default: false },
    hover: { type: Boolean, default: false },
    stickyHeader: { type: Boolean, default: false },
    /** Inline editing: double-click a cell (or focus it and press Enter / F2),
     *  commit with Enter or blur, cancel with Escape — both keys are consumed,
     *  so a host form does not submit and an enclosing dialog does not close.
     *  The table is CONTROLLED: an edit emits `update:records`; a consumer
     *  that ignores the event keeps the old value. Formula cells are never
     *  editable. A relation cell edits as plain text (target ids,
     *  comma-separated) — a host that wants a picker supplies its own
     *  `cell-<key>` slot. */
    editable: { type: Boolean, default: false },
    /** Free-text filter applied before the type filters. */
    search: { type: String, default: "" },
    /** Per-field filters (see `HkDataFilter` in the ops layer). */
    filters: { type: Object as PropType<HkDataFilter>, default: () => ({}) },
    emptyText: { type: String, default: undefined },
    /** Relation display hook: the consumer resolves its own tables and
     *  returns the text for a cell. Without it a relation cell falls back
     *  to the raw target id(s). The hook's text is also what search,
     *  filters and the sort see for a relation column. A throwing hook
     *  degrades to the id fallback rather than breaking the render. */
    relationDisplay: {
      type: Function as PropType<(field: HkDataField, value: unknown) => string>,
      default: undefined,
    },
    caption: { type: String, default: undefined },
    copyCells: { type: Boolean, default: false },
    /** Group the rows under band rows keyed by this field (HkTable's
     *  `sections`). Grouping reads the DISPLAYED value (a formula result, a
     *  relation's text — the same value search, filters and the sort read);
     *  null, undefined, "" and a literal dash share one band, so the
     *  section keys stay unique. Groups keep the order of first appearance.
     *  Ungrouped is the default. Grouping renders every row of the page, so
     *  it turns the virtual WINDOW off; a `virtual.height` still gives the
     *  grouped rows the fixed-height scroll viewport (see `virtual`). */
    groupBy: { type: String as PropType<string | null>, default: null },
    /** Collapsible section bodies (2026-12-24): forwarded to HkTable's
     *  `collapsibleSections` / `collapsedSections` / `defaultCollapsedSections`.
     *  `v-model:collapsedSections` reports the whole next collapsed-key list;
     *  `section-toggle` carries the one pressed key. */
    collapsibleSections: { type: Boolean, default: false },
    collapsedSections: { type: Array as PropType<readonly string[]>, default: undefined },
    defaultCollapsedSections: { type: Array as PropType<readonly string[]>, default: undefined },
    /** Render section bands as one cell per column (HkTable `sectionCells`),
     *  so a `section-<key>` slot lines up under its own column header. */
    sectionCells: { type: Boolean, default: false },
    /** Rows per page; `0` disables pagination. The host owns `page`. */
    pageSize: { type: Number, default: 0 },
    /** The current 1-based page (v-model:page). The host owns it: a page
     *  past the last one renders the empty state (the component never
     *  clamps the number it was given). */
    page: { type: Number, default: 1 },
    /** A fixed-row-height window: only the visible slice renders, with
     *  spacers above and below keeping the scroll height. `height` is the
     *  viewport's height in px.
     *
     *  Two cases render EVERY row inside the same fixed-height
     *  `.hk-data-table__viewport` instead of a window: `groupBy` (a section
     *  band must stay attached to its rows, and a sectioned table's rows are
     *  not the page's flat index space) and `scrollDock` (the range pill
     *  counts rows in the DOM, so a windowed table would report the window,
     *  not the list). A non-positive `height` falls back to the plain table;
     *  a non-positive `rowHeight` only turns the WINDOW off — a grouped or
     *  docked table still renders every row inside the fixed-height viewport. */
    virtual: {
      type: Object as PropType<{ height: number; rowHeight: number; overscan?: number }>,
      default: undefined,
    },
    /** Per-field summaries rendered in a footer row (sum / avg / count /
    *  min / max). Only number fields take a mode; the values cover every
     *  row the search and filters let through (all pages). `count` counts
     *  the cells a number can be read from, not the rows. A fraction is
     *  rounded to 6 decimals (0.1 + 0.2 prints 0.3); a `footer-<key>` slot
     *  overrides one cell, and any footer slot renders the footer row even
     *  without `summaries`. */
    summaries: { type: Object as PropType<Record<string, HkDataSummaryMode>>, default: undefined },
    /** A CONTROLLED multi-column sort stack (v-model:multiSort), highest
     *  priority first: the table sorts by the whole stack, and a header click
     *  cycles THAT column's own asc -> desc -> off state WITHOUT clearing the
     *  others. Omit both `multiSort` and `defaultSort` for the legacy
     *  single-column contract (a header click replaces the active column).
     *  The host owns the array: the component emits `update:multiSort` and
     *  never mutates what it was handed. */
    multiSort: { type: Array as PropType<HkDataSort[]>, default: undefined },
    /** The initial sort stack for an UNCONTROLLED table (the same shape and
     *  priority order as `multiSort`). Providing it switches the table into
     *  multi-column mode from the first render (a dashboard can open sorted
     *  memory-desc then cpu-desc with no click). Ignored while `multiSort` is
     *  passed — the controlled stack wins. */
    defaultSort: { type: Array as PropType<HkDataSort[]>, default: undefined },
    /** Mount a HkScrollProgressDock over this table's own fixed-height
     *  viewport (`virtual.height`): scrolling then floats the standard
     *  transient "Rows 11 -> 20 of 40" pill over the table, with HkTable's
     *  `total` set to the LOADED rows. Requires `virtual`; wired once at
     *  setup like the dock's own gates.
     *
     *  The dock explicitly takes over this bounded viewport, so the
     *  document shell's page-level fallback dock cannot stand it down. */
    scrollDock: { type: Boolean, default: false },
    /** Cell range selection (the 2026-12-26 report-media ruling's T1b).
     *  Off: nothing changes. On: a press on a cell anchors a rectangle a
     *  drag extends; Shift+press on a header picks whole columns (a plain
     *  header press still sorts); a press on the row-head strip picks whole
     *  rows. The selection is reported through `update:range` (v-model)
     *  in the DISPLAY index space — rows over every page in the sorted,
     *  filtered order, columns in `fields` order — so a host maps it back
     *  to its own coordinates (a sheet's A1 range) without caring how the
     *  table paged or windowed the data. `mode` narrows what may be
     *  picked. */
    rangeSelect: {
      type: Object as PropType<{ mode: "cells" | "rows" | "cols" | "any" }>,
      default: undefined,
    },
    /** The selection (v-model:range); `null` = nothing selected. */
    range: { type: Object as PropType<HkDataRange | null>, default: undefined },
  },
  emits: {
    "update:records": (_records: HkDataRecord[]) => true,
    /** One cell changed (after coercion). Carries the record as it now is. */
    "cell-change": (_payload: { record: HkDataRecord; field: HkDataField; value: unknown }) => true,
    "sort-change": (_payload: { field: string | null; direction: "asc" | "desc" }) => true,
    /** The whole sort stack after a header toggle, priority first. */
    "update:multiSort": (_sorts: HkDataSort[]) => true,
    /** The whole sort stack after a header toggle, priority first. Emitted in
     *  both the controlled and the uncontrolled multi-sort mode. */
    "sorts-change": (_sorts: HkDataSort[]) => true,
    /** The pager asked for a page (v-model:page); the host applies it. */
    "update:page": (_page: number) => true,
    /** The whole collapsed-keys list after a section disclosure toggle. */
    "update:collapsedSections": (_keys: string[]) => true,
    /** A section band's disclosure control was pressed. */
    "section-toggle": (_payload: { key: string; collapsed: boolean }) => true,
    /** The selection changed (v-model:range). */
    "update:range": (_range: HkDataRange | null) => true,
    /** The windowed rows as GLOBAL display indices (`r1..r2`, inclusive),
     *  re-emitted whenever the window moves — a host fetching a large
     *  sheet on demand prefetches the band it names. */
    "visible-range": (_window: { r1: number; r2: number }) => true,
  },
  setup(props, { emit, slots }) {
    /** The UNCONTROLLED sort stack (priority first). A `defaultSort` seeds
     *  it once; while `multiSort` is passed the controlled stack wins and
     *  this ref is never written. */
    const internalSorts = ref<HkDataSort[]>(props.defaultSort ? props.defaultSort.map(copySort) : []);
    /** Vue admits `null` for an optional Array prop, so `null` means the
     *  prop was not really passed — a bare `!== undefined` guard would hand
     *  `null` to `.filter` and throw the whole render. */
    const hasSort = (value: unknown): boolean => value !== undefined && value !== null;
    /** Multi-column mode is opted into by EITHER sort prop: with neither, the
     *  legacy single-column tri-state contract (a new column replaces the
     *  active one) is untouched. */
    const multiSortMode = computed(() => hasSort(props.multiSort) || hasSort(props.defaultSort));
    /** The controlled stack, only when the host really passed an array. */
    const activeSorts = computed<HkDataSort[]>(() =>
      Array.isArray(props.multiSort) ? props.multiSort : internalSorts.value,
    );
    const editing = ref<{ id: string; key: string } | null>(null);

    /** Copy so neither the host's array nor the emitted payload aliases our
     *  own state (a consumer that mutates what it was handed must not move a
     *  sort the table still holds). */
    function copySort(sort: HkDataSort): HkDataSort {
      return { field: sort.field, direction: sort.direction };
    }

    /** Formula results, keyed by `recordId NUL fieldKey`. */
    const formulaResults = ref<Record<string, FormulaResult>>({});
    let formulaGeneration = 0;

    watch(
      () => [props.records, props.fields] as const,
      async () => {
        const gen = ++formulaGeneration;
        const items: Array<{ key: string; formula: string; cells: Record<string, FormulaCell> }> = [];
        for (const record of props.records) {
          for (const field of props.fields) {
            if (field.type !== "formula") continue;
            items.push({
              key: formulaKey(record.id, field.key),
              formula: field.formula ?? "",
              cells: toFormulaCells(record),
            });
          }
        }
        if (items.length === 0) {
          formulaResults.value = {};
          return;
        }
        const results = await evalFormulaBatch(items.map((i) => ({ formula: i.formula, cells: i.cells })));
        if (gen !== formulaGeneration) return;
        const map: Record<string, FormulaResult> = {};
        items.forEach((item, index) => {
          map[item.key] = results[index]!;
        });
        formulaResults.value = map;
      },
      { immediate: true, deep: true },
    );

    function formulaKey(id: string, key: string): string {
      return id + "\u0000" + key;
    }

    const fieldFor = (key: string | null): HkDataField | undefined =>
      key === null ? undefined : props.fields.find((f) => f.key === key);

    /** What a record READS AS, field by field: the raw cell for most types,
    *  the computed value for a formula field, the display text for a
    *  relation. Search, filters and the sort run over THESE values so a
    *  formula column sorts by its result (not by nothing) and a relation
    *  column by what the user sees. */
    const displayRecord = (record: HkDataRecord): HkDataRecord => {
      const cells: Record<string, unknown> = {};
      for (const field of props.fields) {
        cells[field.key] = displayValue(record, field);
      }
      return { id: record.id, cells };
    };

    /** The sort stack actually applied: entries whose column no longer exists
     *  are dropped (a controlled stack the host has not pruned yet must not
     *  keep ordering rows invisibly), and a duplicated field keeps its FIRST
     *  (higher-priority) entry only. */
    const sortsInEffect = computed<HkDataSort[]>(() => {
      const seen = new Set<string>();
      return activeSorts.value.filter((sort) => {
        if (seen.has(sort.field) || !fieldFor(sort.field)) return false;
        seen.add(sort.field);
        return true;
      });
    });

    /** What the table actually shows: search -> filters -> typed sort, all
    *  over the displayed values. The whole sort STACK runs lexicographically:
    *  index 0 compares first and only a tie reaches the next entry. */
    const visibleRecords = computed<HkDataRecord[]>(() => {
      const shown = (props.records as HkDataRecord[]).map((record) => ({ record, view: displayRecord(record) }));
      const views = shown.map((pair) => pair.view);
      const searched = new Set(searchRecords(views, props.search).map((view) => view.id));
      const filtered = new Set(filterRecords(views, props.filters, props.fields).map((view) => view.id));
      const kept = shown.filter((pair) => searched.has(pair.view.id) && filtered.has(pair.view.id)).map((pair) => pair.record);
      const decorated = kept.map((record) => ({ record, view: displayRecord(record) }));
      const sorts = sortsInEffect.value;
      if (sorts.length === 0) return decorated.map((pair) => pair.record);
      // A formula or relation column is compared by what its DISPLAYED value
      // is (a numeric result numerically, a boolean as 0/1), not by the
      // field's declared type — `formula` would otherwise fall to a string
      // collation and put -1 before -2.
      const order = sortRecordsBy(
        decorated.map((pair) => pair.view),
        sorts.map((sort) => ({
          fieldKey: sort.field,
          direction: sort.direction,
          descriptor: displayedSortType(fieldFor(sort.field), decorated.map((pair) => pair.view.cells[sort.field])),
        })),
      ).map((view) => view.id);
      const byId = new Map(decorated.map((pair) => [pair.view.id, pair.record]));
      return order.map((id) => byId.get(id)!).filter((r): r is HkDataRecord => r !== undefined);
    });

    /** The descriptor the sort compares under: the field itself, except that
     *  a formula column takes the runtime type of its values when they agree
     *  (all numbers -> number, all booleans -> boolean); anything mixed or
     *  textual compares as text. */
    function displayedSortType(field: HkDataField | undefined, values: unknown[]): HkDataField | undefined {
      if (!field || field.type !== "formula") return field;
      const present = values.filter((v) => v !== null && v !== undefined);
      if (present.length > 0 && present.every((v) => typeof v === "number")) return { key: field.key, type: "number" };
      if (present.length > 0 && present.every((v) => typeof v === "boolean")) return { key: field.key, type: "boolean" };
      return { key: field.key, type: "text" };
    }

    /** Position of a field in the EFFECTIVE stack (-1 when inactive): a
     *  controlled entry whose column no longer exists, or a duplicate, is
     *  dropped before sorting — so the header must not badge it as sorting. */
    function sortIndexFor(key: string): number {
      return sortsInEffect.value.findIndex((sort) => sort.field === key);
    }

    /** Cycle ONE column's tri-state: absent -> asc -> desc -> absent.
     *  In multi-column mode the other active columns are RETAINED and a new
     *  column joins at the END of the stack (lowest priority); in the legacy
     *  single-column mode a new column REPLACES the active one, exactly as
     *  the table always behaved. */
    function toggleSort(key: string): void {
      const current = activeSorts.value;
      const index = current.findIndex((sort) => sort.field === key);
      let next: HkDataSort[];
      if (index < 0) {
        next = multiSortMode.value
          ? [...current.map(copySort), { field: key, direction: "asc" }]
          : [{ field: key, direction: "asc" }];
      } else if (current[index]!.direction === "asc") {
        next = current.map((sort, position) =>
          position === index ? { field: key, direction: "desc" } : copySort(sort),
        );
      } else {
        next = current.filter((_, position) => position !== index).map(copySort);
      }
      commitSorts(next);
    }

    /** Write the next stack back (uncontrolled only) and tell the host.
     *  `sort-change` keeps its historic single-field shape by reporting the
     *  stack's PRIMARY entry — identical to the old event in single-column
     *  mode, and stable ("the file, then the size") for a multi-column host. */
    function commitSorts(next: HkDataSort[]): void {
      if (!Array.isArray(props.multiSort)) internalSorts.value = next;
      if (multiSortMode.value) {
        emit("update:multiSort", next.map(copySort));
        emit("sorts-change", next.map(copySort));
      }
      emit("sort-change", {
        field: next[0]?.field ?? null,
        direction: next[0]?.direction ?? "asc",
      });
    }

    // A sort whose column disappeared must not keep ordering rows invisibly:
    // an uncontrolled stack drops the departed entries (the applied stack
    // already ignores them, controlled ones included).
    watch(
      () => props.fields,
      (fields) => {
        if (Array.isArray(props.multiSort)) return;
        const kept = internalSorts.value.filter((sort) => fields.some((field) => field.key === sort.field));
        if (kept.length !== internalSorts.value.length) internalSorts.value = kept;
      },
      { deep: true },
    );

    // Field geometry (width / align) is HkTable's column model; the typed
    // field only carries it when the call site wants one.
    const columns = computed(() => [
      ...(rowHeadColumn.value ? [rowHeadColumn.value] : []),
      ...props.fields.map((field) => ({
        key: field.key,
        title: field.label ?? field.key,
        width: field.width,
        align: field.align,
      })),
    ]);
    /** The row-head cell: a plain strip the press reads. Rendered through
     *  the column's own cell slot so HkTable needs to know nothing about it. */
    const ROW_HEAD_SLOT = "cell-__range_row_head";

    /** The page count for the pager (1 when pagination is off). */
    const pageCount = computed(() =>
      props.pageSize > 0 ? Math.max(1, Math.ceil(visibleRecords.value.length / props.pageSize)) : 1,
    );

    /** Rows after pagination: the whole filtered set when pageSize is 0. */
    const pagedRecords = computed<HkDataRecord[]>(() =>
      props.pageSize > 0
        ? paginateRecords(visibleRecords.value, props.page, props.pageSize)
        : visibleRecords.value,
    );

    /** The scrolled window over the current page (null unless virtual is set). */
    const scrollTop = ref(0);

    /** Does this table own a fixed-height scroll viewport? A positive
     *  `virtual.height` is the only source (the degenerate-input rule the
     *  component always had). */
    const virtualActive = computed(() => Boolean(props.virtual && props.virtual.height > 0));

    /** Is the viewport WINDOWED? Grouping keeps every row rendered (a band
     *  must span its rows), and `scrollDock`'s range pill counts the DOM
     *  rows, so it too needs the whole list in the document. */
    const windowOn = computed(() => {
      const virtual = props.virtual;
      return Boolean(
        virtual &&
          virtual.height > 0 &&
          virtual.rowHeight > 0 &&
          !props.groupBy &&
          !props.scrollDock,
      );
    });

    const virtualWindow = computed(() =>
      // A non-positive height or row height cannot produce a window: fall back
      // to the plain table (the same degenerate-input rule as
      // `virtualizeRecords`, which the component must not even reach).
      windowOn.value && props.virtual
        ? virtualizeRecords(
            pagedRecords.value,
            scrollTop.value,
            props.virtual.height,
            props.virtual.rowHeight,
            props.virtual.overscan ?? 6,
          )
        : null,
    );

    /** What HkTable renders row-wise: the virtual window, else the page. */
    const shownRecords = computed<HkDataRecord[]>(() =>
      virtualWindow.value ? virtualWindow.value.rows : pagedRecords.value,
    );

    // ── Range selection (T1b) ────────────────────────────────────────────
    /** The live selection. Controlled while `range` is passed (the host
     *  owns it); otherwise this ref is the state and `update:range` still
     *  reports every change. */
    const internalRange = ref<HkDataRange | null>(props.range ?? null);
    const currentRange = computed<HkDataRange | null>(() =>
      props.range !== undefined ? props.range : internalRange.value,
    );
    const rangeOn = computed(() => Boolean(props.rangeSelect));
    watch(
      () => props.rangeSelect,
      (next) => {
        if (!next) setRange(null);
      },
    );

    function setRange(next: HkDataRange | null) {
      internalRange.value = next;
      emit("update:range", next);
    }

    /** A drag in progress: the anchor cell (display indices) and the
     *  kind the press started (a header press = columns, a row-head press
     *  = rows, a cell press = cells). */
    const dragAnchor = ref<{ r: number; c: number; kind: HkDataRange["kind"] } | null>(null);
    /** A header press that started a column pick: the click that ends the
     *  same gesture must not toggle the sort (`preventDefault` on the
     *  pointerdown does not stop a click — measured in Chrome). */
    const headerPick = ref(false);
    /** The page's offset into the filtered set: a windowed table's DOM
     *  row index is page-local, the selection is global. */
    const pageOffset = computed(() => pageOffsetOf(props.page, props.pageSize));
    /** The DOM row index -> global display row. In a windowed table the
     *  DOM holds only the window, so the window's first row shifts it. */
    const domRowToGlobal = (domRow: number): number => {
      const win = virtualWindow.value;
      const start = win && props.virtual ? windowStartOf(win.padTop, props.virtual.rowHeight) : 0;
      return pageOffset.value + start + domRow;
    };
    /** The window as GLOBAL display indices, for `visible-range`. */
    const globalVisibleWindow = computed(() => {
      const win = virtualWindow.value;
      if (!win) return null;
      // The window's first row is page-local; `globalWindow` adds the page.
      const start = win && props.virtual ? windowStartOf(win.padTop, props.virtual.rowHeight) : 0;
      return globalWindow(props.page, props.pageSize, start, start + win.rows.length - 1);
    });
    const rowCount = computed(() => visibleRecords.value.length);
    const colCount = computed(() => props.fields.length);
    const clampRow = (r: number) => Math.max(0, Math.min(rowCount.value - 1, r));
    const clampCol = (c: number) => Math.max(0, Math.min(colCount.value - 1, c));

    function extendTo(domRow: number, col: number) {
      const anchor = dragAnchor.value;
      if (!anchor) return;
      const r = domRowToGlobal(domRow);
      const kind = anchor.kind;
      // A column pick spans every record; a row pick every column.
      const r1 = kind === "cols" ? 0 : anchor.r;
      const r2 = kind === "cols" ? Math.max(0, rowCount.value - 1) : r;
      const c1 = kind === "rows" ? 0 : anchor.c;
      const c2 = kind === "rows" ? Math.max(0, colCount.value - 1) : col;
      setRange(normalizeRange(r1, c1, r2, c2, kind));
    }

    function cellFromEvent(target: EventTarget | null): { row: number; col: number } | null {
      const cell = (target as HTMLElement | null)?.closest<HTMLElement>("[data-row-index]");
      if (!cell) return null;
      const row = Number(cell.dataset.rowIndex);
      const domCol = Number(cell.dataset.colIndex);
      if (!Number.isInteger(row) || !Number.isInteger(domCol)) return null;
      return { row, col: domColToField(domCol) };
    }

    /** Pointerdown on the table: a cell press anchors a rectangle (or
     *  extends an existing one when Shift is held), a header press with
     *  Shift anchors whole columns, a row-head press anchors whole rows.
     *  Dragging and the final pointerup extend through the cell under the
     *  pointer. The editable cell's double-click keeps its own meaning: the
     *  drag never opens the editor, and a press without a move selects but
     *  does not edit. */
    function onTablePointerdown(event: PointerEvent) {
      if (!rangeOn.value || event.button !== 0) return;
      const mode = props.rangeSelect!.mode;
      const header = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-range-col]");
      if (header) {
        if (mode === "cells" || mode === "rows") return;
        // A plain header press sorts (HkTable's own click); Shift picks.
        if (!event.shiftKey) return;
        event.preventDefault();
        headerPick.value = true;
        const col = Number(header.dataset.rangeCol);
        dragAnchor.value = { r: 0, c: col, kind: "cols" };
        extendTo(0, col);
        return;
      }
      // The strip's own <td> carries the FLAT display index (HkTable's cell
      // slot payload index is section-LOCAL, which would name the wrong
      // row under groupBy); read the row off the cell, never the strip.
      const head = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-range-row]");
      if (head) {
        if (mode === "cells" || mode === "cols") return;
        event.preventDefault();
        const domRow = cellFromEvent(head.closest("[data-row-index]"))?.row;
        if (domRow === undefined) return;
        dragAnchor.value = { r: domRowToGlobal(domRow), c: 0, kind: "rows" };
        extendTo(domRow, 0);
        return;
      }
      const cell = cellFromEvent(event.target);
      if (!cell || cell.col < 0) return;
      if (mode === "rows" || mode === "cols") return;
      const here = { r: domRowToGlobal(cell.row), c: cell.col };
      const previous = currentRange.value;
      if (event.shiftKey && previous && previous.kind === "cells") {
        // Shift+press extends from the existing anchor.
        dragAnchor.value = { r: previous.r1, c: previous.c1, kind: "cells" };
      } else {
        dragAnchor.value = { ...here, kind: "cells" };
      }
      event.preventDefault();
      extendTo(cell.row, cell.col);
      // preventDefault keeps the browser from moving focus, so the anchor
      // gets it by hand — the keyboard path hangs off it.
      focusAnchor();
    }
    function onTablePointermove(event: PointerEvent) {
      const anchor = dragAnchor.value;
      if (!anchor) return;
      // A header or row-head drag extends through the header / strip cell
      // under the pointer; a cell drag through the cell.
      const header = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-range-col]");
      if (header && anchor.kind === "cols") {
        extendTo(0, Number(header.dataset.rangeCol));
        return;
      }
      const head = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-range-row]");
      const headRow = head ? cellFromEvent(head.closest("[data-row-index]"))?.row : undefined;
      if (headRow !== undefined && anchor.kind === "rows") {
        extendTo(headRow, 0);
        return;
      }
      const cell = cellFromEvent(event.target);
      if (cell && cell.col >= 0) extendTo(cell.row, cell.col);
    }
    /** A drag the pointer suspended by leaving the table with the button
     *  still held: it resumes when the pointer comes back before the
     *  release. Nothing captures the pointer, so that release may land
     *  anywhere — outside the table the component sees no pointerup of its
     *  own, so a leave arms a one-shot window listener to end the gesture
     *  wherever the release lands; a return disarms it again. */
    let suspendedDrag: typeof dragAnchor.value = null;
    let disarmRelease: (() => void) | null = null;
    function armRelease() {
      disarmRelease?.();
      const release = () => endGesture();
      window.addEventListener("pointerup", release, true);
      window.addEventListener("pointercancel", release, true);
      disarmRelease = () => {
        window.removeEventListener("pointerup", release, true);
        window.removeEventListener("pointercancel", release, true);
      };
    }
    /** The gesture ended — the button was released, the pointer was
     *  cancelled, or it left the table with no button held (only a stale
     *  gesture can be in flight then): the drag ends, and a pick disarms one
     *  task later — its own click lands in that window; a click that never
     *  comes must not eat a later plain header click, pointer or keyboard. */
    function endGesture() {
      suspendedDrag = null;
      disarmRelease?.();
      disarmRelease = null;
      dragAnchor.value = null;
      if (headerPick.value) {
        const pick = headerPick;
        setTimeout(() => { pick.value = false; }, 0);
      }
    }
    function onTablePointerup() {
      endGesture();
    }
    function onTablePointerleave(event: PointerEvent) {
      if (event.buttons === 0) {
        endGesture();
        return;
      }
      // Held: the drag only suspends (it resumes on return), and the
      // release may land anywhere.
      suspendedDrag = dragAnchor.value;
      dragAnchor.value = null;
      armRelease();
    }
    function onTablePointerenter(event: PointerEvent) {
      // No button held: whatever was suspended is stale (a release the page
      // never saw) — end it here, or a later return with a button would
      // resume a drag from an anchor nobody pressed.
      if (event.buttons === 0) {
        endGesture();
        return;
      }
      disarmRelease?.();
      disarmRelease = null;
      if (suspendedDrag) {
        dragAnchor.value = suspendedDrag;
        suspendedDrag = null;
      }
    }
    onBeforeUnmount(() => disarmRelease?.());
    /** Bring a display row into the VISIBLE viewport: on a paginated table
     *  the page that holds it (v-model:page — the host owns the page and
     *  must apply it for the anchor to render); on a windowed one scroll by
     *  arithmetic first (the row may not be rendered yet); then measure the
     *  rendered cell and scroll it into view — under a sticky header too,
     *  and for the full-render viewports (grouped bands, the scroll dock)
     *  whose rows have no fixed height. */
    function revealRow(row: number) {
      if (props.pageSize > 0) {
        const page = Math.floor(row / props.pageSize) + 1;
        if (page !== props.page) emit("update:page", page);
        return;
      }
      const el = viewportRef.value;
      const virtual = props.virtual;
      if (!el || !virtual || virtual.height <= 0) return;
      if (windowOn.value && virtual.rowHeight > 0) {
        const top = row * virtual.rowHeight;
        if (top < el.scrollTop || top + virtual.rowHeight > el.scrollTop + el.clientHeight) {
          el.scrollTop = Math.max(0, top - virtual.rowHeight);
          scrollTop.value = el.scrollTop;
        }
      }
      void nextTick(() => {
        const win = virtualWindow.value;
        const start = win && props.virtual ? windowStartOf(win.padTop, props.virtual.rowHeight) : 0;
        const cell = tableRef.value?.root()?.querySelector<HTMLElement>(`[data-row-index="${row - start}"]`);
        if (!cell || !el.contains(cell)) return;
        const box = el.getBoundingClientRect();
        // The sticky header is pinned on the header CELLS (HkTable.scss:
        // `thead th { position: sticky }`), while `thead` itself stays in
        // the flow and scrolls away — measure the cells: a row is on screen
        // only below them. MUT:range-sticky-measures-thead reddens the
        // grouped-viewport test (an in-flow thead is gone once scrolled).
        const head = el.querySelector("thead tr:last-child th")?.getBoundingClientRect();
        const top = head && head.bottom > box.top ? head.bottom : box.top;
        const cellBox = cell.getBoundingClientRect();
        if (cellBox.top < top) el.scrollTop -= top - cellBox.top;
        else if (cellBox.bottom > box.bottom) el.scrollTop += cellBox.bottom - box.bottom;
        scrollTop.value = el.scrollTop;
      });
    }
    /** Focus the anchor cell once the DOM reflects the new selection: a
     *  press (preventDefault keeps the browser from moving focus) and a
     *  keyboard move (the old cell loses its tabindex, and a browser then
     *  drops focus to the body) both hand focus to the anchor here. */
    function focusAnchor() {
      void nextTick(() => {
        tableRef.value?.root()?.querySelector<HTMLElement>(".hk-data-table__cell-anchor")?.focus({ preventScroll: true });
      });
    }
    function onTableKeydown(event: KeyboardEvent) {
      if (!rangeOn.value) return;
      // A text entry inside the table (the editable cell's editor) keeps
      // its own arrow keys and Escape: the range never steals them.
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      const current = currentRange.value;
      if (event.key === "Escape" && current) {
        event.preventDefault();
        event.stopPropagation();
        setRange(null);
        return;
      }
      if (!current || current.kind !== "cells") return;
      const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
      if (!step) return;
      event.preventDefault();
      if (event.shiftKey) {
        // Extend the focus edge of the rectangle. The anchor stays, so the
        // focused cell keeps its tabindex.
        const [dr, dc] = step;
        setRange(
          normalizeRange(current.r1, current.c1, clampRow(current.r2 + dr), clampCol(current.c2 + dc), "cells"),
        );
      } else {
        // Move the anchor: a single cell at the new place. The old cell loses
        // its tabindex, and a browser then drops focus to the body — the new
        // anchor takes it back after the render, or the next key goes nowhere.
        const [dr, dc] = step;
        const r = clampRow(current.r1 + dr);
        const c = clampCol(current.c1 + dc);
        setRange(normalizeRange(r, c, r, c, "cells"));
        // The display rows may span pages or a window: a move past the
        // rendered subset turns the page (the host owns it) or scrolls the
        // window, so the new anchor is on screen to take focus after the
        // render that follows.
        revealRow(r);
        focusAnchor();
      }
    }
    /** The cell decoration HkTable applies: the selected class, and the
     *  anchor marker for the focus ring. */
    const cellState = (domRow: number, domCol: number) => {
      const range = currentRange.value;
      if (!range) return null;
      const col = domColToField(domCol);
      if (col < 0) return null;
      const row = domRowToGlobal(domRow);
      if (!rangeCovers(range, row, col)) return null;
      const isAnchor = row === range.r1 && col === range.c1;
      const data: Record<string, string> = {};
      if (isAnchor) data.tabindex = "0";
      return {
        class: ["hk-data-table__cell-selected", isAnchor ? "hk-data-table__cell-anchor" : ""].filter(Boolean),
        // The anchor takes focus (a press focuses it below), so the arrow
        // keys and Escape reach the table's handler from it. Without a
        // selection nothing is focusable: the table's own surface is
        // pointer-first, as before.
        data,
      };
    };
    /** DOM column -> field index (the row-head column, when present, is
     *  DOM column 0 and never a field). `cellState` and the press handler
     *  both go through here, so the shift lives in one place. */
    const domColToField = (domCol: number): number => (rowHeadColumn.value ? domCol - 1 : domCol);
    /** The row-head strip cell: present only while range selection is on
     *  and rows may be picked; it carries the DOM row index the press reads. */
    const rowHeadColumn = computed(() =>
      rangeOn.value && props.rangeSelect!.mode !== "cells" && props.rangeSelect!.mode !== "cols"
        ? { key: "__range_row_head", title: "", width: "28px", headerLabel: "" }
        : null,
    );

    // The window moved: name the band it shows in GLOBAL display indices so
    // a host fetching a large sheet on demand prefetches it. Only a
    // windowed table reports (an unwindowed one shows every row it has).
    watch(globalVisibleWindow, (next, previous) => {
      // Only a NEW band is reported: a scroll that stays inside the same
      // rows is not a move the host needs to hear about.
      if (next && (!previous || previous.r1 !== next.r1 || previous.r2 !== next.r2)) emit("visible-range", next);
      // (An empty window reports nothing: the host hears no band.)
    }, { immediate: true });

    /** HkTable's instance — its exposed root is where the anchor is looked up. */
    const tableRef = ref<{ root: () => HTMLElement | null } | null>(null);
    /** The scrolling viewport element (fixed-height mode only). */
    const viewportRef = ref<HTMLElement | null>(null);
    /** The positioned host the range pill teleports to (dock mode only). */
    const dockHostRef = ref<HTMLElement | null>(null);

    /** Dock wiring is resolved ONCE, at setup — the dock's own gates are
     *  static too (see HkScrollProgressDock's `disabled` doc). The provider
     *  keys are its vocabulary: the viewport ref it should sense and the
     *  positioned host its pill teleports into. */
    const dockWired = Boolean(props.scrollDock && props.virtual && props.virtual.height > 0);
    if (dockWired) {
      provide(HK_SCROLL_PROGRESS_VIEWPORT, viewportRef);
      provide(HK_SCROLL_PROGRESS_HOST, dockHostRef);
    }

    /** Does the render wrap the table in the fixed-height viewport? The
     *  windowed case, the grouped case (all rows, still one scrollport) and
     *  the dock case all use it. */
    const viewportOn = computed(
      () => virtualActive.value && (windowOn.value || Boolean(props.groupBy) || dockWired),
    );

    /** HkTable's authoritative total: the LOADED rows of this viewport. A
     *  windowed table keeps its total undefined (its DOM rows ARE the window,
     *  and the pill's band must agree with the denominator); the full-render
     *  viewport names the count explicitly so the pill's paging is stable. */
    const viewportTotal = computed(() =>
      viewportOn.value && !windowOn.value ? pagedRecords.value.length : undefined,
    );

    // A new page / filter set / grouping starts at the TOP: a kept scroll
    // offset would slice the next page from its tail (measured).
    //
    // Deliberately NOT `pagedRecords`: that changes on every records
    // replacement too (an edit commit, a background refresh), and a table
    // that jumped back to the top after each cell edit would be unusable.
    // Only the NAVIGATION inputs reset the scroll — and the filter MAP is
    // watched by its CONTENTS, not its identity: a host that passes an inline
    // literal would otherwise reset the scroll on every parent render, while
    // one that mutates a stable object in place would never re-filter.
    // The signature reads the filter's MEANING, not its literal shape:
    //  - key ORDER is irrelevant ({a,b} and {b,a} are the same set);
    //  - a BLANK value is no filter at all — `filterRecords` skips empty
    //    entries, so `{}` and `{ size: "" }` must not reset the scroll;
    //  - plain `a < b` rather than `localeCompare`, whose 0 for
    //    canonically-equivalent code points would leave such keys unsorted.
    const filterSignature = computed(() =>
      JSON.stringify(
        Object.entries(props.filters ?? {})
          .filter(([, value]) => value.trim().length > 0)
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
      ),
    );
    watch(
      [() => props.page, () => props.pageSize, () => props.groupBy, () => props.search, filterSignature],
      () => {
        scrollTop.value = 0;
        const el = viewportRef.value;
        if (el) el.scrollTop = 0;
      },
    );

    const rowOf = (record: HkDataRecord): HkTableRow => ({ ...record.cells, __id: record.id }) as HkTableRow;

    /** Group bands for HkTable sections mode (undefined when ungrouped). */
    const sections = computed<HkTableSection[] | undefined>(() => {
      const groupKey = props.groupBy;
      if (!groupKey) return undefined;
      const field = fieldFor(groupKey);
      // Grouped by the DISPLAYED value (a formula result, a relation's text) —
      // the same value search, filters and the sort read.
      //
      // null / undefined / "" / a literal dash all normalise to ONE band:
      // HkTable requires a unique section key, and serving two bands both
      // keyed "—" collapses them in Vue's keyed diff (measured).
      const groups = new Map<string, HkTableRow[]>();
      for (const record of pagedRecords.value) {
        const raw = field ? displayValue(record, field) : record.cells[groupKey];
        const label = raw === null || raw === undefined || raw === "" ? "—" : String(raw);
        const rows = groups.get(label) ?? [];
        rows.push(rowOf(record));
        groups.set(label, rows);
      }
      return [...groups.entries()].map(([label, rows]) => ({ key: label, label, rows }));
    });

    const rows = computed<HkTableRow[]>(() => shownRecords.value.map(rowOf));

    /** A summary value the way a person reads it: integers in full, a
    *  fraction rounded to 6 decimals (0.1 + 0.2 prints 0.3, not
    *  0.30000000000000004). A host that wants another form supplies a
    *  footer-<key> slot. */
    function summaryNumberText(value: number): string {
      if (!Number.isFinite(value)) return String(value);
      if (Number.isInteger(value)) return String(value);
      return String(Number(value.toFixed(6)));
    }

    /** The footer text per field (empty for a field with no summary). */
    const summaryText = computed<Record<string, string>>(() => {
      if (!props.summaries) return {};
      const out: Record<string, string> = {};
      for (const item of summarizeColumns(visibleRecords.value, props.fields, props.summaries)) {
        out[item.key] = summaryNumberText(item.value);
      }
      return out;
    });

    const recordById = computed(() => {
      const map = new Map<string, HkDataRecord>();
      for (const record of props.records) map.set(record.id, record);
      return map;
    });

    function recordOf(row: HkTableRow): HkDataRecord | undefined {
      const id = (row as Record<string, unknown>).__id;
      return typeof id === "string" ? recordById.value.get(id) : undefined;
    }

    /** The live editor element: focused (and selected) as soon as it mounts,
     *  so typing / Enter / Escape reach it without a second click. */
    const editorRef = ref<HTMLInputElement | null>(null);
    let focusRequest = 0;

    function focusEditor(): void {
      const request = ++focusRequest;
      void nextTick(() => {
        if (request !== focusRequest) return;
        const el = editorRef.value;
        if (!el) return;
        el.focus();
        el.select();
      });
    }

    function startEdit(record: HkDataRecord, field: HkDataField): void {
      if (!props.editable || field.type === "formula") return;
      editing.value = { id: record.id, key: field.key };
      focusEditor();
    }

    function cancelEdit(): void {
      focusRequest++;
      editing.value = null;
    }

    function commitEdit(record: HkDataRecord, field: HkDataField, raw: string): void {
      // Re-entrancy guard: the emits below may synchronously move focus (a
      // host handler that focuses the next cell), which fires this input's
      // blur. Closing the edit FIRST and refusing a second commit keeps one
      // edit to one event pair.
      if (!isEditing(record, field)) return;
      cancelEdit();
      const value = coerceCellValue(field, raw);
      const next: HkDataRecord[] = props.records.map((r) =>
        r.id === record.id ? { ...r, cells: { ...r.cells, [field.key]: value } } : r,
      );
      emit("update:records", next);
      emit("cell-change", {
        record: { ...record, cells: { ...record.cells, [field.key]: value } },
        field,
        value,
      });
    }

    function isEditing(record: HkDataRecord, field: HkDataField): boolean {
      return editing.value !== null && editing.value.id === record.id && editing.value.key === field.key;
    }

    /** The value a cell carries for display AND for search / filter / sort. */
    function displayValue(record: HkDataRecord, field: HkDataField): unknown {
      switch (field.type) {
        case "formula": {
          const result = formulaResults.value[formulaKey(record.id, field.key)];
          return result && result.ok ? result.value : null;
        }
        case "relation":
          return relationText(field, record.cells[field.key]);
        default:
          return record.cells[field.key];
      }
    }

    /** A relation cell's text: the host hook when there is one (a throwing
     *  hook degrades to the id fallback — it must not break the render),
     *  else the target ids joined; an empty cell reads as a dash. */
    function relationText(field: HkDataField, raw: unknown): string {
      const ids = relationCellIds(raw);
      if (props.relationDisplay) {
        try {
          return props.relationDisplay(field, raw);
        } catch {
          // fall through to the ids
        }
      }
      return ids.length === 0 ? "—" : ids.join(", ");
    }

    function displayText(record: HkDataRecord, field: HkDataField, raw: unknown): string {
      switch (field.type) {
        case "formula": {
          const result = formulaResults.value[formulaKey(record.id, field.key)];
          return formulaText(result);
        }
        case "relation":
          return relationText(field, raw);
        case "boolean":
          // Nothing textual: the renderer paints a true cell as a real
          // <Check/> icon and a false one as hidden text; blank is empty.
          return "";
        default:
          return raw === null || raw === undefined ? "" : String(raw);
      }
    }

    function cellTitle(record: HkDataRecord, field: HkDataField): string | undefined {
      if (field.type !== "formula") return undefined;
      const result = formulaResults.value[formulaKey(record.id, field.key)];
      return result && !result.ok ? (result.detail ? `${result.code}: ${result.detail}` : result.code) : undefined;
    }
    const { t } = useI18n();

    /** The sort control's accessible name: the column, and its state. */
    function sortLabel(field: HkDataField): string {
      const name = field.label ?? field.key;
      const index = sortIndexFor(field.key);
      if (index < 0) return interpolate(t("hikari::dataTable.sortBy", "Sort by {name}"), name);
      return sortsInEffect.value[index]!.direction === "asc"
        ? interpolate(t("hikari::dataTable.sortedAsc", "{name}, sorted ascending"), name)
        : interpolate(t("hikari::dataTable.sortedDesc", "{name}, sorted descending"), name);
    }

    /** House interpolation (split/join, never String.replace: a label
     *  carrying `$&` would be expanded as a replacement pattern). */
    function interpolate(template: string, name: string): string {
      const [before, after] = template.split("{name}");
      return after === undefined ? template : `${before}${name}${after}`;
    }

    /** What a consumer's `header-<key>` slot receives: HkTable's own payload
     *  carries a sort state that is dead here (this table never turns
     *  HkTable's sort on), so the live state is THIS table's.
     *
     *  colIndex is the index in `fields`, i.e. column order (not a DOM column
     *  position: utility columns can precede the data ones). `sortKey` /
     *  `sortDirection` speak for THIS column (the historic single-column
     *  shape, unchanged); `sorts` is the whole stack in priority order and
     *  `sortIndex` its 0-based position (-1 when this column is inactive). */
    const headerPayload = (field: HkDataField, colIndex: number) => {
      const index = sortIndexFor(field.key);
      return {
        col: { key: field.key, title: field.label ?? field.key },
        colIndex,
        canSort: true,
        field,
        sortKey: index < 0 ? null : field.key,
      sortDirection: index < 0 ? ("asc" as const) : sortsInEffect.value[index]!.direction,
      sortIndex: index,
      sorts: sortsInEffect.value.map(copySort),
        toggleSort: () => toggleSort(field.key),
      };
    };

    /** The slot set handed to HkTable: a header sort control per column and a
     *  typed cell renderer (double-click opens the editor). Consumer slots
     *  named `header-<key>` / `cell-<key>` win over the defaults; a consumer
     *  header slot is called with the live payload above. */
    /** A FUNCTION, not a computed: `slots` is not reactive, so a computed
     *  over it would freeze whether the consumer provided a slot at the
     *  first render. Called from the render, it re-reads the slot table. */
    const tableSlots = () => {
      const out: Record<string, Slot> = {};
      // Section-band slots ride verbatim to HkTable (collapsible sections /
      // per-column aggregates, 2026-12-24). `section-<key>` mirrors the
      // header-/cell-/footer-<key> family per field.
      const sectionSlot = slots.section;
      if (sectionSlot) out.section = sectionSlot as unknown as Slot;
      const sectionHeadingSlot = slots["band-label"];
      if (sectionHeadingSlot) out["band-label"] = sectionHeadingSlot as unknown as Slot;
      props.fields.forEach((field, colIndex) => {
        const consumerSection = slots[`section-${field.key}`];
        if (consumerSection) out[`section-${field.key}`] = consumerSection as unknown as Slot;
        const consumerHeader = slots[`header-${field.key}`];
        out[`header-${field.key}`] = (consumerHeader
          ? // A consumer header keeps its own label; while range selection is
            // on, the column-pick marker rides on a layout-neutral wrapper so
            // the Shift+press path survives every customisation. Off, the
            // slot renders bare — nothing changes for a table that never
            // selected.
            () =>
              rangeOn.value ? (
                <span data-range-col={colIndex} class="hk-data-table__header-pick">
                  {consumerHeader(headerPayload(field, colIndex))}
                </span>
              ) : (
                consumerHeader(headerPayload(field, colIndex))
              )
          : (payload: { col: { key: string; title?: string } }) => {
             void payload;
              const index = sortIndexFor(field.key);
              const active = index >= 0;
              const ascending = active && sortsInEffect.value[index]!.direction === "asc";
              // The rank badge only appears while MORE THAN ONE column sorts:
              // a single active column reads as the plain arrow it always was.
              const rank = active && sortsInEffect.value.length > 1 ? index + 1 : null;
              return (
                <button
                  type="button"
                  class={["hk-data-table__sort", active ? "hk-data-table__sort-active" : ""]}
                  aria-label={sortLabel(field)}
                  // A Shift+press on the header picks the column for range
                  // selection; the plain press keeps sorting. `colIndex`
                  // here is the FIELD index (the slot table walks fields),
                  // which is the selection's column space.
                  data-range-col={rangeOn.value ? colIndex : undefined}
                  onClick={(event: MouseEvent) => {
                    // A column pick's click: not a sort. Only a pointer click
                    // (detail > 0) can be one — a keyboard activation (Enter)
                    // always sorts, even with a stale pick armed.
                    if (headerPick.value && event.detail > 0) {
                      headerPick.value = false;
                      event.preventDefault();
                      event.stopPropagation();
                      return;
                    }
                    headerPick.value = false;
                    toggleSort(field.key);
                  }}
                >
                  <span class="hk-data-table__type" aria-hidden="true">{TYPE_GLYPH[field.type]}</span>
                  <span class="hk-data-table__label">{field.label ?? field.key}</span>
                  {active && (
                    <span class="hk-data-table__arrow" aria-hidden="true">
                      {ascending ? "↑" : "↓"}
                    </span>
                  )}
                  {rank !== null && (
                    <span class="hk-data-table__sort-rank" aria-hidden="true">
                      {rank}
                    </span>
                  )}
                </button>
             );
            }) as unknown as Slot;
        const consumerCell = slots[`cell-${field.key}`];
        out[`cell-${field.key}`] = consumerCell
          ? consumerCell
          : (((payload: { row: HkTableRow; value: unknown }) => {
              const record = recordOf(payload.row);
              if (!record) return null;
              const editingHere = isEditing(record, field);
              if (editingHere) {
                return (
                  <input
                    ref={(el: unknown) => { editorRef.value = el as HTMLInputElement | null; }}
                    class="hk-data-table__editor"
                    type={field.type === "number" ? "number" : "text"}
                    aria-label={interpolate(t("hikari::dataTable.editCell", "Edit {name}"), field.label ?? field.key)}
                    value={payload.value === null || payload.value === undefined ? "" : String(payload.value)}
                    onBlur={(event: FocusEvent) => commitEdit(record, field, (event.target as HTMLInputElement).value)}
                    onKeydown={(event: KeyboardEvent) => {
                      if (event.key === "Enter") {
                        // Consumed: a host form around the table must not submit.
                        event.preventDefault();
                        commitEdit(record, field, (event.target as HTMLInputElement).value);
                      } else if (event.key === "Escape") {
                        // Consumed: cancelling an edit must not also close an
                        // enclosing dialog (HkModal reads defaultPrevented).
                        event.preventDefault();
                        event.stopPropagation();
                        cancelEdit();
                      }
                    }}
                  />
                );
              }
              const text = displayText(record, field, payload.value);
              const title = cellTitle(record, field);
              const editable = props.editable && field.type !== "formula";
              return (
                <span
                  class={[
                    "hk-data-table__cell",
                    field.type === "boolean" ? "hk-data-table__cell-boolean" : "",
                    title ? "hk-data-table__cell-error" : "",
                  ]}
                  title={title}
                  tabindex={editable ? 0 : undefined}
                  onDblclick={() => startEdit(record, field)}
                  onKeydown={(event: KeyboardEvent) => {
                    if (!editable) return;
                    if (event.key === "Enter" || event.key === "F2") {
                      event.preventDefault();
                      startEdit(record, field);
                    }
                  }}
                >
                  {field.type === "boolean" && payload.value === true ? (
                    <>
                      <Check class="hk-data-table__check" stroke-width={3} />
                      <span class="hk-data-table__sr-only">{t("hikari::dataTable.yes", "Yes")}</span>
                    </>
                  ) : field.type === "boolean" && payload.value === false ? (
                    <span class="hk-data-table__sr-only">{t("hikari::dataTable.no", "No")}</span>
                  ) : (
                    text
                  )}
                </span>
              );
            }) as unknown as Slot);
        const consumerFooter = slots["footer-" + field.key];
        const footerText = summaryText.value[field.key];
        if (consumerFooter) {
          out["footer-" + field.key] = consumerFooter as unknown as Slot;
        } else if (footerText !== undefined) {
          out["footer-" + field.key] = (() =>
            h("span", { class: "hk-data-table__summary" }, footerText)) as unknown as Slot;
        }
      });
      if (rowHeadColumn.value) {
        // The row-head strip. HkTable calls a cell slot with ONE positional
        // payload object ({ row, value, index }); index is the row's flat
        // display index — the DOM row the press maps to a global row.
        // The strip is a plain lane: the press reads the row off the <td>
        // it sits in (`data-row-index`, the flat display index).
        out[ROW_HEAD_SLOT] = (() => (
          <span class="hk-data-table__row-head" data-range-row aria-hidden="true" />
        )) as unknown as Slot;
      }
      return out;
    };

    return () => {
      const table = h(
        HkTable,
        {
          ref: tableRef,
          columns: columns.value,
          cellState,
          ...(rangeOn.value
            ? {
                onPointerdown: onTablePointerdown,
                onPointermove: onTablePointermove,
                onPointerup: onTablePointerup,
                onPointerleave: onTablePointerleave,
                onPointerenter: onTablePointerenter,
                onPointercancel: endGesture,
                onKeydown: onTableKeydown,
              }
            : {}),
          rows: rows.value,
          sections: sections.value,
          rowKey: "__id",
          size: props.size,
          bordered: props.bordered,
          striped: props.striped,
          hover: props.hover,
          stickyHeader: props.stickyHeader,
          copyCells: props.copyCells,
          caption: props.caption,
          emptyText: props.emptyText,
          total: viewportTotal.value,
          collapsibleSections: props.collapsibleSections,
          collapsedSections: props.collapsedSections,
          defaultCollapsedSections: props.defaultCollapsedSections,
          sectionCells: props.sectionCells,
          "onUpdate:collapsedSections": (keys: string[]) =>
            emit("update:collapsedSections", keys),
          onSectionToggle: (payload: { key: string; collapsed: boolean }) =>
            emit("section-toggle", payload),
        },
        tableSlots() as Slots,
      );
      const window = virtualWindow.value;
      const viewport = viewportOn.value
        ? h(
            "div",
            {
              ref: viewportRef,
              class: "hk-data-table__viewport",
              style: { maxHeight: props.virtual ? props.virtual.height + "px" : undefined },
              onScroll: (event: Event) => {
                scrollTop.value = (event.target as HTMLElement).scrollTop;
              },
            },
            window
              ? [
                  h("div", {
                    class: "hk-data-table__pad",
                    style: { height: window.padTop + "px" },
                    "aria-hidden": "true",
                  }),
                  table,
                  h("div", {
                    class: "hk-data-table__pad",
                    style: { height: window.padBottom + "px" },
                    "aria-hidden": "true",
                  }),
                ]
              : // Grouped / docked viewports render EVERY row: the section
                // bands must stay attached, and the range pill counts the
                // document's rows, not a window's.
                [table],
          )
        : null;
      const body =
        viewport && dockWired
          ? h(
              "div",
              { ref: dockHostRef, class: "hk-data-table__dock-host" },
              [h(HkScrollProgressDock, { takeover: true }, { default: () => viewport })],
            )
          : (viewport ?? table);
      if (props.pageSize <= 0) return body;
      return h("div", { class: "hk-data-table" }, [
        body,
        h(HkPagination, {
          page: props.page,
          pageCount: pageCount.value,
          total: visibleRecords.value.length,
          pageSize: props.pageSize,
          size: props.size,
          showTotal: true,
          "onUpdate:page": (page: number) => emit("update:page", page),
        }),
      ]);
    };
  },
});
