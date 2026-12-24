// Pins for HkDataTable — the composition over HkTable.
//
// What this file is for: the component is a thin shell (sort / filter /
// search / edit / formula / relation display) over the ops layer, so the
// integration is what needs proving — that the header slot really carries
// the sort control, that a typed cell renders its value, that an edit
// emits the COERCED record, and that formula cells go through the engine
// projection rather than the raw cells.
//
// Pins (each red on its mutation):
//  - MUT:data-table-sort — the header control cycles ascending -> descending
//    -> off: each click emits the next state and the DESC step reorders the
//    rows (the ascending step starts from the fixture's own order, so only
//    the descending assertion bites); the off step is pinned by its event;
//  - MUT:data-table-edit-coerce — an edit emits the COERCED value (a number
//    for a number field), never the raw editor string, and the editor closes.
//
// The formula composable is mocked (the real wasm needs the gitignored
// bindings); its own suite owns that seam.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, provide, ref, type App, type VNode } from "vue";

import { HkDataTable } from "../index";
import type { HkDataField, HkDataRecord, HkDataSort, HkDataSummaryMode } from "./HkDataTable.ops";
import { HK_SCROLL_PROGRESS_DOCK_ACTIVE } from "./HkScrollProgressDock";

type BatchItem = { formula: string; cells: Record<string, unknown> };
type BatchOut = { ok: boolean; value: unknown; code: string; detail: string };

type BatchFn = (items: BatchItem[]) => Promise<BatchOut[]>;

const formula = vi.hoisted(() => ({
  evalFormulaBatch: vi.fn<BatchFn>(async (items) => items.map(() => ({ ok: true, value: 42, code: "", detail: "" }))),
}));

vi.mock("../composables/useFormula", () => ({
  evalFormulaBatch: formula.evalFormulaBatch,
}));

const mounts: Array<{ app: App; container: HTMLElement }> = [];

afterEach(() => {
  while (mounts.length) {
    const { app, container } = mounts.pop()!;
    app.unmount();
    container.remove();
  }
  formula.evalFormulaBatch.mockClear();
  formula.evalFormulaBatch.mockImplementation(async (items) => items.map(() => ({ ok: true, value: 42, code: "", detail: "" })));
});

async function flush(): Promise<void> {
  await new Promise((r) => setTimeout(r, 0));
  await nextTick();
}

function mount(node: () => VNode): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

const FIELDS: HkDataField[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
  { key: "ok", label: "OK", type: "boolean" },
];

const columnsTwo: HkDataField[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "size", label: "Size", type: "number" },
];

const RECORDS: HkDataRecord[] = [
  { id: "r1", cells: { name: "b", size: 2, ok: true } },
  { id: "r2", cells: { name: "a", size: 10, ok: false } },
];


/** The numbered page buttons of a mounted table's pager (prev / next are
 *  excluded — they carry the same item class). */
function numberedPageButtons(root: HTMLElement): string[] {
  return [...root.querySelectorAll(".hk-pagination-item")]
    .filter((el) => !el.classList.contains("hk-pagination-prev") && !el.classList.contains("hk-pagination-next"))
    .map((el) => el.textContent?.trim() ?? "");
}

function numberedPageButtonCount(root: HTMLElement): number {
  return numberedPageButtons(root).length;
}
function tbodyText(root: HTMLElement): string[] {
  return [...root.querySelectorAll("tbody tr")].map((tr) => (tr as HTMLElement).textContent?.trim() ?? "");
}

