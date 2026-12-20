import { Check } from "lucide-vue-next";

import { computed, defineComponent, h, nextTick, ref, watch, type PropType, type Slot, type Slots } from "vue";

import { evalFormulaBatch, type FormulaCell, type FormulaResult } from "../composables/useFormula";
import { useI18n } from "../i18n/context";
import HkTable from "./HkTable";
import type { HkTableRow } from "./HkTable";
import type { HkTableSection } from "./HkTable";
import HkPagination from "./HkPagination";
import {
  coerceCellValue,
  filterRecords,
  paginateRecords,
  relationCellIds,
  searchRecords,
  sortRecords,
  summarizeColumns,
  toFormulaCells,
  virtualizeRecords,
  type HkDataField,
  type HkDataFieldType,
  type HkDataFilter,
  type HkDataRecord,
  type HkDataSummaryMode,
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
     *  it turns `virtual` off. */
    groupBy: { type: String as PropType<string | null>, default: null },
    /** Rows per page; `0` disables pagination. The host owns `page`. */
    pageSize: { type: Number, default: 0 },
    /** The current 1-based page (v-model:page). The host owns it: a page
     *  past the last one renders the empty state (the component never
     *  clamps the number it was given). */
    page: { type: Number, default: 1 },
    /** A fixed-row-height window: only the visible slice renders, with
     *  spacers above and below keeping the scroll height. `height` is the
     *  viewport's height in px. Ignored while `groupBy` is set. */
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
  },
  emits: {
    "update:records": (_records: HkDataRecord[]) => true,
    /** One cell changed (after coercion). Carries the record as it now is. */
    "cell-change": (_payload: { record: HkDataRecord; field: HkDataField; value: unknown }) => true,
    "sort-change": (_payload: { field: string | null; direction: "asc" | "desc" }) => true,
    /** The pager asked for a page (v-model:page); the host applies it. */
    "update:page": (_page: number) => true,
  },
  setup(props, { emit, slots }) {
    const sortField = ref<string | null>(null);
    const sortDirection = ref<"asc" | "desc">("asc");
    const editing = ref<{ id: string; key: string } | null>(null);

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

    /** What the table actually shows: search -> filters -> typed sort, all
    *  over the displayed values. */
    const visibleRecords = computed<HkDataRecord[]>(() => {
      const shown = (props.records as HkDataRecord[]).map((record) => ({ record, view: displayRecord(record) }));
      const views = shown.map((pair) => pair.view);
      const searched = new Set(searchRecords(views, props.search).map((view) => view.id));
      const filtered = new Set(filterRecords(views, props.filters, props.fields).map((view) => view.id));
      const kept = shown.filter((pair) => searched.has(pair.view.id) && filtered.has(pair.view.id)).map((pair) => pair.record);
      const decorated = kept.map((record) => ({ record, view: displayRecord(record) }));
      if (!sortField.value) return decorated.map((pair) => pair.record);
      // A formula or relation column is compared by what its DISPLAYED value
      // is (a numeric result numerically, a boolean as 0/1), not by the
      // field's declared type — `formula` would otherwise fall to a string
      // collation and put -1 before -2.
      const field = fieldFor(sortField.value);
      const sortAs = displayedSortType(field, decorated.map((pair) => pair.view.cells[sortField.value!]));
      const order = sortRecords(decorated.map((pair) => pair.view), sortField.value, sortDirection.value, sortAs).map((view) => view.id);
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

    function toggleSort(key: string): void {
      if (sortField.value !== key) {
        sortField.value = key;
        sortDirection.value = "asc";
      } else if (sortDirection.value === "asc") {
        sortDirection.value = "desc";
      } else {
        sortField.value = null;
        sortDirection.value = "asc";
      }
      emit("sort-change", { field: sortField.value, direction: sortDirection.value });
    }

    // A sort whose column disappeared must not keep ordering rows invisibly.
    watch(
      () => props.fields,
      (fields) => {
        if (sortField.value !== null && !fields.some((f) => f.key === sortField.value)) {
          sortField.value = null;
          sortDirection.value = "asc";
        }
      },
      { deep: true },
    );

    const columns = computed(() => props.fields.map((field) => ({ key: field.key, title: field.label ?? field.key })));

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
    const virtualWindow = computed(() =>
      // A non-positive height or row height cannot produce a window: fall back
      // to the plain table (the same degenerate-input rule as
      // `virtualizeRecords`, which the component must not even reach).
      props.virtual && !props.groupBy && props.virtual.rowHeight > 0 && props.virtual.height > 0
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

    /** The scrolling viewport element (virtual mode only). */
    const viewportRef = ref<HTMLElement | null>(null);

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
      if (sortField.value !== field.key) return interpolate(t("hikari::dataTable.sortBy", "Sort by {name}"), name);
      return sortDirection.value === "asc"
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
     *  HkTable's sort on), so the live state is THIS table's. */
    /** colIndex is the index in `fields`, i.e. column order (not a DOM column
     *  position: utility columns can precede the data ones). */
    const headerPayload = (field: HkDataField, colIndex: number) => ({
      col: { key: field.key, title: field.label ?? field.key },
      colIndex,
      canSort: true,
      field,
      sortKey: sortField.value,
      sortDirection: sortDirection.value,
      toggleSort: () => toggleSort(field.key),
    });

    /** The slot set handed to HkTable: a header sort control per column and a
     *  typed cell renderer (double-click opens the editor). Consumer slots
     *  named `header-<key>` / `cell-<key>` win over the defaults; a consumer
     *  header slot is called with the live payload above. */
    /** A FUNCTION, not a computed: `slots` is not reactive, so a computed
     *  over it would freeze whether the consumer provided a slot at the
     *  first render. Called from the render, it re-reads the slot table. */
    const tableSlots = () => {
      const out: Record<string, Slot> = {};
      props.fields.forEach((field, colIndex) => {
        const consumerHeader = slots[`header-${field.key}`];
        out[`header-${field.key}`] = (consumerHeader
          ? () => consumerHeader(headerPayload(field, colIndex))
          : (payload: { col: { key: string; title?: string } }) => {
             void payload;
              const active = sortField.value === field.key;
              const ascending = sortDirection.value === "asc";
              return (
                <button
                  type="button"
                  class={["hk-data-table__sort", active ? "hk-data-table__sort-active" : ""]}
                  aria-label={sortLabel(field)}
                  onClick={() => toggleSort(field.key)}
                >
                  <span class="hk-data-table__type" aria-hidden="true">{TYPE_GLYPH[field.type]}</span>
                  <span class="hk-data-table__label">{field.label ?? field.key}</span>
                  {active && (
                    <span class="hk-data-table__arrow" aria-hidden="true">
                      {ascending ? "↑" : "↓"}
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
      return out;
    };

    return () => {
      const table = h(
        HkTable,
        {
          columns: columns.value,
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
        },
        tableSlots() as Slots,
      );
      const window = virtualWindow.value;
      const body =
        props.virtual && window
          ? h(
              "div",
              {
                ref: viewportRef,
                class: "hk-data-table__viewport",
                style: { maxHeight: props.virtual.height + "px" },
                onScroll: (event: Event) => {
                  scrollTop.value = (event.target as HTMLElement).scrollTop;
                },
              },
              [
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
              ],
            )
          : table;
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
