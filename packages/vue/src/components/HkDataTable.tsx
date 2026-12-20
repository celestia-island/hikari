import { Check } from "lucide-vue-next";

import { computed, defineComponent, h, ref, watch, type PropType, type Slot, type Slots } from "vue";

import { evalFormulaBatch, type FormulaCell, type FormulaResult } from "../composables/useFormula";
import HkTable from "./HkTable";
import type { HkTableRow } from "./HkTable";
import {
  coerceCellValue,
 filterRecords,
 searchRecords,
  sortRecords,
  toFormulaCells,
  type HkDataField,
  type HkDataFieldType,
  type HkDataFilter,
  type HkDataRecord,
} from "./HkDataTable.ops";
import "./HkDataTable.scss";

/** A short glyph per field family — the header's type hint. The consumer
 *  can replace the whole header cell through the table's `header-<key>`
 *  slot; this is only the default so a table is readable with nothing
 *  configured. */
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
    /** Inline editing: double-click a cell, commit with Enter or blur,
  *  cancel with Escape. The table is CONTROLLED — an edit emits
  *  `update:records`; a consumer that ignores the event keeps the old
   *  value. Formula cells are never editable. A relation cell edits as
   *  plain text (target ids, comma-separated) — a host that wants a
   *  picker supplies its own `cell-<key>` slot. */
  editable: { type: Boolean, default: false },
    /** Free-text filter applied before the type filters. */
    search: { type: String, default: "" },
    /** Per-field filters (see `HkDataFilter` in the ops layer). */
    filters: { type: Object as PropType<HkDataFilter>, default: () => ({}) },
    emptyText: { type: String, default: undefined },
    /** Relation display hook: the consumer resolves its own tables and
     *  returns the text for a cell. Without it a relation cell falls back
     *  to the raw target id(s). */
    relationDisplay: {
      type: Function as PropType<(field: HkDataField, value: unknown) => string>,
      default: undefined,
    },
    caption: { type: String, default: undefined },
    copyCells: { type: Boolean, default: false },
  },
  emits: {
    "update:records": (_records: HkDataRecord[]) => true,
    /** One cell changed (after coercion). Carries the record as it now is. */
    "cell-change": (_payload: { record: HkDataRecord; field: HkDataField; value: unknown }) => true,
    "sort-change": (_payload: { field: string | null; direction: "asc" | "desc" }) => true,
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

    /** What the table actually shows: search -> filters -> typed sort. */
    const visibleRecords = computed<HkDataRecord[]>(() => {
      const searched = searchRecords(props.records as HkDataRecord[], props.search);
      const filtered = filterRecords(searched, props.filters, props.fields);
      return sortRecords(filtered, sortField.value, sortDirection.value, fieldFor(sortField.value));
    });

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

    const columns = computed(() => props.fields.map((field) => ({ key: field.key, title: field.label ?? field.key })));

    const rows = computed<HkTableRow[]>(() =>
      visibleRecords.value.map((record) => ({ ...record.cells, __id: record.id }) as HkTableRow),
    );

    const recordById = computed(() => {
      const map = new Map<string, HkDataRecord>();
      for (const record of props.records) map.set(record.id, record);
      return map;
    });

    function recordOf(row: HkTableRow): HkDataRecord | undefined {
      const id = (row as Record<string, unknown>).__id;
      return typeof id === "string" ? recordById.value.get(id) : undefined;
    }

    function startEdit(record: HkDataRecord, field: HkDataField): void {
      if (!props.editable || field.type === "formula") return;
      editing.value = { id: record.id, key: field.key };
    }

    function cancelEdit(): void {
      editing.value = null;
    }

    function commitEdit(record: HkDataRecord, field: HkDataField, raw: string): void {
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
      editing.value = null;
    }

    function isEditing(record: HkDataRecord, field: HkDataField): boolean {
      return editing.value !== null && editing.value.id === record.id && editing.value.key === field.key;
    }

    function displayText(record: HkDataRecord, field: HkDataField, raw: unknown): string {
      switch (field.type) {
        case "formula": {
          const result = formulaResults.value[formulaKey(record.id, field.key)];
          return formulaText(result);
        }
        case "relation": {
          if (props.relationDisplay) return props.relationDisplay(field, raw);
          const ids = Array.isArray(raw) ? raw : raw === null || raw === undefined || raw === "" ? [] : [raw];
          return ids.length === 0 ? "—" : ids.map((v) => String(v)).join(", ");
        }
        case "boolean":
          // Nothing textual: a true cell is painted by the renderer (a real
          // <Check/> icon), a false or blank one renders empty.
          return "";
        default:
          return raw === null || raw === undefined ? "" : String(raw);
      }
    }

    function cellTitle(record: HkDataRecord, field: HkDataField): string | undefined {
      if (field.type !== "formula") return undefined;
      const result = formulaResults.value[formulaKey(record.id, field.key)];
      return result && !result.ok ? result.detail || result.code : undefined;
    }

    /** The slot set handed to HkTable: a header sort control per column and a
     *  typed cell renderer (double-click opens the editor). Consumer slots
     *  named `header-<key>` / `cell-<key>` win over the defaults. */
    const tableSlots = computed(() => {
      const out: Record<string, Slot> = {};
      for (const field of props.fields) {
        out[`header-${field.key}`] =
          slots[`header-${field.key}`] ??
          ((payload: { col: { key: string; title?: string } }) => {
            const active = sortField.value === field.key;
            return (
              <button
                type="button"
                class={["hk-data-table__sort", active ? "hk-data-table__sort-active" : ""]}
                aria-label={`Sort by ${field.label ?? field.key}`}
                onClick={() => toggleSort(field.key)}
              >
                <span class="hk-data-table__type" aria-hidden="true">{TYPE_GLYPH[field.type]}</span>
                <span class="hk-data-table__label">{field.label ?? field.key}</span>
                {active && (
                  <span class="hk-data-table__arrow" aria-hidden="true">
                    {sortDirection.value === "asc" ? "↑" : "↓"}
                  </span>
                )}
              </button>
            );
          }) as unknown as Slot;
        out[`cell-${field.key}`] =
          slots[`cell-${field.key}`] ??
          ((payload: { row: HkTableRow; value: unknown }) => {
            const record = recordOf(payload.row);
            if (!record) return null;
            if (isEditing(record, field)) {
              return (
                <input
                  class="hk-data-table__editor"
                  type={field.type === "number" ? "number" : "text"}
                  value={payload.value === null || payload.value === undefined ? "" : String(payload.value)}
                  onBlur={(event: FocusEvent) => commitEdit(record, field, (event.target as HTMLInputElement).value)}
                  onKeydown={(event: KeyboardEvent) => {
                    if (event.key === "Enter") {
                      commitEdit(record, field, (event.target as HTMLInputElement).value);
                    } else if (event.key === "Escape") {
                      cancelEdit();
                    }
                  }}
                />
              );
            }
            const text = displayText(record, field, payload.value);
            const title = cellTitle(record, field);
            return (
              <span
                class={[
                  "hk-data-table__cell",
                  field.type === "boolean" ? "hk-data-table__cell-boolean" : "",
                  field.type === "formula" && title ? "hk-data-table__cell-error" : "",
                ]}
                title={title}
                onDblclick={() => startEdit(record, field)}
              >
                {field.type === "boolean" && payload.value === true ? (
                  <Check class="hk-data-table__check" stroke-width={3} />
                ) : (
                  text
                )}
              </span>
            );
          }) as unknown as Slot;
      }
      return out;
    });

    return () =>
      h(
        HkTable,
        {
          columns: columns.value,
          rows: rows.value,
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
        tableSlots.value as Slots,
      );
  },
});
