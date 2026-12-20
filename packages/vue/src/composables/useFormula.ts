// HkDataTable formula engine — the Vue door onto hikari-wasm-formula.
//
// The pest-based Rust component (packages/wasm/formula) is the single
// definition of the formula language; this file is the typed, lazily
// loaded surface HkDataTable calls. Loading goes through the tairitsu host
// client's async door (`loadComponent`) exactly like useHighlight — the
// client publishes the capability declaration before it evaluates the
// wrapper, an ordering a bare `import()` cannot give (ES imports hoist).
//
// Unlike highlighting there is no "plain until loaded" fallback to render:
// a formula's value is either the engine's answer or a typed error, and
// both are real cell content. So the surface is async and callers await
// `evalFormula`; a load failure surfaces as a `{ code: "engine-unavailable" }`
// outcome rather than a throw into a render.

import {
  HostClientError,
  loadComponent,
  type HostComponent,
} from "@celestia-island/tairitsu-host-client";
import type { Cell, EvalOutcome } from "../wasm/formula/hikari_wasm_formula.js";

/** The capability declaration this component runs under. Empty for the
 *  same reason as highlight: the artifact's `interfaces/` are type
 *  declarations only and it gets WASI from its own preview2-shim imports,
 *  so declaring anything makes `buildImports` refuse the load. */
const FORMULA_CAPABILITIES = { interfaces: [] as string[], wasiModules: [] as string[] } as const;

/** jco names the export after the WIT func: `eval`. (highlight's is also
 *  bare; scene3d's `build-fleet-scene` becomes `buildFleetScene`.) */
const FORMULA_EXPORT = "eval";

let surface: HostComponent | null = null;
let loadPromise: Promise<HostComponent | null> | null = null;

function ensureLoaded(): Promise<HostComponent | null> {
  if (surface) return Promise.resolve(surface);
  if (!loadPromise) {
    loadPromise = loadComponent({
      wrapper: "hikari_wasm_formula.js",
      capabilities: FORMULA_CAPABILITIES,
      loaders: {
        // A static-analysable relative specifier: Vite emits the artifact
        // as its own chunk and the module stays `vi.mock`-replaceable.
        importModule: () =>
          import("../wasm/formula/hikari_wasm_formula.js") as Promise<Record<string, unknown>>,
      },
    })
      .then((loaded) => {
        surface = loaded;
        return loaded;
      })
      .catch(() => {
        // Load failed — clear so the next call retries.
        loadPromise = null;
        return null;
      });
  }
  return loadPromise;
}

/** A cell as HkDataTable holds it. `null` / `undefined` are a BLANK (the
 *  WIT `empty` variant), distinct from a key that is absent altogether
 *  (which the engine reports as `unknown-column`). */
export type FormulaCell = string | number | boolean | null | undefined;

/** The engine's answer, already adapted: a value on success, a typed
 *  error otherwise. `code` is the stable WIT tag plus one Vue-side tag,
 *  `engine-unavailable`, for a wrapper that never loaded. */
export interface FormulaResult {
  ok: boolean;
  value: FormulaCell;
  code: string;
  detail: string;
}

function toCell(v: FormulaCell): Cell {
  if (v === null || v === undefined) return { tag: "empty" };
  if (typeof v === "boolean") return { tag: "boolean", val: v };
  if (typeof v === "number") return { tag: "number", val: v };
  return { tag: "text", val: v };
}

function fromCell(c: Cell | undefined): FormulaCell {
  if (!c) return null;
  switch (c.tag) {
    case "boolean":
    case "number":
    case "text":
      return c.val;
    default:
      return null;
  }
}

/**
 * Adapt the generated record to this module's contract. Split out from
 * `evalFormula` so the seam can be pinned table-driven without the
 * lazy-loading mock in the way (the useHighlight precedent).
 */
export function adaptFormulaResult(result: EvalOutcome): FormulaResult {
  return {
    ok: result.ok,
    value: result.ok ? fromCell(result.value) : null,
    code: result.code,
    detail: result.detail,
  };
}

/** Evaluate `formula` against one row's `cells`. Loads the engine on first
 *  use; a load failure is reported, never thrown. */
export async function evalFormula(
  formula: string,
  cells: Record<string, FormulaCell>,
): Promise<FormulaResult> {
  const loaded = await ensureLoaded();
  if (!loaded) {
    return { ok: false, value: null, code: "engine-unavailable", detail: "the formula engine did not load" };
  }
  try {
    const entries: Array<[string, Cell]> = Object.entries(cells).map(([k, v]) => [k, toCell(v)]);
    return adaptFormulaResult(loaded.call<EvalOutcome>(FORMULA_EXPORT, formula, entries));
  } catch (error) {
    // A guest trap or a missing export must degrade to a typed outcome, not
    // throw into a render (HkDataTable calls this from a cell slot).
    const detail = error instanceof HostClientError ? error.message : String(error);
    return { ok: false, value: null, code: "engine-unavailable", detail };
  }
}

/** Evaluate many formulas in one turn — HkDataTable recomputes a whole
 *  column at once, and the engine load is shared across the batch. */
export async function evalFormulaBatch(
  items: Array<{ formula: string; cells: Record<string, FormulaCell> }>,
): Promise<FormulaResult[]> {
  await ensureLoaded();
  return Promise.all(items.map((it) => evalFormula(it.formula, it.cells)));
}
