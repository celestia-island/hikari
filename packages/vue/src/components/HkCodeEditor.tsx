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
 * Per-line geometry row — the seam the follow-up minimap PR consumes.
 *
 *  `line` is the 1-based logical line number (the gutter's own number,
 *  counted under the SAME trailing-newline rule HkCodeHighlight
 *  documents). `top` is the pixel offset of the line's FIRST visual row
 *  from the content top and `height` the line's total pixel height — one
 *  row when the line is unwrapped, the sum of its wrapped rows when
 *  `wrap` is on. The minimap maps this table straight onto its own
 *  surface; nothing else about the editor's internals leaks. The table is
 *  the component's ONLY exposed member (`ref.lineGeometry`), so a host —
 *  and the follow-up minimap — read it without re-deriving anything.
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
 * the seam the follow-up minimap renders from. The mirror is an O(lines)
 * DOM: documents in the tens of thousands of lines should keep `wrap` off.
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

    /** The textarea's scrollTop, applied to the gutter as a translateY.
     *  A ref, not a DOM write, so the transform stays on the render path
     *  and a test can read it off the element. */
    const scrollTop = ref(0);

    /** Per-line geometry — the gutter's positioning data and the
     *  minimap's future input (see {@link HkCodeEditorLineGeometry}).
     *  Re-measured after every value/wrap change and on textarea resize.
     *  Exposed below: the follow-up minimap reads the table straight off
     *  its template ref instead of re-deriving the measurements. */
    const lineGeometry = ref<HkCodeEditorLineGeometry[]>([]);
    // The SEAM, literally: the only public member. A minimap host mounts
    // the editor with a ref and renders from `ref.lineGeometry`.
    expose({ lineGeometry });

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
    });

    watch(
      () => [props.modelValue, props.wrap, props.lineNumbers] as const,
      () => {
        void nextTick(syncGeometry);
      },
    );

    function onInput(e: Event): void {
      emit("update:modelValue", (e.target as HTMLTextAreaElement).value);
    }

    function onScroll(e: Event): void {
      scrollTop.value = (e.target as HTMLTextAreaElement).scrollTop;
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

      return (
        <div
          class={classes}
          data-framed={props.framed ? "true" : "false"}
          data-wrap={props.wrap ? "true" : "false"}
          data-disabled={props.disabled ? "true" : "false"}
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
          </div>
          {dock}
        </div>
      );
    };
  },
});
