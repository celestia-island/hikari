// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.

import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";

import HIconButton from "./HkIconButton";
import { useI18n } from "../i18n/context";
import "./HkCodeEditor.scss";

/** The result of one pure text transform over the editor's source +
 *  selection — the same shape HkMarkdownEditor's `MarkdownTextEdit`
 *  speaks: plain string indices into `text`, the coordinates a
 *  textarea's selectionStart/selectionEnd use. */
export interface CodeEditorTextEdit {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

/**
 * Per-line geometry row — the seam the minimap renders from.
 *
 *  `line` is the 1-based logical line number (the gutter's own number,
 *  counted under the SAME trailing-newline rule HkCodeHighlight
 *  documents). `top` is the pixel offset of the line's FIRST visual row
 *  from the content top and `height` the line's total pixel height — one
 *  row when the line is unwrapped, the sum of its wrapped rows when
 *  `wrap` is on. The built-in minimap maps this table straight onto its
 *  canvas, and the table stays the component's ONLY exposed member
 *  (`ref.lineGeometry`), so a host can render its own overview from the
 *  same rows without re-deriving anything.
 */
export interface HkCodeEditorLineGeometry {
  line: number;
  top: number;
  height: number;
}

function clampIndex(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * The line count the gutter renders. Rust's `str::lines()` counts a
 * trailing newline as the END of the last line rather than as one more
 * empty line — the same rule HkCodeHighlight's gutter documents — so an
 * editor's numbers agree line for line with what a highlight card shows
 * for the same text, and typing the final newline moves the caret to line
 * N+1 without painting a N+1 gutter cell (the caret row is line N+1's
 * empty tail, which the next keystroke fills).
 */
export function codeEditorLineCount(source: string): number {
  if (source === "") return 0;
  const rows = source.split(/\r?\n/);
  if (rows.length > 1 && rows[rows.length - 1] === "") rows.pop();
  return rows.length;
}

/**
 * Pretty-print JSON text (pure). The `json` language's formatter: the
 * parsed value re-stringified with a two-space indent — `JSON.stringify`
 * adds no trailing newline and neither does this. Unparseable input
 * (including the empty string) returns `null`: the caller reports the
 * failure and leaves the text untouched.
 */
export function formatJsonSource(source: string): string | null {
  try {
    const parsed: unknown = JSON.parse(source);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return null;
  }
}

/** The built-in formatters, keyed by the `language` prop. An unknown or
 *  empty language resolves to no formatter: the format affordance (dock
 *  button AND the Alt+Shift+F binding) stays hidden and inert. A new
 *  language joins by adding one pure `string -> string | null` entry. */
const FORMATTERS: Record<string, (source: string) => string | null> = {
  json: formatJsonSource,
};

/**
 * Insert two spaces at the selection (pure) — the editor's Tab. A
 * non-empty selection is REPLACED by the two spaces; a collapsed caret
 * gains them at its point and parks after them.
 */
export function codeEditorIndent(
  source: string,
  selectionStart: number,
  selectionEnd: number,
): CodeEditorTextEdit {
  const start = clampIndex(selectionStart, 0, source.length);
  const end = clampIndex(selectionEnd, start, source.length);
  const text = source.slice(0, start) + "  " + source.slice(end);
  const caret = start + 2;
  return { text, selectionStart: caret, selectionEnd: caret };
}

/**
 * Remove up to two leading spaces from each selected line (pure) — the
 * editor's Shift+Tab. The operated range is the full line range
 * containing the selection (a caret mid-line still outdents that whole
 * line, the same convention as HkMarkdownEditor's `applyLinePrefix`);
 * lines with fewer than two leading spaces lose what they have. The
 * returned selection covers the rewritten lines, anchored where the first
 * line's text now starts.
 */
export function codeEditorOutdent(
  source: string,
  selectionStart: number,
  selectionEnd: number,
): CodeEditorTextEdit {
  const start = clampIndex(selectionStart, 0, source.length);
  const end = clampIndex(selectionEnd, start, source.length);
  // start === 0 has NO preceding newline to search for - lastIndexOf on a
  // leading-newline source then finds index 0 and lands lineStart PAST it
  // while lineEnd clamps to 0, and the reassembly grows the text
  // (measured: outdent("\nfoo", 0, 0) once returned "\n\nfoo").
  const lineStart = start === 0 ? 0 : source.lastIndexOf("\n", start - 1) + 1;
  const newlineAfter = source.indexOf("\n", end);
  const lineEnd = newlineAfter === -1 ? source.length : newlineAfter;

  let cursor = lineStart;
  let outStart = lineStart;
  let outEnd = lineStart;
  const rebuilt = source
    .slice(lineStart, lineEnd)
    .split("\n")
    .map((line, index) => {
      const cut = /^ {1,2}/.exec(line)?.[0].length ?? 0;
      const rebuiltLine = line.slice(cut);
      if (index === 0) outStart = cursor + cut;
      cursor += rebuiltLine.length;
      outEnd = cursor;
      cursor += 1; // the newline this line was split on
      return rebuiltLine;
    })
    .join("\n");

  return {
    text: source.slice(0, lineStart) + rebuilt + source.slice(lineEnd),
    selectionStart: outStart,
    selectionEnd: outEnd,
  };
}

/** The gutter chip's auto-hide delay — long enough to read the sentence,
 *  short enough not to linger over the corrected text. */
const INVALID_CHIP_MS = 2500;

/** The minimap column's width in CSS px — the sheet spells the same 4rem;
 *  this fallback covers a pre-layout tick (happy-dom reads clientWidth 0). */
const MINIMAP_COLUMN_PX = 64;
/** Bar heights: the sparse regime draws 2px bars with ≥1px gaps; the dense
 *  regime floors at 1px. Positions stay content-proportional in both — the
 *  pitch floor is what SAMPLES (a row whose pixel slot is already painted
 *  is skipped), not a separate code path. */
const MINIMAP_BAR_MAX_PX = 2;
const MINIMAP_BAR_MIN_PX = 1;
/** Above this line count the per-character tint walk is dropped: the map
 *  degrades to one block per painted row (the redraw ceiling the docs
 *  quote). Bar positions and the cursor are unaffected. */
const MINIMAP_CLASS_WALK_MAX_LINES = 4000;
/** Tint runs painted per line in the sparse regime — the column only has
 *  so many pixels; past the cap the tail merges into the last run. */
const MINIMAP_MAX_RUNS_PER_LINE = 48;
/** The bar's horizontal inset inside the column, CSS px. */
const MINIMAP_PAD_PX = 2;

/** The character class of one source character: 0 whitespace (skipped),
 *  1 word chars, 2 punctuation/operators, 3 string/digit literals. A quote
 *  opens/closes the string state for the run it delimits — a heuristic,
 *  not a lexer: the map needs tint groups, not a token stream. */
function minimapCharClass(ch: string, state: { inString: boolean; quote: string }): 0 | 1 | 2 | 3 {
  if (state.inString) {
    if (ch === state.quote) state.inString = false;
    return 3;
  }
  if (/\s/.test(ch)) return 0;
  if (ch === '"' || ch === "'" || ch === "`") {
    state.inString = true;
    state.quote = ch;
    return 3;
  }
  if (/[0-9]/.test(ch)) return 3;
  if (/\w/.test(ch)) return 1;
  return 2;
}

/** One line's tint runs: consecutive same-class characters grouped into
 *  [from, to, class] triples, whitespace dropped, capped at
 *  {@link MINIMAP_MAX_RUNS_PER_LINE} (the tail merges into the last run). */
function minimapRuns(text: string): Array<[number, number, 1 | 2 | 3]> {
  if (text.length === 0) return [];
  const runs: Array<[number, number, 1 | 2 | 3]> = [];
  const state = { inString: false, quote: "" };
  let start = 0;
  let cls = minimapCharClass(text[0], state);
  for (let index = 1; index <= text.length; index += 1) {
    const next = index < text.length ? minimapCharClass(text[index], state) : -1;
    if (next !== cls) {
      if (cls !== 0) {
        if (runs.length < MINIMAP_MAX_RUNS_PER_LINE) {
          runs.push([start, index, cls as 1 | 2 | 3]);
        } else {
          runs[runs.length - 1][1] = index;
        }
      }
      cls = next as 0 | 1 | 2 | 3;
      start = index;
    }
  }
  return runs;
}

/**
 * HkCodeEditor — the family's editable code surface: a line-number gutter
 * (HkCodeHighlight's counting rule) beside a plain textarea, plus a
 * format dock in the frame's bottom-right corner.
 *
 * Formatting is a PURE string transform keyed by `language` (today only
 * `json`): the dock's icon button and the Alt+Shift+F binding run the
 * same path — success replaces the text (scroll restored proportionally,
 * caret to the end), failure emits `formatError`, flashes a transient
 * invalid chip and leaves the text untouched. Tab / Shift+Tab are pure
 * indent/outdent transforms; IME composition (isComposing) is never
 * hijacked.
 *
 * Gutter geometry: with `wrap` off one logical line IS one visual row, so
 * the cells flow naturally and the whole column translates by
 * `-scrollTop` on the textarea's scroll event — exact by construction.
 * With `wrap` on a logical line may span visual rows, so a hidden mirror
 * div (identical text metrics, one div per logical line) is measured via
 * nextTick + ResizeObserver and each gutter number is positioned at its
 * line's measured offset. Both modes fill one table of
 * {@link HkCodeEditorLineGeometry} — per-line `{top, height}` — which is
 * the table the minimap renders from (no re-measuring). The mirror is
 * an O(lines) DOM: documents in the tens of thousands of lines should
 * keep `wrap` off.
 *
 * Vue-only today (no Rust twin): the raw-text lane it serves (chest's
 * JSON-options modal) has no SSR renderer yet.
 */
export default defineComponent({
  name: "HkCodeEditor",
  props: {
    /** The controlled source text; every input emits `update:modelValue`. */
    modelValue: { type: String, default: "" },
    /** Formatter selector. Only `json` has a built-in formatter today; an
     *  unknown or empty language hides the format affordance entirely. */
    language: { type: String, default: "" },
    /** Render the line-number gutter beside the textarea.
     *  `#[default(true)]`, the HkCodeHighlight prop of the same name. */
    lineNumbers: { type: Boolean, default: true },
    /** Soft-wrap long lines (textarea `wrap=soft`) instead of scrolling
     *  horizontally (`wrap=off`). Wrapped mode pays the O(lines) mirror
     *  that measures each logical line's visual rows — see the header. */
    wrap: { type: Boolean, default: false },
    /** Disables the textarea and hides the format dock. */
    disabled: { type: Boolean, default: false },
    /** Placeholder written onto the textarea. */
    placeholder: { type: String, default: "" },
    /** The frame's height in text lines — a CSS-var-driven min-height;
     *  content scrolls inside the frame either way. */
    rows: { type: Number, default: 12 },
    /** Standalone editors keep their border/radius/shadow; an embedded
     *  pane passes `false` so the outer card owns the only frame. Lands
     *  on the root as `data-framed` — the HkCodeHighlight semantics. */
    framed: { type: Boolean, default: true },
    /** The right-edge content minimap. On by default — normal
     *  presentation, opt-out per host. The column renders only when the
     *  content overflows the frame vertically (VS Code's rule); a
     *  disabled editor still shows it, inert. `lineNumbers=false` empties
     *  the geometry table, which hides the column with it. */
    minimap: { type: Boolean, default: true },
    /** Accessible name for the textarea, written through when non-empty
     *  (the family always names its editing surface; hosts that render a
     *  visible label pass it here). */
    ariaLabel: { type: String, default: "" },
  },
  emits: {
    "update:modelValue": (_source: string) => true,
    formatError: (_detail: { message: string }) => true,
  },
  setup(props, { emit, expose }) {
    const { t } = useI18n();
    const textareaRef = ref<HTMLTextAreaElement | null>(null);
    const mirrorRef = ref<HTMLDivElement | null>(null);
    const gutterCellsRef = ref<HTMLDivElement | null>(null);
    const minimapRef = ref<HTMLDivElement | null>(null);
    const minimapMapRef = ref<HTMLCanvasElement | null>(null);
    const minimapCursorRef = ref<HTMLCanvasElement | null>(null);

    /** The textarea's scrollTop, applied to the gutter as a translateY.
     *  A ref, not a DOM write, so the transform stays on the render path
     *  and a test can read it off the element. */
    const scrollTop = ref(0);

    /** Per-line geometry — the gutter's positioning data and the
     *  minimap's input (see {@link HkCodeEditorLineGeometry}).
     *  Re-measured after every value/wrap change and on textarea resize.
     *  Exposed below: a host renders its own overview straight off this
     *  table instead of re-deriving the measurements. */
    const lineGeometry = ref<HkCodeEditorLineGeometry[]>([]);
    // The SEAM, literally: the only public member. The built-in minimap
    // consumes the same table in-component; a host can mount the editor
    // with a ref and render its own overview from `ref.lineGeometry`.
    expose({ lineGeometry });

    /** Whether the minimap column is on the screen at all: the prop AND
     *  vertical overflow of the geometry table past the frame height.
     *  Recomputed on the geometry sync's cadence (nextTick after a
     *  value/wrap/lineNumbers/minimap change or a pane resize). */
    const minimapShown = ref(false);

    /** The transient invalid chip. `formatError`'s visual half: shown on
     *  a failed format, auto-hidden after {@link INVALID_CHIP_MS}. */
    const invalid = ref(false);
    let chipTimer: ReturnType<typeof setTimeout> | null = null;

    const lineCount = computed(() => codeEditorLineCount(props.modelValue));
    /** 1..N for the gutter (and the mirror's one div per logical line). */
    const lineNumbers = computed(() =>
      Array.from({ length: lineCount.value }, (_unused, index) => index + 1),
    );
    /** The gutter column's width, sized in ch to the widest number (+1
     *  for breathing room) — a `10,000-line` file needs a wider gutter
     *  than a `9-line` one, without JS measuring glyphs. */
    const gutterWidth = computed(() => `${String(Math.max(lineCount.value, 1)).length + 1}ch`);

    /** The language's formatter, or null when none is built in — the one
     *  gate for BOTH the dock button and the keybinding. */
    const formatter = computed(() => FORMATTERS[props.language] ?? null);

    /** The logical line's text at `index` (0-based), under the same
     *  trailing-newline rule as the count. Feeds the wrap mirror. */
    const logicalLines = computed(() => {
      if (props.modelValue === "") return [];
      const rows = props.modelValue.split(/\r?\n/);
      if (rows.length > 1 && rows[rows.length - 1] === "") rows.pop();
      return rows;
    });

    /** Read the geometry off the DOM: wrapped mode measures the mirror's
     *  per-line divs (offsetTop/offsetHeight of each logical line), flow
     *  mode measures the gutter's own cells. Both fill the same table.
     *  happy-dom has no layout engine — every offset reads 0 there — so
     *  the geometry tests stub per-element offsets (Object.defineProperty)
     *  and pin BOTH ends of this data path: the exposed table must equal
     *  the stubbed rows, and the wrapped gutter must place its cells at
     *  the stubbed tops. A constant-zero table, a lost row or an
     *  unconsumed table each red a named assertion. */
    function syncGeometry(): void {
      measureGeometry();
      syncMinimap();
    }

    function measureGeometry(): void {
      if (!props.lineNumbers) {
        lineGeometry.value = [];
        return;
      }
      if (props.wrap) {
        const mirror = mirrorRef.value;
        if (!mirror) return;
        const cells = mirror.querySelectorAll<HTMLElement>(".hk-code-editor-mirror-line");
        lineGeometry.value = lineNumbers.value.map((line, index) => ({
          line,
          top: cells[index]?.offsetTop ?? 0,
          height: cells[index]?.offsetHeight ?? 0,
        }));
        return;
      }
      const cellsHost = gutterCellsRef.value;
      if (!cellsHost) return;
      const cells = cellsHost.querySelectorAll<HTMLElement>(".hk-code-editor-line");
      lineGeometry.value = lineNumbers.value.map((line, index) => ({
        line,
        top: cells[index]?.offsetTop ?? 0,
        height: cells[index]?.offsetHeight ?? 0,
      }));

    }

    let resizeObserver: ResizeObserver | null = null;

    /** The geometry table's content extent in px (the last row's end). */
    function geometryExtent(): number {
      const rows = lineGeometry.value;
      if (rows.length === 0) return 0;
      const last = rows[rows.length - 1];
      return last.top + last.height;
    }

    /** The column's laid-out height. happy-dom (and any pre-layout tick)
     *  reads 0 there; the column is flex-stretched to the frame, so the
     *  textarea's height is the same number by construction. */
    function minimapColumnHeight(): number {
      const laid = minimapRef.value?.clientHeight ?? 0;
      return laid > 0 ? laid : (textareaRef.value?.clientHeight ?? 0);
    }

    /** The minimap's tint palette, read once per draw off the column's
     *  computed style. The sheet defines these hooks with color-mix over
     *  the family token pairs, so a themed host follows the theme; the
     *  fallbacks reuse the SAME canonical literals the sheet publishes
     *  (no new colors — they are the hooks' opaque fallback face for
     *  engines that do not resolve custom properties). */
    function minimapPalette(): {
      word: string;
      punct: string;
      literal: string;
      cursorFill: string;
      cursorEdge: string;
    } {
      const styles = minimapRef.value ? getComputedStyle(minimapRef.value) : null;
      const read = (name: string, fallback: string): string => {
        const value = styles?.getPropertyValue(name).trim();
        return value ? value : fallback;
      };
      return {
        word: read("--hk-code-editor-minimap-word", "#94a3b8"),
        punct: read("--hk-code-editor-minimap-punct", "#94a3b8"),
        literal: read("--hk-code-editor-minimap-literal", "#7aa2f7"),
        cursorFill: read("--hk-code-editor-minimap-cursor-fill", "#7aa2f7"),
        cursorEdge: read("--hk-code-editor-minimap-cursor-edge", "#7aa2f7"),
      };
    }

    /** The map layer: one pass over the geometry table, content-
     *  proportional. scale = columnHeight / extent — the fit scale — so
     *  the map fills the column and the cursor (same scale) aligns with
     *  the bars in both wrap and flow modes. Bars are 1-2px tall; when
     *  the table outgrows the canvas rows the 1px pitch floor dedupes
     *  pixel slots (sampling), and past
     *  {@link MINIMAP_CLASS_WALK_MAX_LINES} the per-character walk drops
     *  to one block per painted row. Blank lines paint nothing. Redrawn
     *  on the geometry cadence only — scrolling never repaints this
     *  layer. */
    function drawMinimapMap(): void {
      const canvas = minimapMapRef.value;
      if (!canvas) return;
      const extent = geometryExtent();
      const cssH = minimapColumnHeight();
      if (extent <= 0 || cssH <= 0) {
        canvas.width = 0;
        canvas.height = 0;
        return;
      }
      const cssW = minimapRef.value?.clientWidth || MINIMAP_COLUMN_PX;
      const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      // devicePixelRatio: the backing store is dpr-sized, so CSS-px bar
      // coordinates need the same transform the cursor layer applies —
      // assigning width/height resets the transform every draw, so this
      // is exactly once per draw.
      ctx.scale(dpr, dpr);
      const scale = cssH / extent;
      const palette = minimapPalette();
      const walkClasses = lineGeometry.value.length <= MINIMAP_CLASS_WALK_MAX_LINES;
      const painted = new Set<number>();
      const innerW = Math.max(cssW - MINIMAP_PAD_PX * 2, 1);
      for (const row of lineGeometry.value) {
        const y = Math.floor(row.top * scale);
        if (y >= cssH) break;
        if (painted.has(y)) continue; // sampled away at the 1px pitch floor
        const barH = Math.min(
          MINIMAP_BAR_MAX_PX,
          Math.max(MINIMAP_BAR_MIN_PX, Math.round(row.height * scale)),
        );
        const text = logicalLines.value[row.line - 1] ?? "";
        if (text.length === 0) continue; // a blank line paints NOTHING — a
        // full-width word bar would render an empty line as a solid stripe.
        // Its slot stays unpainted: the row next in line can claim it.
        painted.add(y);
        if (walkClasses && row.height * scale >= MINIMAP_BAR_MAX_PX && text.length > 0) {
          for (const [from, to, cls] of minimapRuns(text)) {
            ctx.fillStyle =
              cls === 1 ? palette.word : cls === 2 ? palette.punct : palette.literal;
            const x0 = MINIMAP_PAD_PX + (from / text.length) * innerW;
            const x1 = MINIMAP_PAD_PX + (to / text.length) * innerW;
            ctx.fillRect(x0, y, Math.max(x1 - x0, 1), barH);
          }
        } else {
          ctx.fillStyle = palette.word;
          ctx.fillRect(MINIMAP_PAD_PX, y, innerW, barH);
        }
      }
    }

    /** The cursor layer: the visible window mapped by the SAME scale the
     *  bars use, so it always covers the rows on screen. Redrawn on the
     *  textarea's scroll event and after every geometry pass — never
     *  together with the map. */
    function drawMinimapCursor(): void {
      const canvas = minimapCursorRef.value;
      if (!canvas) return;
      const extent = geometryExtent();
      const cssH = minimapColumnHeight();
      if (extent <= 0 || cssH <= 0) {
        canvas.width = 0;
        canvas.height = 0;
        return;
      }
      const cssW = minimapRef.value?.clientWidth || MINIMAP_COLUMN_PX;
      const dpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const scale = cssH / extent;
      const viewH = textareaRef.value?.clientHeight ?? 0;
      const height = Math.min(cssH, Math.max(2, viewH * scale));
      const top = Math.min(
        Math.max((textareaRef.value?.scrollTop ?? scrollTop.value) * scale, 0),
        cssH - height,
      );
      ctx.scale(dpr, dpr);
      const palette = minimapPalette();
      ctx.fillStyle = palette.cursorFill;
      ctx.fillRect(0, top, cssW, height);
      ctx.fillStyle = palette.cursorEdge;
      ctx.fillRect(0, top, cssW, 1);
      ctx.fillRect(0, top + height - 1, cssW, 1);
    }

    /** Overflow gate + redraw, on the geometry sync's cadence. */
    function syncMinimap(): void {
      const extent = geometryExtent();
      const frame = textareaRef.value?.clientHeight ?? 0;
      // VS Code's rule: the map is an OVERFLOW affordance — content that
      // fits the frame needs no map. lineNumbers=false empties the table,
      // so the same guard hides the column there.
      minimapShown.value = props.minimap && extent > 0 && extent > frame;
      if (!minimapShown.value) return;
      // The canvases mount WITH the column: when this pass flipped
      // `shown` they do not exist yet — draw one tick later.
      if (minimapMapRef.value && minimapCursorRef.value) {
        drawMinimapMap();
        drawMinimapCursor();
      } else {
        void nextTick(() => {
          if (minimapShown.value) {
            drawMinimapMap();
            drawMinimapCursor();
          }
        });
      }
    }

    // ── Minimap pointer steering — the useOverviewRuler jump contract: ──
    // the jump-then-drag SHAPE with a center variant (the primitive itself
    // is travel-proportional): pointerdown jumps so the CLICKED POINT
    // becomes the viewport CENTER,
    // then dragging keeps steering (idempotent per fraction — the same
    // input yields the same scroll). Capture rides the column; the move/
    // up pair rides the window, the fallback everywhere capture is
    // unavailable. A click without drag is just the jump. A disabled
    // editor's minimap is inert: it shows, but steers nothing.
    let minimapDragging = false;

    function minimapFraction(event: PointerEvent): number {
      const column = minimapRef.value;
      if (!column) return 0;
      const rect = column.getBoundingClientRect();
      if (rect.height <= 0) return 0;
      return Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);
    }

    function steerMinimap(fraction: number): void {
      const textarea = textareaRef.value;
      if (!textarea) return;
      const extent = geometryExtent();
      const viewH = textarea.clientHeight;
      const maxScroll = Math.max(extent - viewH, 0);
      const target = Math.min(Math.max(fraction * extent - viewH / 2, 0), maxScroll);
      textarea.scrollTop = target;
      // A programmatic write fires no (testable) scroll event — keep the
      // gutter transform and the cursor in sync here.
      scrollTop.value = target;
      drawMinimapCursor();
    }

    function onMinimapPointerDown(event: PointerEvent): void {
      if (props.disabled) return;
      if (event.button !== 0 || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey)
        return;
      event.preventDefault();
      steerMinimap(minimapFraction(event));
      minimapDragging = true;
      const column = minimapRef.value;
      try {
        column?.setPointerCapture(event.pointerId);
      } catch {
        // capture unavailable — the window bindings carry the drag
      }
      window.addEventListener("pointermove", onMinimapPointerMove);
      window.addEventListener("pointerup", onMinimapPointerUp);
      window.addEventListener("pointercancel", onMinimapPointerUp);
    }

    function onMinimapPointerMove(event: PointerEvent): void {
      if (!minimapDragging) return;
      steerMinimap(minimapFraction(event));
    }

    function onMinimapPointerUp(event: PointerEvent): void {
      if (!minimapDragging) return;
      minimapDragging = false;
      window.removeEventListener("pointermove", onMinimapPointerMove);
      window.removeEventListener("pointerup", onMinimapPointerUp);
      window.removeEventListener("pointercancel", onMinimapPointerUp);
      const column = minimapRef.value;
      if (column?.hasPointerCapture?.(event.pointerId)) {
        try {
          column.releasePointerCapture(event.pointerId);
        } catch {
          // already released by the browser on pointer cancel
        }
      }
    }

    onMounted(() => {
      void nextTick(syncGeometry);
      // Wrapped rows change with the pane's WIDTH, not only with the text:
      // observe the textarea so a host-driven resize re-measures. Environments
      // without ResizeObserver (old engines, happy-dom) re-measure on the value
      // path only — the wrap mirror stays correct for the text it was built
      // from, which is the contract the tests pin.
      const textarea = textareaRef.value;
      if (textarea && typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => syncGeometry());
        resizeObserver.observe(textarea);
      }
    });
    onBeforeUnmount(() => {
      resizeObserver?.disconnect();
      resizeObserver = null;
      if (chipTimer !== null) clearTimeout(chipTimer);
      chipTimer = null;
      minimapDragging = false;
      window.removeEventListener("pointermove", onMinimapPointerMove);
      window.removeEventListener("pointerup", onMinimapPointerUp);
      window.removeEventListener("pointercancel", onMinimapPointerUp);
    });

    watch(
      () => [props.modelValue, props.wrap, props.lineNumbers, props.minimap] as const,
      () => {
        void nextTick(syncGeometry);
      },
    );

    function onInput(e: Event): void {
      emit("update:modelValue", (e.target as HTMLTextAreaElement).value);
    }

    function onScroll(e: Event): void {
      scrollTop.value = (e.target as HTMLTextAreaElement).scrollTop;
      // cursor-only redraw: the map layer is untouched by scrolling
      if (minimapShown.value) drawMinimapCursor();
    }

    function flashInvalid(): void {
      invalid.value = true;
      if (chipTimer !== null) clearTimeout(chipTimer);
      chipTimer = setTimeout(() => {
        invalid.value = false;
        chipTimer = null;
      }, INVALID_CHIP_MS);
    }

    /** The format path the dock button and Alt+Shift+F share. Success
     *  replaces the text and restores the scroll proportionally (the
     *  pretty-printed text is taller; the old viewport anchor keeps its
     *  relative position), caret parked at the end. Failure emits
     *  `formatError`, flashes the chip, and leaves the text untouched. */
    function format(): void {
      if (props.disabled) return;
      const run = formatter.value;
      if (!run) return;
      const result = run(props.modelValue);
      if (result === null) {
        const message = t("hikari::codeEditor.formatInvalid", "Cannot parse JSON");
        emit("formatError", { message });
        flashInvalid();
        return;
      }
      const textarea = textareaRef.value;
      const oldHeight = textarea?.scrollHeight ?? 0;
      const oldTop = textarea?.scrollTop ?? 0;
      emit("update:modelValue", result);
      // The textarea's value follows modelValue back down; restore the
      // scroll and caret one patch later, after the new value has landed —
      // the same one-patch-later idiom HkMarkdownEditor uses for selections.
      void nextTick(() => {
        const el = textareaRef.value;
        if (!el) return;
        if (oldHeight > 0) el.scrollTop = oldTop * (el.scrollHeight / oldHeight);
        el.focus();
        el.setSelectionRange(result.length, result.length);
      });
    }

    /** The textarea's keybindings: Alt+Shift+F formats (the dock button's
     *  twin), Tab / Shift+Tab run the pure indent transforms. IME
     *  composition (isComposing) is never hijacked; handled keys
     *  preventDefault so the browser's focus-cycling Tab never fires. */
    function onKeydown(e: KeyboardEvent): void {
      if (props.disabled) return; // a refused format must not be bound either way
      if (e.isComposing) return;
      // e.code, not e.key: macOS delivers Option+Shift+F as a COMPOSED glyph in
      // key (U+0192), so a key match misses the binding and the composed
      // character types into the code. The physical code is the same key on
      // every layout. The combo is only swallowed when we actually serve
      // it - an unknown language (or a disabled editor) falls through.
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyF") {
        if (!formatter.value || props.disabled) return;
        e.preventDefault();
        format();
        return;
      }
      if (e.key !== "Tab") return;
      e.preventDefault();
      const textarea = textareaRef.value;
      if (!textarea) return;
      const edit = e.shiftKey
        ? codeEditorOutdent(props.modelValue, textarea.selectionStart, textarea.selectionEnd)
        : codeEditorIndent(props.modelValue, textarea.selectionStart, textarea.selectionEnd);
      emit("update:modelValue", edit.text);
      void nextTick(() => {
        const el = textareaRef.value;
        if (!el) return;
        el.setSelectionRange(edit.selectionStart, edit.selectionEnd);
      });
    }

    return () => {
      const classes = ["hk-code-editor"];
      const offset = scrollTop.value;
      const shown = minimapShown.value;

      /** The gutter cells. Flow mode: plain blocks, the wrapper carries
       *  the scroll transform. Wrapped mode: each cell absolutely positioned
       *  at its measured line offset (0 until the first measurement). */
      const cells = lineNumbers.value.map((line, index) => {
        const geometry = props.wrap ? lineGeometry.value[index] : undefined;
        return (
          <div
            key={line}
            class="hk-code-editor-line"
            style={geometry ? { top: `${geometry.top}px` } : undefined}
          >
            {line}
          </div>
        );
      });

      const gutter = !props.lineNumbers ? null : (
        <div class="hk-code-editor-gutter" aria-hidden="true" style={{ width: gutterWidth.value }}>
          <div
            ref={gutterCellsRef}
            class="hk-code-editor-gutter-cells"
            data-gutter-cells="true"
            style={{ transform: `translateY(${-offset}px)` }}
          >
            {cells}
          </div>
        </div>
      );

      /** The wrap mirror: the textarea's text metrics in a hidden div, one
       *  div per logical line — the measurement source wrapped mode positions
       *  the gutter from (and the O(lines) cost the docs warn about). */
      const mirror = !props.wrap ? null : (
        <div ref={mirrorRef} class="hk-code-editor-mirror" data-mirror="true" aria-hidden="true">
          {logicalLines.value.map((lineText, index) => (
            <div key={index} class="hk-code-editor-mirror-line">{lineText}</div>
          ))}
        </div>
      );

      /** The dock: format affordance + transient invalid chip. Hidden
       *  without a formatter or while disabled — a format action the host
       *  would refuse must not be offered (the HkMarkdownEditor rule). */
      const dock = !formatter.value || props.disabled ? null : (
        <div class="hk-code-editor-dock" data-dock="true">
          <HIconButton
            variant="ghost"
            size={16}
            icon="Sparkles"
            aria-label={t("hikari::codeEditor.format", "Format code")}
            {...{ title: t("hikari::codeEditor.format", "Format code") }}
            onClick={format}
          />
          {invalid.value && (
            <span class="hk-code-editor-chip" role="status" aria-live="polite">
              {t("hikari::codeEditor.formatInvalid", "Cannot parse JSON")}
            </span>
          )}
        </div>
      );

      /** The minimap: two stacked canvases inside one decorative column —
       *  the map layer repaints on the geometry cadence, the cursor layer
       *  on scroll. Decorative on purpose (aria-hidden, no tabindex): the
       *  textarea stays the accessible surface. The column carries the
       *  localized title as the only text affordance. */
      const minimap = !shown ? null : (
        <div
          ref={minimapRef}
          class="hk-code-editor-minimap"
          aria-hidden="true"
          title={t("hikari::codeEditor.minimap", "Content minimap")}
          onPointerdown={onMinimapPointerDown}
        >
          <canvas ref={minimapMapRef} class="hk-code-editor-minimap-map" aria-hidden="true" />
          <canvas ref={minimapCursorRef} class="hk-code-editor-minimap-cursor" aria-hidden="true" />
        </div>


      );
      return (
        <div
          class={classes}
          data-framed={props.framed ? "true" : "false"}
          data-wrap={props.wrap ? "true" : "false"}
          data-disabled={props.disabled ? "true" : "false"}
          data-minimap={shown ? "true" : "false"}
          style={`--hk-code-editor-rows: ${props.rows};`}
        >
          <div class="hk-code-editor-body">
            {gutter}
            <div class="hk-code-editor-pane">
              <textarea
                ref={textareaRef}
                class="hk-code-editor-input"
                value={props.modelValue}
                placeholder={props.placeholder || undefined}
                disabled={props.disabled || undefined}
                wrap={props.wrap ? "soft" : "off"}
                aria-label={props.ariaLabel || undefined}
                spellcheck={false}
                onInput={onInput}
                onScroll={onScroll}
                onKeydown={onKeydown}
              />
             {mirror}
           </div>
            {minimap}
          </div>
          {dock}
        </div>
      );
    };
  },
});