describe("HkDataTable", () => {
  it("renders a column per field with the default header control", () => {
    const root = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS }));
    const headers = [...root.querySelectorAll("thead th")] as HTMLElement[];
    expect(headers).toHaveLength(3);
    expect(headers[0]!.querySelector(".hk-data-table__label")!.textContent).toBe("Name");
    expect(headers[0]!.querySelector(".hk-data-table__sort")).not.toBeNull();
    // the type glyph names the field family
    expect(headers[1]!.querySelector(".hk-data-table__type")!.textContent).toBe("#");
  });

  it("renders typed cells: numbers as-is, booleans as a check", () => {
    const root = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS }));
    const firstRow = root.querySelectorAll("tbody tr")[0] as HTMLElement;
    const cells = [...firstRow.querySelectorAll("td")] as HTMLElement[];
    expect(cells[0]!.textContent?.trim()).toBe("b");
    expect(cells[1]!.textContent?.trim()).toBe("2");
    // a true boolean paints the check glyph, not the word
    expect(cells[2]!.querySelector(".hk-data-table__check")).not.toBeNull();
    // hidden text names the value for assistive tech
    expect(cells[2]!.querySelector(".hk-data-table__sr-only")!.textContent).toBe("Yes");
  });

  it("sorts by the typed value on the header button, three states", async () => {
    const events: Array<{ field: string | null; direction: string }> = [];
    const root = mount(() =>
      h(HkDataTable, { fields: FIELDS, records: RECORDS, "onSort-change": (p: { field: string | null; direction: string }) => events.push(p) }),
    );
    const sizeHeader = [...root.querySelectorAll("thead th")][1] as HTMLElement;
    const button = sizeHeader.querySelector(".hk-data-table__sort") as HTMLElement;
    button.click();
    await nextTick();
    // the fixture is already in ascending size order, so this step only pins
    // the emitted state; the descending step below is the one that reorders
    expect(events.at(-1)).toEqual({ field: "size", direction: "asc" });
    expect(tbodyText(root)[0]).toContain("2");
    button.click();
    await nextTick();
    expect(events.at(-1)).toEqual({ field: "size", direction: "desc" });
    expect(tbodyText(root)[0]).toContain("10");
    button.click();
    await nextTick();
    expect(events.at(-1)).toEqual({ field: null, direction: "asc" });
  });

  it("names a false boolean cell for assistive tech", () => {
    const root = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS }));
    const falseCell = root.querySelectorAll("tbody tr")[1]!.querySelectorAll("td")[2]!;
    expect(falseCell.querySelector(".hk-data-table__check")).toBeNull();
    expect(falseCell.querySelector(".hk-data-table__sr-only")!.textContent).toBe("No");
  });

  it("narrows the rows through the search and filter props", async () => {
    const root = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS, search: "a" }));
    await nextTick();
    expect(tbodyText(root)).toHaveLength(1);
    expect(tbodyText(root)[0]).toContain("a");
    const filtered = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS, filters: { ok: "false" } }));
    await nextTick();
    expect(tbodyText(filtered)).toHaveLength(1);
    expect(tbodyText(filtered)[0]).toContain("a");
  });

  it("emits the coerced record when an edit commits", async () => {
    const updates: HkDataRecord[][] = [];
    const changes: Array<{ value: unknown }> = [];
    const root = mount(() =>
      h(HkDataTable, {
        fields: FIELDS,
        records: RECORDS,
        editable: true,
        "onUpdate:records": (next: HkDataRecord[]) => updates.push(next),
        "onCell-change": (p: { value: unknown }) => changes.push(p),
      }),
    );
    const cell = root.querySelectorAll("tbody tr")[0]!.querySelectorAll("td")[1] as HTMLElement;
    cell.querySelector(".hk-data-table__cell")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await nextTick();
    const input = root.querySelector(".hk-data-table__editor") as HTMLInputElement;
    expect(input).not.toBeNull();
    input.value = "7";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    await nextTick();
    // the emitted value is a NUMBER (coerced by the field type)
    expect(changes.at(-1)?.value).toBe(7);
    expect(updates.at(-1)!.find((r) => r.id === "r1")!.cells.size).toBe(7);
    // the editor closed and the table did not keep a stale one
    expect(root.querySelector(".hk-data-table__editor")).toBeNull();
    void cell;
  });

  it("cancels an edit on Escape without emitting", async () => {
    const updates: unknown[] = [];
    const root = mount(() =>
      h(HkDataTable, {
        fields: FIELDS,
        records: RECORDS,
        editable: true,
        "onUpdate:records": (next: unknown) => updates.push(next),
      }),
    );
    const cell = root.querySelectorAll("tbody tr")[0]!.querySelectorAll("td")[0] as HTMLElement;
    cell.querySelector(".hk-data-table__cell")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await nextTick();
    const input = root.querySelector(".hk-data-table__editor") as HTMLInputElement;
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await nextTick();
    expect(updates).toHaveLength(0);
    expect(root.querySelector(".hk-data-table__editor")).toBeNull();
  });

  it("computes formula cells through the engine projection", async () => {
    const fields: HkDataField[] = [...FIELDS, { key: "total", label: "Total", type: "formula", formula: "{{size}} * 2" }];
    const root = mount(() => h(HkDataTable, { fields, records: RECORDS }));
    await new Promise((r) => setTimeout(r, 0));
    await nextTick();
    expect(formula.evalFormulaBatch).toHaveBeenCalled();
    const call = formula.evalFormulaBatch.mock.calls.at(-1)![0] as Array<{ formula: string; cells: Record<string, unknown> }>;
    expect(call).toHaveLength(2);
    expect(call[0]!.formula).toBe("{{size}} * 2");
    // the projection ran: the record's cells are passed as formula cells
    expect(call[0]!.cells).toEqual({ name: "b", size: 2, ok: true });
    // and the mocked result (42) renders in the formula column
    const rows = root.querySelectorAll("tbody tr");
    for (const row of rows) {
      expect((row.querySelectorAll("td")[3] as HTMLElement).textContent?.trim()).toBe("42");
    }
  });

  it("relation cells use the display hook, falling back to ids", () => {
    const fields: HkDataField[] = [{ key: "rel", label: "Rel", type: "relation", relation: { table: "ships" } }];
    const records: HkDataRecord[] = [{ id: "r1", cells: { rel: ["t1", "t2"] } }];
    const withHook = mount(() =>
      h(HkDataTable, {
        fields,
        records,
        relationDisplay: (f: HkDataField, value: unknown) => `${f.key}: ${Array.isArray(value) ? value.length : 0}`,
      }),
    );
    expect((withHook.querySelector("tbody td") as HTMLElement).textContent?.trim()).toBe("rel: 2");
    const bare = mount(() => h(HkDataTable, { fields, records }));
    expect((bare.querySelector("tbody td") as HTMLElement).textContent?.trim()).toBe("t1, t2");
  });

  it("edits a relation cell as plain comma-separated ids", async () => {
    const changes: Array<{ value: unknown }> = [];
    const fields: HkDataField[] = [{ key: "rel", label: "Rel", type: "relation", relation: { table: "ships", multiple: true } }];
    const records: HkDataRecord[] = [{ id: "r1", cells: { rel: ["t1"] } }];
    const root = mount(() =>
      h(HkDataTable, {
        fields,
        records,
        editable: true,
        "onUpdate:records": () => undefined,
        "onCell-change": (p: { value: unknown }) => changes.push(p),
      }),
    );
    (root.querySelector(".hk-data-table__cell") as HTMLElement).dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await nextTick();
    const input = root.querySelector(".hk-data-table__editor") as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.value).toBe("t1");
    input.value = "t1, t2";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    await nextTick();
    // a multiple relation coerces back into an id array
    expect(changes.at(-1)?.value).toEqual(["t1", "t2"]);
  });

  it("never opens the editor on a formula cell", async () => {
    const fields: HkDataField[] = [{ key: "f", label: "F", type: "formula", formula: "1" }];
    const root = mount(() => h(HkDataTable, { fields, records: [{ id: "r1", cells: {} }], editable: true }));
    await new Promise((r) => setTimeout(r, 0));
    (root.querySelector(".hk-data-table__cell") as HTMLElement).dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await nextTick();
    expect(root.querySelector(".hk-data-table__editor")).toBeNull();
  });

  it("hands the field type through to the sort (a numeric string, not collation)", async () => {
    const fields: HkDataField[] = [{ key: "size", label: "Size", type: "number" }];
    const records: HkDataRecord[] = [
      { id: "r1", cells: { size: "99" } },
      { id: "r2", cells: { size: "1e2" } },
    ];
    const root = mount(() => h(HkDataTable, { fields, records }));
    (root.querySelector(".hk-data-table__sort") as HTMLElement).click();
    await nextTick();
    // 99 < 100 numerically; a string collation would put "1e2" first.
    expect(tbodyText(root)[0]).toBe("99");
  });

  it("a failed formula result renders the warning glyph with the code as title", async () => {
    formula.evalFormulaBatch.mockImplementationOnce(async (items) => items.map(() => ({ ok: false, value: null, code: "type-mismatch", detail: "" })));
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "total", label: "Total", type: "formula", formula: "{{name}}" },
    ];
    const root = mount(() => h(HkDataTable, { fields, records: [{ id: "r1", cells: { name: "b" } }] }));
    await flush();
    const span = root.querySelectorAll("tbody td")[1]!.querySelector(".hk-data-table__cell") as HTMLElement;
    expect(span.textContent?.trim()).toBe("⚠");
    expect(span.classList.contains("hk-data-table__cell-error")).toBe(true);
    // no trailing separator when the engine gives no detail
    expect(span.title).toBe("type-mismatch");
  });

  it("a throwing relation hook degrades to the ids instead of breaking the render", () => {
    const fields: HkDataField[] = [{ key: "rel", label: "Rel", type: "relation", relation: { table: "ships" } }];
    const root = mount(() =>
      h(HkDataTable, {
        fields,
        records: [{ id: "r1", cells: { rel: ["t1", "t2"] } }],
        relationDisplay: () => { throw new Error("lookup down"); },
      }),
    );
    expect((root.querySelector("tbody td") as HTMLElement).textContent?.trim()).toBe("t1, t2");
  });

  it("an empty relation cell falls back to the dash", () => {
    const fields: HkDataField[] = [{ key: "rel", label: "Rel", type: "relation", relation: { table: "ships" } }];
    const root = mount(() => h(HkDataTable, { fields, records: [{ id: "r1", cells: { rel: [] } }] }));
    expect((root.querySelector("tbody td") as HTMLElement).textContent?.trim()).toBe("—");
  });

  it("a stale formula batch never overwrites the newer generation", async () => {
    let call = 0;
    let resolveFirst!: (r: BatchOut[]) => void;
    formula.evalFormulaBatch.mockImplementation(() => {
      call++;
      if (call === 1) return new Promise<BatchOut[]>((res) => { resolveFirst = res; });
      return Promise.resolve([{ ok: true, value: 77, code: "", detail: "" }]);
    });
    const fields: HkDataField[] = [
      { key: "size", label: "Size", type: "number" },
      { key: "total", label: "Total", type: "formula", formula: "{{size}}" },
    ];
    const records = ref<HkDataRecord[]>([{ id: "r1", cells: { size: 1 } }]);
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({ render: () => h(HkDataTable, { fields, records: records.value }) });
    app.mount(container);
    mounts.push({ app, container });
    await flush();
    // swap the records while the first batch is still in flight
    records.value = [{ id: "r1", cells: { size: 2 } }];
    await flush();
    // the stale batch finally lands — it must not win
    resolveFirst([{ ok: true, value: 42, code: "", detail: "" }]);
    await flush();
    const span = container.querySelectorAll("tbody td")[1]!.querySelector(".hk-data-table__cell") as HTMLElement;
    expect(span.textContent?.trim()).toBe("77");
  });

  it("projects an array cell before it reaches the engine", async () => {
    const fields: HkDataField[] = [
      { key: "tags", label: "Tags", type: "multi-select" },
      { key: "total", label: "Total", type: "formula", formula: "{{tags}}" },
    ];
    const root = mount(() => h(HkDataTable, { fields, records: [{ id: "r1", cells: { tags: ["t1", "t2"] } }] }));
    await flush();
    const call = formula.evalFormulaBatch.mock.calls.at(-1)![0];
    expect(call[0]!.cells).toEqual({ tags: "t1,t2" });
  });

  it("keeps the table's own sort chrome off the data-table headers", async () => {
    const root = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS }));
    const th = root.querySelectorAll("thead th")[1] as HTMLElement;
    th.click();
    await nextTick();
    // Pressing the <th> itself must not start a second sort layer: the
    // header button is the only sort affordance.
    expect(th.classList.contains("hk-table-header-sortable")).toBe(false);
    expect(root.querySelector(".hk-table-sort-icon")).toBeNull();
    expect(tbodyText(root)[0]).toContain("b");
  });

  it("focuses and selects the editor the moment it opens", async () => {
    const root = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS, editable: true }));
    // jsdom already reports the end position after focus() alone, so the only
    // honest pin for select() is the call itself (on the prototype, since the
    // input does not exist until the editor opens).
    // MUT:data-table-editor-select — dropping the select() call reddens the
    // spy below (focus alone already moves the caret to the end in jsdom).
    const select = vi.spyOn(HTMLInputElement.prototype, "select");
    (root.querySelectorAll("tbody tr")[0]!.querySelector(".hk-data-table__cell") as HTMLElement).dispatchEvent(
      new MouseEvent("dblclick", { bubbles: true }),
    );
    await nextTick();
    await nextTick();
    const input = root.querySelector(".hk-data-table__editor") as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    expect(select).toHaveBeenCalledTimes(1);
    select.mockRestore();
    expect(input.getAttribute("aria-label")).toBe("Edit Name");
    // typing reaches it: Enter commits without a second click
    input.value = "zed";
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    input.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    await nextTick();
    expect(root.querySelector(".hk-data-table__editor")).toBeNull();
  });

  it("consumes Escape so an enclosing dialog does not also close", async () => {
    const root = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS, editable: true }));
    (root.querySelectorAll("tbody tr")[0]!.querySelector(".hk-data-table__cell") as HTMLElement).dispatchEvent(
      new MouseEvent("dblclick", { bubbles: true }),
    );
    await nextTick();
    const input = root.querySelector(".hk-data-table__editor") as HTMLInputElement;
    let reachedHost = 0;
    const onHost = () => { reachedHost++; };
    root.addEventListener("keydown", onHost);
    const press = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    input.dispatchEvent(press);
    root.removeEventListener("keydown", onHost);
    expect(reachedHost).toBe(0);
    await nextTick();
    expect(press.defaultPrevented).toBe(true);
    expect(root.querySelector(".hk-data-table__editor")).toBeNull();
  });

  it("one edit emits once even when the host moves focus synchronously", async () => {
    const updates: HkDataRecord[][] = [];
    const root = mount(() =>
      h(HkDataTable, {
        fields: FIELDS,
        records: RECORDS,
        editable: true,
        "onUpdate:records": (next: HkDataRecord[]) => updates.push(next),
        "onCell-change": () => {
          // a host that focuses the next control right away blurs the editor
          (document.activeElement as HTMLElement | null)?.blur();
        },
      }),
    );
    (root.querySelectorAll("tbody tr")[0]!.querySelector(".hk-data-table__cell") as HTMLElement).dispatchEvent(
      new MouseEvent("dblclick", { bubbles: true }),
    );
    await nextTick();
    const input = root.querySelector(".hk-data-table__editor") as HTMLInputElement;
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    await nextTick();
    expect(updates).toHaveLength(1);
  });

  it("sorts a formula column by its computed value", async () => {
    formula.evalFormulaBatch.mockImplementation(async (items) => items.map((item, i) => ({ ok: true, value: i === 0 ? 9 : 1, code: "", detail: "" })));
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "total", label: "Total", type: "formula", formula: "{{name}}" },
    ];
    const root = mount(() => h(HkDataTable, { fields, records: RECORDS }));
    await flush();
    const button = root.querySelectorAll("thead th")[1]!.querySelector(".hk-data-table__sort") as HTMLElement;
    button.click();
    await nextTick();
    // 1 (the second record) sorts before 9
    expect(tbodyText(root)[0]).toContain("a");
    button.click();
    await nextTick();
    expect(tbodyText(root)[0]).toContain("b");
  });

  it("orders numeric formula results numerically (negatives and decimals)", async () => {
    // b -> -1, a -> -2: a string collation puts "-1" before "-2".
    formula.evalFormulaBatch.mockImplementation(async (items) =>
      items.map((item, i) => ({ ok: true, value: i === 0 ? -1 : -2, code: "", detail: "" })),
    );
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "delta", label: "Delta", type: "formula", formula: "{{name}}" },
    ];
    const root = mount(() => h(HkDataTable, { fields, records: RECORDS }));
    await flush();
    ([...root.querySelectorAll("thead th")][1]!.querySelector(".hk-data-table__sort") as HTMLElement).click();
    await nextTick();
    expect(tbodyText(root)[0]).toContain("a");
    formula.evalFormulaBatch.mockImplementation(async (items) =>
      items.map((_, i) => ({ ok: true, value: i === 0 ? 1.5 : 1.25, code: "", detail: "" })),
    );
    const decimals = mount(() => h(HkDataTable, { fields, records: RECORDS }));
    await flush();
    ([...decimals.querySelectorAll("thead th")][1]!.querySelector(".hk-data-table__sort") as HTMLElement).click();
    await nextTick();
    expect(tbodyText(decimals)[0]).toContain("a");
  });

  it("clears the sort when its column disappears", async () => {
    const fields = ref<HkDataField[]>(FIELDS);
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({ render: () => h(HkDataTable, { fields: fields.value, records: RECORDS }) });
    app.mount(container);
    mounts.push({ app, container });
    ([...container.querySelectorAll("thead th")][1]!.querySelector(".hk-data-table__sort") as HTMLElement).click();
    await nextTick();
    ([...container.querySelectorAll("thead th")][1]!.querySelector(".hk-data-table__sort") as HTMLElement).click();
    await nextTick();
    expect(tbodyText(container)[0]).toContain("10");
    // the sorted field goes away: the rows return to their own order
    fields.value = FIELDS.filter((f) => f.key !== "size");
    await nextTick();
    expect(tbodyText(container)[0]).toContain("b");
    expect(container.querySelector(".hk-data-table__sort-active")).toBeNull();
    // ...and bringing it back must NOT resurrect the dropped sort (the real
    // delta of the reset: a stale key would silently reorder again).
    fields.value = FIELDS;
    await nextTick();
    expect(tbodyText(container)[0]).toContain("b");
    expect(container.querySelector(".hk-data-table__sort-active")).toBeNull();
  });

  it("hands a consumer header slot the table's live sort state", async () => {
    const seen: Array<{ key: string | null; dir: string; index?: number; canSort?: boolean }> = [];
    const root = mount(() =>
      h(HkDataTable, { fields: FIELDS, records: RECORDS }, {
        "header-size": (p: {
          colIndex: number;
          canSort: boolean;
          sortKey: string | null;
          sortDirection: string;
          toggleSort: () => void;
        }) => {
          seen.push({ key: p.sortKey, dir: p.sortDirection, index: p.colIndex, canSort: p.canSort });
          return h("button", { class: "consumer-sort", onClick: p.toggleSort }, "size");
        },
      }),
    );
    // the payload names the column's position and that it can sort
    expect(seen.at(-1)).toEqual({ key: null, dir: "asc", index: 1, canSort: true });
    (root.querySelector(".consumer-sort") as HTMLElement).click();
    await nextTick();
    expect(seen.at(-1)).toEqual({ key: "size", dir: "asc", index: 1, canSort: true });
    expect(tbodyText(root)[0]).toContain("2");
  });

  it("gives every consumer header slot its own index and a sortable flag", () => {
    const seen: Array<{ key: string; index: number; canSort: boolean }> = [];
    const payload = (p: { col: { key: string }; colIndex: number; canSort: boolean }) => {
      seen.push({ key: p.col.key, index: p.colIndex, canSort: p.canSort });
      return h("span", null, p.col.key);
    };
    const root = mount(() =>
      h(HkDataTable, { fields: FIELDS, records: RECORDS }, {
        "header-name": payload,
        "header-size": payload,
      }),
    );
    void root;
    // every column sorts here (a text field is as sortable as a number one)
    expect(seen).toEqual([
      { key: "name", index: 0, canSort: true },
      { key: "size", index: 1, canSort: true },
    ]);
  });

  it("opens the editor from the keyboard (Enter / F2 on a focused cell)", async () => {
    const root = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS, editable: true }));
    const cell = root.querySelectorAll("tbody tr")[0]!.querySelector(".hk-data-table__cell") as HTMLElement;
    expect(cell.getAttribute("tabindex")).toBe("0");
    cell.dispatchEvent(new KeyboardEvent("keydown", { key: "F2", bubbles: true, cancelable: true }));
    await nextTick();
    expect(root.querySelector(".hk-data-table__editor")).not.toBeNull();
  });

  it("localizes the sort control's name and reflects its state", async () => {
    const root = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS }));
    const button = root.querySelectorAll("thead th")[0]!.querySelector(".hk-data-table__sort") as HTMLElement;
    expect(button.getAttribute("aria-label")).toBe("Sort by Name");
    expect(button.getAttribute("aria-sort")).toBeNull();
    button.click();
    await nextTick();
    expect(button.getAttribute("aria-label")).toBe("Name, sorted ascending");
    // aria-sort belongs on the column header (HkTable's <th>), not on a
    // button; the state travels in the label instead.
    expect(button.hasAttribute("aria-sort")).toBe(false);
  });

  it("paginates when pageSize is set and asks the host for a page", async () => {
    const records = Array.from({ length: 5 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, size: i } }));
    const asked: number[] = [];
    const root = mount(() =>
      h(HkDataTable, {
        fields: columnsTwo,
        records,
        pageSize: 2,
        page: 1,
        "onUpdate:page": (page: number) => asked.push(page),
      }),
    );
    expect(root.querySelector("nav.hk-pagination")).not.toBeNull();
    expect(tbodyText(root)).toHaveLength(2);
    expect(tbodyText(root)[0]).toContain("n0");
    // the pager only ASKS: the host owns the page
    (root.querySelector('button[aria-label="Next page"]') as HTMLElement).click();
    await nextTick();
    expect(asked.at(-1)).toBe(2);
  });

  it("shows the requested page and no pager when pageSize is 0", () => {
    const records = Array.from({ length: 5 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, size: i } }));
    const page2 = mount(() => h(HkDataTable, { fields: columnsTwo, records, pageSize: 2, page: 2 }));
    expect(tbodyText(page2)).toHaveLength(2);
    expect(tbodyText(page2)[0]).toContain("n2");
    const off = mount(() => h(HkDataTable, { fields: columnsTwo, records }));
    expect(off.querySelector("nav.hk-pagination")).toBeNull();
    expect(tbodyText(off)).toHaveLength(5);
  });

  it("virtualizes the rows and moves the window on scroll", async () => {
    const records = Array.from({ length: 40 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, size: i } }));
    const root = mount(() =>
      h(HkDataTable, { fields: columnsTwo, records, virtual: { height: 60, rowHeight: 20, overscan: 2 } }),
    );
    // ceil(60/20) + 2 * overscan = 7 rows
    expect(tbodyText(root)).toHaveLength(7);
    expect(tbodyText(root)[0]).toContain("n0");
    const viewport = root.querySelector(".hk-data-table__viewport") as HTMLElement;
    expect(viewport).not.toBeNull();
    viewport.scrollTop = 400;
    viewport.dispatchEvent(new Event("scroll"));
    await nextTick();
    // scrollTop 400 -> row 20; overscan 2 -> the window starts at row 18
    expect(tbodyText(root)[0]).toContain("n18");
    const pads = root.querySelectorAll(".hk-data-table__pad");
    expect(pads).toHaveLength(2);
    expect((pads[0] as HTMLElement).style.height).toBe("360px");
  });

  it("groups the rows under section bands when groupBy is set", () => {
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "g", label: "G", type: "text" },
    ];
    const records: HkDataRecord[] = [
      { id: "r1", cells: { name: "a", g: "A" } },
      { id: "r2", cells: { name: "b", g: "B" } },
      { id: "r3", cells: { name: "c", g: "A" } },
    ];
    const root = mount(() => h(HkDataTable, { fields, records, groupBy: "g" }));
    expect(root.querySelectorAll("tbody.hk-table-section-body")).toHaveLength(2);
    const bands = [...root.querySelectorAll("tr.hk-table-section-row th")].map((th) => th.textContent?.trim());
    expect(bands).toEqual(["A", "B"]);
    // the ungrouped table has none
    const plain = mount(() => h(HkDataTable, { fields, records }));
    expect(plain.querySelectorAll("tbody.hk-table-section-body")).toHaveLength(0);
  });

  it("forwards collapsible sections, section slots and the collapse events to HkTable", async () => {
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "g", label: "G", type: "text" },
      { key: "n", label: "N", type: "number" },
    ];
    const records: HkDataRecord[] = [
      { id: "r1", cells: { name: "a", g: "A", n: 1 } },
      { id: "r2", cells: { name: "b", g: "B", n: 2 } },
      { id: "r3", cells: { name: "c", g: "A", n: 3 } },
    ];
    const updates: string[][] = [];
    const toggles: Array<{ key: string; collapsed: boolean }> = [];
    const root = mount(() =>
      h(
        HkDataTable,
        {
          fields,
          records,
          groupBy: "g",
          collapsibleSections: true,
          collapsedSections: ["A"],
          sectionCells: true,
          "onUpdate:collapsedSections": (keys: string[]) => updates.push(keys),
          onSectionToggle: (payload: { key: string; collapsed: boolean }) => toggles.push(payload),
        },
        {
          "band-label": ({ section }: { section: { label?: string } }) =>
            h("span", { class: "probe-band-label" }, `label:${section.label}`),
          "section-n": ({ section }: { section: { label?: string } }) =>
            h("span", { class: "probe-n-agg" }, `agg:${section.label}`),
        },
      ),
    );
    const bodies = root.querySelectorAll("tbody.hk-table-section-body");
    expect(bodies).toHaveLength(2);
    // Section A is collapsed (controlled); B stays open.
    expect(bodies[0]!.querySelectorAll("tr.hk-table-row")).toHaveLength(0);
    expect(bodies[1]!.querySelectorAll("tr.hk-table-row")).toHaveLength(1);
    expect(root.querySelector(".probe-band-label")?.textContent).toBe("label:A");
    expect([...root.querySelectorAll(".probe-n-agg")].map((el) => el.textContent)).toEqual([
      "agg:A",
      "agg:B",
    ]);
    const toggle = bodies[0]!.querySelector<HTMLButtonElement>(".hk-table-section-toggle")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    toggle.click();
    await flush();
    expect(updates).toEqual([[]]);
    expect(toggles).toEqual([{ key: "A", collapsed: false }]);

    // The uncontrolled seed reaches HkTable too.
    const seeded = mount(() =>
      h(HkDataTable, {
        fields,
        records,
        groupBy: "g",
        collapsibleSections: true,
        defaultCollapsedSections: ["B"],
      }),
    );
    const seededBodies = seeded.querySelectorAll("tbody.hk-table-section-body");
    expect(seededBodies[0]!.querySelectorAll("tr.hk-table-row")).toHaveLength(2);
    expect(seededBodies[1]!.querySelectorAll("tr.hk-table-row")).toHaveLength(0);
  });

  it("forwards the whole-band section slot for band-mode groups", async () => {
    // MUT:dt-section-slot-forward — D5: the band-mode `section` slot rides
    // through HkDataTable (its cells-mode twin is pinned above); the
    // payload's collapsed/toggle extension is the HkTable contract.
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "g", label: "G", type: "text" },
    ];
    const records: HkDataRecord[] = [
      { id: "r1", cells: { name: "a", g: "A" } },
      { id: "r2", cells: { name: "b", g: "A" } },
    ];
    const seen: Array<{ key: string; collapsed: boolean; hasToggle: boolean }> = [];
    const root = mount(() =>
      h(
        HkDataTable,
        { fields, records, groupBy: "g", collapsibleSections: true },
        {
          section: (payload: {
            section: { key: string };
            collapsed: boolean;
            toggle: () => void;
          }) => {
            seen.push({
              key: payload.section.key,
              collapsed: payload.collapsed,
              hasToggle: typeof payload.toggle === "function",
            });
            return h("span", { class: "probe-band" }, payload.section.key);
          },
        },
      ),
    );
    expect(root.querySelector(".probe-band")?.textContent).toBe("A");
    expect(seen).toEqual([{ key: "A", collapsed: false, hasToggle: true }]);
  });

  it("renders column summaries in a footer row over the filtered rows", () => {
    const root = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS, summaries: { size: "sum" } }));
    const footer = root.querySelector("tr.hk-table-footer-row") as HTMLElement;
    expect(footer).not.toBeNull();
    expect([...footer.querySelectorAll("td")].map((td) => td.textContent?.trim())).toEqual(["", "12", ""]);
    // the summary covers the rows the filters let through, not only one page
    const filtered = mount(() =>
      h(HkDataTable, { fields: FIELDS, records: RECORDS, summaries: { size: "sum" }, filters: { ok: "false" } }),
    );
    const f2 = filtered.querySelector("tr.hk-table-footer-row") as HTMLElement;
    expect([...f2.querySelectorAll("td")].map((td) => td.textContent?.trim())).toEqual(["", "10", ""]);
    // no summaries -> no footer row at all
    const bare = mount(() => h(HkDataTable, { fields: FIELDS, records: RECORDS }));
    expect(bare.querySelector("tr.hk-table-footer-row")).toBeNull();
  });

  it("reacts to summaries being turned on and off at runtime", async () => {
    const summaries = ref<Record<string, HkDataSummaryMode> | undefined>(undefined);
    const root = mount(() =>
      h(HkDataTable, { fields: FIELDS, records: RECORDS, summaries: summaries.value }),
    );
    expect(root.querySelector("tr.hk-table-footer-row")).toBeNull();
    summaries.value = { size: "sum" };
    await nextTick();
    // the footer appears without the columns or fields changing
    const footer = root.querySelector("tr.hk-table-footer-row") as HTMLElement;
    expect(footer).not.toBeNull();
    expect([...footer.querySelectorAll("td")].map((td) => td.textContent?.trim())).toEqual(["", "12", ""]);
    summaries.value = undefined;
    await nextTick();
    // ...and disappears again (no empty tfoot band left behind)
    expect(root.querySelector("tr.hk-table-footer-row")).toBeNull();
  });

  it("resets the virtual scroll offset when the page changes", async () => {
    const records = Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, size: i } }));
    const page = ref(1);
    const root = mount(() =>
      h(HkDataTable, {
        fields: columnsTwo,
        records,
        pageSize: 3,
        page: page.value,
        virtual: { height: 40, rowHeight: 20, overscan: 0 },
      }),
    );
    // page 1 = n0..n2, two visible rows
    expect(tbodyText(root)[0]).toContain("n0");
    const viewport = root.querySelector(".hk-data-table__viewport") as HTMLElement;
    viewport.scrollTop = 40;
    viewport.dispatchEvent(new Event("scroll"));
    await nextTick();
    // the page has 3 rows and the window shows 2: scrolling to 40 clamps the
    // window start to row 1
    expect(tbodyText(root)[0]).toContain("n1");
    // page 2 starts at the top (n3), not at its tail
    page.value = 2;
    await nextTick();
    expect(viewport.scrollTop).toBe(0);
    expect(tbodyText(root)[0]).toContain("n3");
  });

  it("merges empty, blank and literal-dash groups into one band with a unique key", () => {
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "g", label: "G", type: "text" },
    ];
    const records: HkDataRecord[] = [
      { id: "r1", cells: { name: "a", g: null } },
      { id: "r2", cells: { name: "b", g: "" } },
      { id: "r3", cells: { name: "c", g: "\u2014" } },
      { id: "r4", cells: { name: "d", g: "X" } },
    ];
    const root = mount(() => h(HkDataTable, { fields, records, groupBy: "g" }));
    // MUT:datatable-group-blank-merge — one dash band + one X band; without
    // the blank normalisation two bodies share the key "—" and this reddens.
    expect(root.querySelectorAll("tbody.hk-table-section-body")).toHaveLength(2);
    const bands = [...root.querySelectorAll("tr.hk-table-section-row th")].map((th) => th.textContent?.trim());
    expect(bands).toEqual(["\u2014", "X"]);
  });

  it("rounds a fractional summary instead of printing float noise", () => {
    const fields: HkDataField[] = [{ key: "n", label: "N", type: "number" }];
    const records: HkDataRecord[] = [
      { id: "r1", cells: { n: 0.1 } },
      { id: "r2", cells: { n: 0.2 } },
      { id: "r3", cells: { n: 1.6666666666666667 } },
    ];
    const root = mount(() =>
      h(HkDataTable, { fields, records, summaries: { n: "sum" } }),
    );
    const footer = root.querySelector("tr.hk-table-footer-row") as HTMLElement;
    // 0.1 + 0.2 + 1.6666666666666667 = 1.9666666666666668 -> 1.966667
    expect(footer.querySelector("td")!.textContent?.trim()).toBe("1.966667");
    const avg = mount(() =>
      h(HkDataTable, { fields, records, summaries: { n: "avg" } }),
    );
    expect(avg.querySelector("tr.hk-table-footer-row td")!.textContent?.trim()).toBe("0.655556");
  });

  it("derives the page count by ceiling and reads the filtered total", () => {
    // 5 rows / 2 per page = 3 pages (a floor would strand the fifth row)
    const records = Array.from({ length: 5 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, size: i, ok: i % 2 === 0 } }));
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "size", label: "Size", type: "number" },
      { key: "ok", label: "OK", type: "boolean" },
    ];
    const root = mount(() => h(HkDataTable, { fields, records, pageSize: 2 }));
    // MUT:datatable-page-count-ceil — the pager lists EXACTLY three numbered
    // pages (a floor would list two and strand the fifth row).
    expect(numberedPageButtons(root)).toEqual(["1", "2", "3"]);
    // the total read-out counts the FILTERED rows, not the rendered slice
    const total = root.querySelector(".hk-pagination-total")!.textContent ?? "";
    expect(total).toContain("5");
    const filtered = mount(() => h(HkDataTable, { fields, records, pageSize: 2, filters: { ok: "true" } }));
    expect(filtered.querySelector(".hk-pagination-total")!.textContent).toContain("3");
    // MUT:datatable-page-count-filtered — 3 matching rows / 2 per page = 2
    // pages: the pager follows the FILTERED count, not the raw record count
    // (which would still list three).
    expect(numberedPageButtonCount(filtered)).toBe(2);
  });

  it("sums across pages and lets a consumer footer override a summary", () => {
    const records = Array.from({ length: 5 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, size: i } }));
    // page 2 shows rows 3–4 only; the footer still sums 0+1+2+3+4
    const paged = mount(() =>
      h(HkDataTable, { fields: columnsTwo, records, pageSize: 2, page: 2, summaries: { size: "sum" } }),
    );
    expect(tbodyText(paged)).toHaveLength(2);
    expect(paged.querySelector("tr.hk-table-footer-row td:nth-child(2)")!.textContent?.trim()).toBe("10");
    // a consumer footer slot wins over the summary for that cell
    const overridden = mount(() =>
      h(HkDataTable, { fields: columnsTwo, records, summaries: { size: "sum" } }, {
        "footer-size": () => h("span", { class: "custom-foot" }, "custom"),
      }),
    );
    expect(overridden.querySelector("tr.hk-table-footer-row .custom-foot")!.textContent).toBe("custom");
    expect(overridden.querySelector("tr.hk-table-footer-row td:nth-child(2)")!.textContent?.trim()).toBe("custom");
  });

  it("passes every summary mode through to the footer", () => {
    const records: HkDataRecord[] = [
      { id: "r1", cells: { size: 1 } },
      { id: "r2", cells: { size: 2 } },
      { id: "r3", cells: { size: 4 } },
    ];
    const foot = (mode: HkDataSummaryMode) =>
      mount(() => h(HkDataTable, { fields: columnsTwo, records, summaries: { size: mode } }))
        .querySelector("tr.hk-table-footer-row td:nth-child(2)")!.textContent?.trim();
    expect(foot("sum")).toBe("7");
    expect(foot("avg")).toBe("2.333333");
    expect(foot("count")).toBe("3");
    expect(foot("min")).toBe("1");
    expect(foot("max")).toBe("4");
  });

  it("keeps a fixed-height viewport but renders every grouped row", () => {
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "g", label: "G", type: "text" },
    ];
    const records = Array.from({ length: 40 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, g: i % 2 ? "B" : "A" } }));
    const root = mount(() =>
      h(HkDataTable, { fields, records, groupBy: "g", virtual: { height: 60, rowHeight: 20, overscan: 2 } }),
    );
    // MUT:datatable-group-viewport — dropping the viewport leaves the grouped
    // list unscrollable (the band grid grows the page instead of scrolling).
    const viewport = root.querySelector(".hk-data-table__viewport") as HTMLElement;
    expect(viewport).not.toBeNull();
    expect(viewport.style.maxHeight).toBe("60px");
    // grouping renders EVERY row under its band (a window would cut the
    // sections), and the spacers a window needs must not appear.
    expect(root.querySelectorAll("tbody.hk-table-section-body")).toHaveLength(2);
    expect(root.querySelectorAll("tbody.hk-table-section-body tr.hk-table-row")).toHaveLength(40);
    expect(root.querySelectorAll(".hk-data-table__pad")).toHaveLength(0);
  });

  it("defaults the overscan to six rows", () => {
    const records = Array.from({ length: 100 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, size: i } }));
    const root = mount(() =>
      h(HkDataTable, { fields: columnsTwo, records, virtual: { height: 100, rowHeight: 20 } }),
    );
    // ceil(100/20) + 2 * 6 = 17 rows with the default overscan
    expect(tbodyText(root)).toHaveLength(17);
    expect(tbodyText(root)[0]).toContain("n0");
  });

  it("keeps the virtual scroll offset when only the records are replaced", async () => {
    // MUT:datatable-scroll-reset-scope — widening the reset to `pagedRecords`
    // (any records replacement) makes this reddens: an edit commit or a
    // background refresh must not throw the user back to the top.
    const records = ref(
      Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, size: i } })),
    );
    const root = mount(() =>
      h(HkDataTable, {
        fields: columnsTwo,
        records: records.value,
        virtual: { height: 40, rowHeight: 20, overscan: 0 },
      }),
    );
    const viewport = root.querySelector(".hk-data-table__viewport") as HTMLElement;
    viewport.scrollTop = 60;
    viewport.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(tbodyText(root)[0]).toContain("n3");
    // the host replaces the array (an edit committed, a refresh landed)
    records.value = records.value.map((r) => ({ ...r }));
    await nextTick();
    // the window stays where the user scrolled to
    expect(viewport.scrollTop).toBe(60);
    expect(tbodyText(root)[0]).toContain("n3");
  });

  it("falls back to a plain table when the virtual row height is not positive", () => {
    // MUT:datatable-virtual-rowheight-guard — without the `rowHeight > 0` guard
    // the window math divides by zero and renders NO rows at all.
    const records = Array.from({ length: 4 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, size: i } }));
    const root = mount(() =>
      h(HkDataTable, { fields: columnsTwo, records, virtual: { height: 100, rowHeight: 0 } }),
    );
    expect(root.querySelector(".hk-data-table__viewport")).toBeNull();
    expect(tbodyText(root)).toHaveLength(4);
  });

  it("falls back to a plain table when the virtual HEIGHT is not positive", () => {
    // MUT:datatable-virtual-height-guard — a zero-height viewport would render
    // MAX-HEIGHT: 0px and hide every row; the component treats it as off.
    const records = Array.from({ length: 4 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, size: i } }));
    const root = mount(() =>
      h(HkDataTable, { fields: columnsTwo, records, virtual: { height: 0, rowHeight: 20 } }),
    );
    expect(root.querySelector(".hk-data-table__viewport")).toBeNull();
    expect(tbodyText(root)).toHaveLength(4);
  });

  it("resets the virtual scroll when a filter CONTENT changes, not on identity", async () => {
    // MUT:datatable-filter-signature — the filter map is watched by CONTENT:
    // an inline literal must not reset the scroll on every parent render, and
    // an in-place key change must.
    //
    // The pin reads the PAD HEIGHT the component renders from its own
    // scrollTop ref, not element.scrollTop: happy-dom clamps a shrunk
    // table's scroll offset at unpredictable moments, so the element's
    // value cannot distinguish "reset" from "clamped".
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "size", label: "Size", type: "number" },
      { key: "tag", label: "Tag", type: "text" },
    ];
    const records = Array.from({ length: 40 }, (_, i) => ({
      id: `r${i}`,
      cells: { name: `n${i}`, size: i, tag: i < 30 ? "a" : "b" },
    }));
    const filters = ref<Record<string, string>>({ name: "", tag: "" });
    const root = mount(() =>
      h(HkDataTable, {
        fields,
        records,
        filters: filters.value,
        virtual: { height: 40, rowHeight: 20, overscan: 0 },
      }),
    );
    const padTop = () => (root.querySelector(".hk-data-table__pad") as HTMLElement).style.height;
    const viewport = root.querySelector(".hk-data-table__viewport") as HTMLElement;
    viewport.scrollTop = 200;
    viewport.dispatchEvent(new Event("scroll"));
    await nextTick();
    // the window starts at row 10, so the top spacer is 10 * 20px
    expect(padTop()).toBe("200px");
    // a NEW literal object with the same content: same window, no reset
    filters.value = { name: "", tag: "" };
    await nextTick();
    expect(padTop()).toBe("200px");
    // ...and REORDERED keys with the same content are the same filter set:
    // the signature sorts its entries, so this must not reset either
    // (MUT:datatable-filter-key-order — without the sort it resets).
    filters.value = { tag: "", name: "" };
    await nextTick();
    expect(padTop()).toBe("200px");
    // an in-place key change keeps 30 rows (n0..n29) but the meaning changed:
    // the window must go back to the top (no reset -> start stays at row 10)
    filters.value.tag = "a";
    await nextTick();
    await nextTick();
    expect(padTop()).toBe("0px");
    expect(root.querySelector("tbody td")!.textContent?.trim()).toBe("n0");
  });

  it("treats a blank filter value as no filter for the scroll reset", async () => {
    // MUT:datatable-filter-blank — `filterRecords` skips a blank value, so
    // { name: "" } filters nothing and must not reset the scroll; a signature
    // that stringifies every entry would.
    const filters = ref<Record<string, string>>({});
    const records = Array.from({ length: 40 }, (_, i) => ({ id: `r${i}`, cells: { name: `n${i}`, size: i } }));
    const root = mount(() =>
      h(HkDataTable, {
        fields: columnsTwo,
        records,
        filters: filters.value,
        virtual: { height: 40, rowHeight: 20, overscan: 0 },
      }),
    );
    const padTop = () => (root.querySelector(".hk-data-table__pad") as HTMLElement).style.height;
    const viewport = root.querySelector(".hk-data-table__viewport") as HTMLElement;
    viewport.scrollTop = 200;
    viewport.dispatchEvent(new Event("scroll"));
    await nextTick();
    expect(padTop()).toBe("200px");
    filters.value = { name: "" };
    await nextTick();
    expect(padTop()).toBe("200px");
  });

  // ── multi-column sort ───────────────────────────────────────────────

  it("applies a default multi-column sort in declared priority order", () => {
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "cpu", label: "CPU", type: "number" },
      { key: "mem", label: "Memory", type: "number" },
    ];
    const records: HkDataRecord[] = [
      { id: "p1", cells: { name: "a", cpu: 10, mem: 100 } },
      { id: "p2", cells: { name: "b", cpu: 50, mem: 100 } },
      { id: "p3", cells: { name: "c", cpu: 1, mem: 200 } },
    ];
    const root = mount(() =>
      h(HkDataTable, {
        fields,
        records,
        defaultSort: [
          { field: "mem", direction: "desc" },
          { field: "cpu", direction: "desc" },
        ],
      }),
    );
    const firstCell = () =>
      [...root.querySelectorAll("tbody tr")].map((tr) => tr.querySelector("td")!.textContent?.trim());
    // MUT:datatable-default-multisort — sorting by the stack means the memory
    // tie (100 MB) falls through to CPU desc: b (50) before a (10). Sorting by
    // one column only (or re-sorting) loses that order.
    expect(firstCell()).toEqual(["c", "b", "a"]);
    // both columns report their own state, and the rank says which leads
    const active = [...root.querySelectorAll(".hk-data-table__sort-active")];
    expect(active.map((button) => button.querySelector(".hk-data-table__label")!.textContent)).toEqual([
      "CPU",
      "Memory",
    ]);
    expect(active.map((button) => button.getAttribute("aria-label"))).toEqual([
      "CPU, sorted descending",
      "Memory, sorted descending",
    ]);
    // the badge is the column's STACK position: Memory leads (1), CPU follows (2)
    expect([...root.querySelectorAll(".hk-data-table__sort-rank")].map((el) => el.textContent)).toEqual([
      "2",
      "1",
    ]);
  });

  it("cycles each column between asc, desc and off without clearing the others", async () => {
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "size", label: "Size", type: "number" },
    ];
    const records: HkDataRecord[] = [
      { id: "r1", cells: { name: "b", size: 5 } },
      { id: "r2", cells: { name: "a", size: 5 } },
      { id: "r3", cells: { name: "c", size: 1 } },
    ];
    const stacks: Array<Array<{ field: string; direction: string }>> = [];
    const root = mount(() =>
      h(HkDataTable, {
        fields,
        records,
        defaultSort: [],
        "onSorts-change": (next: Array<{ field: string; direction: string }>) => stacks.push(next),
      }),
    );
    const button = (index: number) =>
      root.querySelectorAll("thead th")[index]!.querySelector(".hk-data-table__sort") as HTMLElement;
    const firstCell = () =>
      [...root.querySelectorAll("tbody tr")].map((tr) => tr.querySelector("td")!.textContent?.trim());
    const ranks = () => [...root.querySelectorAll(".hk-data-table__sort-rank")].map((el) => el.textContent);
    // size asc: r3 (1) leads, the 5-tie keeps the fixture order
    button(1).click();
    await nextTick();
    expect(stacks.at(-1)).toEqual([{ field: "size", direction: "asc" }]);
    expect(firstCell()).toEqual(["c", "b", "a"]);
    expect(ranks()).toEqual([]);
    // MUT:datatable-multisort-retain — clicking name ADDS it (asc) instead of
    // replacing size; the rows now sort by size then name.
    button(0).click();
    await nextTick();
    expect(stacks.at(-1)).toEqual([
      { field: "size", direction: "asc" },
      { field: "name", direction: "asc" },
    ]);
    expect(firstCell()).toEqual(["c", "a", "b"]);
    expect(ranks()).toEqual(["2", "1"]);
    // second click on the same column: it flips to desc, others stay
    button(0).click();
    await nextTick();
    expect(stacks.at(-1)).toEqual([
      { field: "size", direction: "asc" },
      { field: "name", direction: "desc" },
    ]);
    expect(firstCell()).toEqual(["c", "b", "a"]);
    // third click: that column goes away, the retained sort still applies
    button(0).click();
    await nextTick();
    expect(stacks.at(-1)).toEqual([{ field: "size", direction: "asc" }]);
    expect(firstCell()).toEqual(["c", "b", "a"]);
    expect(ranks()).toEqual([]);
  });

  it("sorts by a controlled multiSort stack and only asks the host to change it", async () => {
    const records: HkDataRecord[] = [
      { id: "r1", cells: { name: "b", size: 5 } },
      { id: "r2", cells: { name: "a", size: 5 } },
    ];
    const stack = ref<Array<{ field: string; direction: "asc" | "desc" }>>([{ field: "size", direction: "asc" }]);
    const updates: Array<Array<{ field: string; direction: string }>> = [];
    const root = mount(() =>
      h(HkDataTable, {
        fields: columnsTwo,
        records,
        multiSort: stack.value,
        "onUpdate:multiSort": (next: Array<{ field: string; direction: string }>) => updates.push(next),
      }),
    );
    const firstCell = () =>
      [...root.querySelectorAll("tbody tr")].map((tr) => tr.querySelector("td")!.textContent?.trim());
    // the tie keeps the fixture order until a secondary key exists
    expect(firstCell()).toEqual(["b", "a"]);
    root.querySelectorAll("thead th")[0]!.querySelector(".hk-data-table__sort")!.dispatchEvent(new Event("click"));
    await nextTick();
    expect(updates.at(-1)).toEqual([
      { field: "size", direction: "asc" },
      { field: "name", direction: "asc" },
    ]);
    // the host owns the stack: an ignored emit leaves the arrangement alone
    expect(firstCell()).toEqual(["b", "a"]);
    stack.value = updates.at(-1) as Array<{ field: string; direction: "asc" | "desc" }>;
    await nextTick();
    expect(firstCell()).toEqual(["a", "b"]);
  });

  it("treats a null sort prop as omitted instead of throwing the render", async () => {
    // MUT:datatable-multisort-null — Vue admits null for an optional Array
    // prop; a `!== undefined` guard hands null to `.filter` and the render
    // throws. A null stack must behave like no stack at all.
    const mountNull = (props: Record<string, unknown>) =>
      mount(() => h(HkDataTable, { fields: columnsTwo, records: [{ id: "r1", cells: { name: "a", size: 1 } }], ...props }));
    const controlled = mountNull({ multiSort: null as unknown as HkDataSort[] });
    expect(tbodyText(controlled)).toHaveLength(1);
    const uncontrolled = mountNull({ defaultSort: null as unknown as HkDataSort[] });
    expect(tbodyText(uncontrolled)).toHaveLength(1);
    // A null stack is not a controlled one: a header click still sorts
    // internally (the legacy single-column contract), without emitting the
    // multi-column events.
    const stacks: unknown[] = [];
    const clickable = mount(() =>
      h(HkDataTable, {
        fields: columnsTwo,
        records: [
          { id: "r1", cells: { name: "b", size: 5 } },
          { id: "r2", cells: { name: "a", size: 1 } },
        ],
        multiSort: null as unknown as HkDataSort[],
        onSortsChange: (next: unknown) => stacks.push(next),
      }),
    );
    clickable.querySelectorAll("thead th")[1]!.querySelector(".hk-data-table__sort")!.dispatchEvent(new Event("click"));
    await nextTick();
    // size ascending: a (1) before b (5) — the row text is name + size.
    expect(tbodyText(clickable)).toEqual(["a1", "b5"]);
    expect(stacks).toEqual([]);
  });

  it("hands field width and align through to the table columns", () => {
    const fields: HkDataField[] = [
      { key: "name", label: "Name", type: "text" },
      { key: "pid", label: "PID", type: "number", width: "84px", align: "right" },
    ];
    const records: HkDataRecord[] = [{ id: "r1", cells: { name: "a", pid: 42 } }];
    const root = mount(() => h(HkDataTable, { fields, records }));
    const th = root.querySelectorAll("thead th")[1] as HTMLElement;
    expect(th.style.width).toBe("84px");
    expect(th.classList.contains("hk-text-right")).toBe(true);
    expect((root.querySelectorAll("tbody td")[1] as HTMLElement).classList.contains("hk-text-right")).toBe(true);
    // an unset width leaves the column to size itself
    expect((root.querySelectorAll("thead th")[0] as HTMLElement).style.width).toBe("");
  });

  it("mounts the scroll-range dock over a grouped fixed-height viewport", async () => {
    const originalResizeObserver = globalThis.ResizeObserver;
    class StubResizeObserver {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }
    globalThis.ResizeObserver = StubResizeObserver as unknown as typeof ResizeObserver;
    try {
      const fields: HkDataField[] = [
        { key: "name", label: "Name", type: "text" },
        { key: "g", label: "G", type: "text" },
      ];
      const records = Array.from({ length: 40 }, (_, i) => ({
        id: `r${i}`,
        cells: { name: `n${i}`, g: i % 2 ? "B" : "A" },
      }));
      const Shell = defineComponent({
        setup() {
          // Document-mode HkFaceShell provides this marker to its fallback
          // dock's subtree. The table's bounded viewport must still activate.
          provide(HK_SCROLL_PROGRESS_DOCK_ACTIVE, true);
          return () => h(HkDataTable, {
            fields,
            records,
            groupBy: "g",
            virtual: { height: 80, rowHeight: 20 },
            scrollDock: true,
          });
        },
      });
      const root = mount(() => h(Shell));
      await nextTick();
      const host = root.querySelector(".hk-data-table__dock-host") as HTMLElement;
      expect(host).not.toBeNull();
      // the table sits INSIDE the dock slot, so HkTable registers with THIS
      // dock's registrar (no wrapper needed) and the pill knows the list.
      const scope = host.querySelector(".hk-scroll-progress-dock-scope") as HTMLElement;
      expect(scope).not.toBeNull();
      expect(scope.querySelector(".hk-data-table__viewport")).not.toBeNull();
      // the standard pill is mounted, teleported onto the positioned host
      expect(host.querySelector(".hk-scroll-progress-dock")).not.toBeNull();
      // the dock counts DOM rows, so the whole list renders (no window pads)
      expect(scope.querySelectorAll(".hk-data-table__pad")).toHaveLength(0);
      expect(root.querySelectorAll("tbody.hk-table-section-body tr.hk-table-row")).toHaveLength(40);
    } finally {
      if (originalResizeObserver) globalThis.ResizeObserver = originalResizeObserver;
      else delete (globalThis as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
    }
  });
});
