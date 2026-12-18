// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.

import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, reactive, ref } from "vue";

import {
  codeEditorIndent,
  codeEditorLineCount,
  codeEditorOutdent,
  default as HkCodeEditor,
  formatJsonSource,
  type HkCodeEditorLineGeometry,
} from "./HkCodeEditor";
import { fakeAs } from "../test-utils/fakes";

/**
 * HkCodeEditor contract: the controlled textarea, the gutter numbered 1..N
 * under HkCodeHighlight's trailing-newline rule and translated by the
 * textarea's scrollTop, the language-gated format dock (pure JSON pretty
 * print, Alt+Shift+F + dock button on the same path, formatError + a
 * transient invalid chip on failure), the Tab / Shift+Tab pure indent
 * transforms, and the wrap mirror (the O(lines) measurement source).
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

interface EditorEvents {
  values: string[];
  formatErrors: Array<{ message: string }>;
}

function mountEditor(
  props: Record<string, unknown> = {},
): { app: ReturnType<typeof createApp>; container: HTMLElement; events: EditorEvents } {
  const events: EditorEvents = { values: [], formatErrors: [] };
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () =>
      h(HkCodeEditor, {
        ...props,
        "onUpdate:modelValue": (v: string) => { events.values.push(v); },
        onFormatError: (d: { message: string }) => { events.formatErrors.push(d); },
      }),
  });
  app.mount(container);
  mounts.push({ app, container });
  return { app, container, events };
}

/** The first element matching `selector`, or a failure that names it. */
function el<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`missing element: ${selector}`);
  return found;
}

function els<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T[] {
  return [...root.querySelectorAll<T>(selector)];
}

function textareaOf(c: HTMLElement): HTMLTextAreaElement {
  return el<HTMLTextAreaElement>(c, ".hk-code-editor-input");
}

/** Mount with a REACTIVE props source and a template ref onto the
 *  component's exposed state. The geometry tests need both: the offsets
 *  can only be stubbed once the mirror/gutter elements exist, and reading
 *  `lineGeometry` back requires a re-measure pass after the stubs land. */
function mountReactive(propsInit: Record<string, unknown>): {
  container: HTMLElement;
  state: Record<string, unknown>;
  exposed: ReturnType<typeof ref<{ lineGeometry: HkCodeEditorLineGeometry[] } | null>>;
} {
  const state = reactive({ ...propsInit });
  const exposed = ref<{ lineGeometry: HkCodeEditorLineGeometry[] } | null>(null);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () =>
      h(HkCodeEditor, {
        ...state,
        ref: exposed,
        "onUpdate:modelValue": () => {},
        onFormatError: () => {},
      }),
  });
  app.mount(container);
  mounts.push({ app, container });
  return { container, state, exposed };
}

/** happy-dom has no layout engine: every offsetTop/offsetHeight reads 0.
 *  A real layout produces per-element values, so the tests shadow the
 *  prototype getters with per-instance stubs (Object.defineProperty) —
 *  the same data the component's measurement reads in a browser. */
function stubOffsets(elements: HTMLElement[], tops: number[], heights: number[]): void {
  elements.forEach((element, index) => {
    Object.defineProperty(element, "offsetTop", { value: tops[index] });
    Object.defineProperty(element, "offsetHeight", { value: heights[index] });
  });
}

/** The measure pass runs one tick behind the render flush (the value
 *  watcher schedules `nextTick(syncGeometry)`), so geometry assertions
 *  settle after two ticks. The trigger rewrites the LAST character of the
 *  source: the same row count keeps the keyed mirror/gutter elements —
 *  Vue patches them in place, so the per-instance stubs survive the patch. */
async function remeasureSameShape(state: Record<string, unknown>): Promise<void> {
  const current = state.modelValue as string;
  state.modelValue = current.slice(0, -1) + (current.endsWith("a") ? "Z" : "a");
  await nextTick();
  await nextTick();
}

/** The dock's format control, reachable by its accessible name. */
function formatButton(c: HTMLElement): HTMLButtonElement {
  return el<HTMLButtonElement>(c, '.hk-code-editor-dock button[aria-label="Format code"]');
}

function keydown(target: EventTarget, init: KeyboardEventInit, composing = false): KeyboardEvent {
  const ev = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
  if (composing) {
    // happy-dom does not surface `isComposing` through the init dict
    // reliably — pin it directly, the way an IME-embedded event actually arrives. MUT:code-editor-ime-dispatch
    Object.defineProperty(ev, "isComposing", { value: true });
  }
  target.dispatchEvent(ev);
  return ev;
}

afterEach(() => {
  vi.useRealTimers();
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

const PRETTY = JSON.stringify({ a: 1, b: [true, null] }, null, 2);

// ── pure transforms ───────────────────────────────────────────────────────

describe("pure text transforms", () => {
  it("counts lines under the trailing-newline rule HkCodeHighlight documents", () => {
    expect(codeEditorLineCount("")).toBe(0);
    expect(codeEditorLineCount("a")).toBe(1);
    expect(codeEditorLineCount("a\n")).toBe(1); // trailing newline ENDS line 1
    expect(codeEditorLineCount("a\nb")).toBe(2);
    expect(codeEditorLineCount("a\nb\n")).toBe(2);
    expect(codeEditorLineCount("a\r\nb\r\n")).toBe(2); // CRLF counts the same
  });

  it("pretty-prints valid JSON and rejects unparseable text", () => {
    expect(formatJsonSource('{"a":1,"b":[true,null]}')).toBe(PRETTY);
    expect(formatJsonSource("")).toBeNull(); // JSON.parse("") throws
    expect(formatJsonSource("{oops")).toBeNull();
    // stringify adds no trailing newline: round-trips stay byte-stable
    expect(formatJsonSource(PRETTY)).toBe(PRETTY);
  });

  it("indents: two spaces at the selection, replacing a non-empty one", () => {
    expect(codeEditorIndent("ab", 1, 1)).toEqual({ text: "a  b", selectionStart: 3, selectionEnd: 3 });
    expect(codeEditorIndent("abcd", 1, 3)).toEqual({ text: "a  d", selectionStart: 3, selectionEnd: 3 });
    // clamped out-of-range selection never corrupts the text MUT:code-editor-clamped-selection
    expect(codeEditorIndent("ab", 5, 9).text).toBe("ab  ");
  });

  it("outdents up to two leading spaces per selected line", () => {
    const source = "    a\n  b\nc\n d";
    // caret mid-line 1 still outdents the whole line (applyLinePrefix semantics)
    expect(codeEditorOutdent(source, 5, 5)).toEqual({
      text: "  a\n  b\nc\n d",
      selectionStart: 2,
      selectionEnd: 3,
    });
    // a spanning selection covers every line it touches
    expect(codeEditorOutdent(source, 0, source.length).text).toBe("  a\nb\nc\nd");
    // a line with fewer than two leading spaces loses what it has
    expect(codeEditorOutdent(" d", 0, 2).text).toBe("d");
    // nothing to remove: text unchanged, selection pinned to the line
    expect(codeEditorOutdent("c", 0, 1)).toEqual({ text: "c", selectionStart: 0, selectionEnd: 1 });
    // S1 regression: caret at index 0 of a leading-newline source — the
    // line range must clamp to the empty first line, never grow the text MUT:code-editor-outdent-clamp
    expect(codeEditorOutdent("\nfoo", 0, 0)).toEqual({ text: "\nfoo", selectionStart: 0, selectionEnd: 0 });
    // start === 0 still OUTDENTS the first line of an ordinary source
    expect(codeEditorOutdent("  foo", 0, 0)).toEqual({ text: "foo", selectionStart: 2, selectionEnd: 3 });
  });
});

// ── DOM contract ──────────────────────────────────────────────────────────

describe("HkCodeEditor", () => {
  it("renders the framed editor with gutter, textarea and the rows floor", () => {
    const { container: c } = mountEditor({ modelValue: "a\nb", rows: 9, ariaLabel: "Options JSON" });
    const root = el(c, ".hk-code-editor");
    expect(root.getAttribute("data-framed")).toBe("true");
    expect(root.getAttribute("data-wrap")).toBe("false");
    expect(root.getAttribute("data-disabled")).toBe("false");
    expect(root.getAttribute("style")).toContain("--hk-code-editor-rows: 9");

    const gutter = el(c, ".hk-code-editor-gutter");
    expect(gutter.getAttribute("aria-hidden")).toBe("true");
    // width sized in ch to the widest number (+1 breathing room)
    expect(gutter.getAttribute("style")).toContain("width: 2ch");

    const ta = textareaOf(c);
    expect(ta.getAttribute("wrap")).toBe("off");
    expect(ta.getAttribute("aria-label")).toBe("Options JSON");
    expect(c.querySelector(".hk-code-editor-mirror")).toBeNull(); // flow mode: no mirror
  });

  it("numbers the gutter 1..N under the trailing-newline rule", () => {
    const { container: c } = mountEditor({ modelValue: "a\nb\nc\n" });
    expect(els(c, ".hk-code-editor-line").map((cell) => cell.textContent)).toEqual(["1", "2", "3"]);

    const { container: c2 } = mountEditor({ modelValue: "" });
    expect(els(c2, ".hk-code-editor-line")).toEqual([]);
  });

  it("emits update:modelValue on every input", () => {
    const { container: c, events } = mountEditor({ modelValue: "" });
    const ta = textareaOf(c);
    ta.value = '{"a":1}';
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    expect(events.values).toEqual(['{"a":1}']);
  });

  it("shows the dock only for a language with a formatter and not disabled", () => {
    const withJson = mountEditor({ modelValue: "{}", language: "json" });
    expect(withJson.container.querySelector(".hk-code-editor-dock")).not.toBeNull();

    for (const language of ["", "rust", "python"]) {
      const noFormat = mountEditor({ modelValue: "x", language });
      expect(noFormat.container.querySelector(".hk-code-editor-dock")).toBeNull();
      expect(noFormat.container.querySelector(".hk-icon-button")).toBeNull();
    }

    const disabled = mountEditor({ modelValue: "{}", language: "json", disabled: true });
    expect(disabled.container.querySelector(".hk-code-editor-dock")).toBeNull();
    expect(textareaOf(disabled.container).disabled).toBe(true);
    expect(el(disabled.container, ".hk-code-editor").getAttribute("data-disabled")).toBe("true");
  });

  it("formats valid JSON from the dock button to the 2-space pretty form", async () => {
    const { container: c, events } = mountEditor({ modelValue: '{"a":1,"b":[true,null]}', language: "json" });
    formatButton(c).click();
    await nextTick();
    expect(events.values).toEqual([PRETTY]);
  });

  it("emits formatError and flashes the chip on unparseable JSON, then auto-hides", async () => {
    vi.useFakeTimers();
    const { container: c, events } = mountEditor({ modelValue: "{oops", language: "json" });
    formatButton(c).click();
    await nextTick(); // the chip mounts on the reactive flush, not synchronously
    // failure: text untouched, no update:modelValue, the localized message emitted
    expect(events.values).toEqual([]);
    expect(events.formatErrors).toEqual([{ message: "Cannot parse JSON" }]);

    const chip = el(c, ".hk-code-editor-chip");
    expect(chip.getAttribute("role")).toBe("status");
    expect(chip.getAttribute("aria-live")).toBe("polite");
    expect(chip.textContent).toBe("Cannot parse JSON");

    await vi.advanceTimersByTimeAsync(2500);
    await nextTick();
    expect(c.querySelector(".hk-code-editor-chip")).toBeNull();
  });

  it("formats on Alt+Shift+F and preventDefaults the key", async () => {
    const { container: c, events } = mountEditor({ modelValue: '{"a":1,"b":[true,null]}', language: "json" });
    const ta = textareaOf(c);
    const ev = keydown(ta, { altKey: true, shiftKey: true, key: "F", code: "KeyF" });
    await nextTick();
    expect(ev.defaultPrevented).toBe(true);
    expect(events.values).toEqual([PRETTY]);
  });
  it("formats on the macOS composed glyph: Option+Shift+F is code KeyF, key ƒ", async () => {
    // macOS lays the composed character IN key; matching key would miss
    // the binding and type the glyph into the code. Match code, prevent
    // default, format.
    const { container: c, events } = mountEditor({ modelValue: '{"a":1,"b":[true,null]}', language: "json" });
    const ta = textareaOf(c);
    const ev = keydown(ta, { altKey: true, shiftKey: true, code: "KeyF", key: "ƒ" });
    await nextTick();
    // preventDefault is what stops the composed glyph from being typed
    expect(ev.defaultPrevented).toBe(true);
    expect(events.values).toEqual([PRETTY]);
  });

  it("does not swallow Alt+Shift+F when no formatter exists", () => {
    // The combo is only ever consumed when we can serve it: an unknown
    // language (or a disabled editor) must not hide a host keybinding.
    const { container: c, events } = mountEditor({ modelValue: "rust code", language: "rust" });
    const ta = textareaOf(c);
    const ev = keydown(ta, { altKey: true, shiftKey: true, code: "KeyF", key: "F" });
    expect(ev.defaultPrevented).toBe(false);
    expect(events.values).toEqual([]);
  });

  it("never hijacks IME composition", () => {
    const { container: c, events } = mountEditor({ modelValue: '{"a":1}', language: "json" });
    const ta = textareaOf(c);
    const ev = keydown(ta, { altKey: true, shiftKey: true, key: "F", code: "KeyF" }, true);
    expect(ev.defaultPrevented).toBe(false);
    expect(events.values).toEqual([]);
  });

  it("Tab inserts two spaces at the selection and preventDefaults", async () => {
    const { container: c, events } = mountEditor({ modelValue: "ab" });
    const ta = textareaOf(c);
    ta.selectionStart = 1;
    ta.selectionEnd = 1;
    const ev = keydown(ta, { key: "Tab" });
    await nextTick();
    expect(ev.defaultPrevented).toBe(true);
    expect(events.values).toEqual(["a  b"]);
  });

  it("Shift+Tab outdents the selected lines and preventDefaults", async () => {
    const { container: c, events } = mountEditor({ modelValue: "    a\n  b" });
    const ta = textareaOf(c);
    ta.selectionStart = 2;
    ta.selectionEnd = 2;
    const ev = keydown(ta, { key: "Tab", shiftKey: true });
    await nextTick();
    expect(ev.defaultPrevented).toBe(true);
    expect(events.values).toEqual(["  a\n  b"]);
  });

  it("does not bind format or Tab while disabled", () => {
    const { container: c, events } = mountEditor({ modelValue: '{"a":1}', language: "json", disabled: true });
    const ta = textareaOf(c);
    keydown(ta, { altKey: true, shiftKey: true, key: "F", code: "KeyF" });
    keydown(ta, { key: "Tab" });
    expect(events.values).toEqual([]);
  });

  it("translates the gutter by the textarea's scrollTop", async () => {
    const { container: c } = mountEditor({ modelValue: "a\nb\nc" });
    const ta = textareaOf(c);
    ta.scrollTop = 120;
    ta.dispatchEvent(new Event("scroll", { bubbles: true }));
    await nextTick();
    const cells = el(c, ".hk-code-editor-gutter-cells");
    expect(cells.getAttribute("style")).toContain("translateY(-120px)");
  });

  it("renders the wrap mirror with one div per logical line", () => {
    const { container: c } = mountEditor({ modelValue: "a\nb\n", wrap: true });
    expect(el(c, ".hk-code-editor").getAttribute("data-wrap")).toBe("true");
    const mirror = el(c, ".hk-code-editor-mirror");
    expect(mirror.getAttribute("data-mirror")).toBe("true");
    expect(mirror.getAttribute("aria-hidden")).toBe("true");
    expect(els(mirror, ".hk-code-editor-mirror-line").map((l) => l.textContent)).toEqual(["a", "b"]);
    // the textarea carries wrap=soft in this mode
    expect(textareaOf(c).getAttribute("wrap")).toBe("soft");
  });

  it("drops the gutter with lineNumbers=false", () => {
    const { container: c } = mountEditor({ modelValue: "a\nb", lineNumbers: false });
    expect(c.querySelector(".hk-code-editor-gutter")).toBeNull();
    expect(c.querySelector(".hk-code-editor-line")).toBeNull();
  });

  it("passes placeholder through to the textarea", () => {
    const { container: c } = mountEditor({ placeholder: "Paste JSON here" });
    expect(textareaOf(c).getAttribute("placeholder")).toBe("Paste JSON here");
  });

  it("wrap mode: gutter cells sit at the measured offsets and the exposed table carries them", async () => {
    const { container: c, state, exposed } = mountReactive({ modelValue: "a\nb\nc", wrap: true });
    const rows = els(c, ".hk-code-editor-mirror-line");
    expect(rows.map((r) => r.textContent)).toEqual(["a", "b", "c"]);
    // Distinct tops AND heights, so a constant-zero table, a lost row and a
    // swapped row each fail the deep equal below by name.
    stubOffsets(rows, [0, 40, 80], [22.4, 18, 30]);
    await remeasureSameShape(state);
    // The trigger flips the last line's text: same keys, so Vue patched the
    // SAME elements — which is exactly why the stubs below still hold.
    expect(rows.map((r) => r.textContent)).toEqual(["a", "b", "a"]);

    // (a) consumption: every wrapped gutter number is absolutely placed at
    // its line's measured top — the render must carry the table into the DOM. MUT:code-editor-geometry-dom
    const cells = els(c, ".hk-code-editor-line");
    expect(cells).toHaveLength(3);
    expect(cells.map((cell) => cell.style.top)).toEqual(["0px", "40px", "80px"]);

    // (b) the seam itself: the exposed table rows are line 1..N, monotonic,
    // with the stubbed tops/heights verbatim — what the follow-up minimap
    // renders from.
    const table = exposed.value?.lineGeometry;
    expect(table).toEqual([
      { line: 1, top: 0, height: 22.4 },
      { line: 2, top: 40, height: 18 },
      { line: 3, top: 80, height: 30 },
    ]);
    expect(table!.map((row) => row.line)).toEqual([1, 2, 3]);
    for (let i = 1; i < table!.length; i += 1) {
      expect(table![i].top).toBeGreaterThan(table![i - 1].top);
    }
  });

  it("flow mode: the same table comes from the gutter cells, without per-cell positioning", async () => {
    const { container: c, state, exposed } = mountReactive({ modelValue: "x\ny\nz", wrap: false });
    const cells = els(c, ".hk-code-editor-line");
    expect(cells).toHaveLength(3);
    stubOffsets(cells, [16, 38.4, 60.8], [22.4, 22.4, 22.4]);
    await remeasureSameShape(state);

    // The table is filled in flow mode too — the seam holds without wrap.
    expect(exposed.value?.lineGeometry).toEqual([
      { line: 1, top: 16, height: 22.4 },
      { line: 2, top: 38.4, height: 22.4 },
      { line: 3, top: 60.8, height: 22.4 },
    ]);
    // Flow consumption is the wrapper translate (pinned by the scrollTop
    // test); the cells themselves must NOT carry inline tops — that is the
    // wrapped-mode placement leaking into the mode that needs none.
    expect(cells.map((cell) => cell.style.top)).toEqual(["", "", ""]);
  });
});

// ── the minimap ───────────────────────────────────────────────────────────

/** A recording 2d-context factory: one fake per canvas element (keyed by
 *  identity), every fillRect recorded. Installed on the prototype for the
 *  duration of one test — happy-dom has no canvas engine (getContext is
 *  null), so the drawing path otherwise never runs. The same stub shape MUT:code-editor-minimap-recorder
 *  HkInput's reveal tests use. */
function installCanvasRecorder(): {
  rectsOf: (canvas: HTMLCanvasElement) => Array<[number, number, number, number]>;
  scalesOf: (canvas: HTMLCanvasElement) => Array<[number, number]>;
  reset: (canvas: HTMLCanvasElement) => void;
  restore: () => void;
} {
  const rects = new Map<HTMLCanvasElement, Array<[number, number, number, number]>>();
  const scales = new Map<HTMLCanvasElement, Array<[number, number]>>();
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = fakeAs<typeof HTMLCanvasElement.prototype.getContext>(
    function (this: HTMLCanvasElement) {
      const rows = rects.get(this) ?? [];
      rects.set(this, rows);
      const scaled = scales.get(this) ?? [];
      scales.set(this, scaled);
      return fakeAs<CanvasRenderingContext2D>({
        scale: (x: number, y: number) => scaled.push([x, y]),
        clearRect: () => {},
        fillStyle: "",
        fillRect: (x: number, y: number, w: number, h: number) => rows.push([x, y, w, h]),
      });
    },
  );
  return {
    rectsOf: (canvas) => rects.get(canvas) ?? [],
    scalesOf: (canvas) => scales.get(canvas) ?? [],
    // drop everything a canvas recorded so far — the mount settles two
    // deferred draws (onMounted's sync pass + the watcher's), and a pin
    // that counts per-draw ops wants exactly ONE fresh draw to read
    reset: (canvas) => {
      rects.get(canvas)?.splice(0);
      scales.get(canvas)?.splice(0);
    },
    restore: () => {
      HTMLCanvasElement.prototype.getContext = original;
    },
  };
}

/** Shadow `width`/`height` on one canvas with recording accessors — the
 *  backing-store assignments a draw makes (the dpr pin reads them); the
 *  draws BEFORE this stub are not recorded. */
function recordCanvasSize(canvas: HTMLCanvasElement, into: Array<[string, number]>): void {
  let w = canvas.width;
  let h = canvas.height;
  Object.defineProperty(canvas, "width", {
    configurable: true,
    get: () => w,
    set: (v: number) => { w = v; into.push(["width", v]); },
  });
  Object.defineProperty(canvas, "height", {
    configurable: true,
    get: () => h,
    set: (v: number) => { h = v; into.push(["height", v]); },
  });
}

/** Mount in flow mode with the minimap's layout stubs: `lines` gutter
 *  rows of 22.4px each (the pinned 0.875rem × 1.6 metrics) inside a
 *  frame `frameH` tall, then the two-tick remeasure plus the one extra
 *  tick the minimap's first draw runs behind. */
async function mountMinimap(lines: number, frameH: number, props: Record<string, unknown> = {}): Promise<{
  container: HTMLElement;
  state: Record<string, unknown>;
  ta: HTMLTextAreaElement;
}> {
  const source = Array.from({ length: lines }, (_v, i) => `val ${i}`).join("\n");
  const { container, state } = mountReactive({ modelValue: source, ...props });
  const ta = textareaOf(container);
  Object.defineProperty(ta, "clientHeight", { value: frameH });
  const cells = els(container, ".hk-code-editor-line");
  stubOffsets(
    cells,
    cells.map((_cell, i) => i * 22.4),
    cells.map(() => 22.4),
  );
  await remeasureSameShape(state);
  await nextTick();
  return { container, state, ta };
}

describe("HkCodeEditor minimap", () => {
  it("renders the decorative column by default when content overflows", async () => {
    const { container: c } = await mountMinimap(10, 100);
    // extent 224px > frame 100px → shown, with no prop passed (default true)
    expect(el(c, ".hk-code-editor").getAttribute("data-minimap")).toBe("true");
    const column = el(c, ".hk-code-editor-minimap");
    expect(column.getAttribute("aria-hidden")).toBe("true");
    expect(column.hasAttribute("tabindex")).toBe(false);
    // the localized title is the column's only text affordance
    expect(column.getAttribute("title")).toBe("Content minimap");
    // (f)+(g): two canvas layers, both aria-hidden decorative
    const map = el<HTMLCanvasElement>(c, ".hk-code-editor-minimap-map");
    const cursor = el<HTMLCanvasElement>(c, ".hk-code-editor-minimap-cursor");
    expect(map.tagName).toBe("CANVAS");
    expect(cursor.tagName).toBe("CANVAS");
    expect(map.getAttribute("aria-hidden")).toBe("true");
    expect(cursor.getAttribute("aria-hidden")).toBe("true");
  });

  it("hides with minimap=false even when content overflows", async () => {
    const { container: c } = await mountMinimap(10, 100, { minimap: false });
    expect(c.querySelector(".hk-code-editor-minimap")).toBeNull();
    expect(el(c, ".hk-code-editor").getAttribute("data-minimap")).toBe("false");
  });

  it("stays hidden while the content fits the frame (no overflow, no map)", async () => {
    // extent 3 × 22.4 = 67.2px ≤ frame 100px — VS Code's rule
    const { container: c } = await mountMinimap(3, 100);
    expect(c.querySelector(".hk-code-editor-minimap")).toBeNull();
    expect(el(c, ".hk-code-editor").getAttribute("data-minimap")).toBe("false");
  });

  it("still shows the column on a disabled editor, but it steers nothing", async () => {
    const { container: c } = await mountMinimap(10, 100, { disabled: true });
    const column = el(c, ".hk-code-editor-minimap");
    Object.defineProperty(column, "getBoundingClientRect", {
      value: () => ({ left: 0, top: 0, width: 64, height: 100 }),
    });
    const ev = new PointerEvent("pointerdown", {
      bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: "mouse", clientY: 100,
    });
    column.dispatchEvent(ev);
    // the inert map never wrote a scroll position MUT:code-editor-minimap-inert
    expect(textareaOf(c).scrollTop).toBe(0);
  });

  it("consumes the component's geometry table: one bar slot per line", async () => {
    const recorder = installCanvasRecorder();
    try {
      const { container: c } = await mountMinimap(10, 100);
      const map = el<HTMLCanvasElement>(c, ".hk-code-editor-minimap-map");
      const rects = recorder.rectsOf(map);
      expect(rects.length).toBeGreaterThan(0);
      // scale = 100 / 224: the ten stubbed rows land in ten distinct
      // pixel slots (one per line) — a lost row, a constant-zero table or
      // an unconsumed table each red this by name.
      // MUT:code-editor-minimap-geometry
      const slots = new Set(rects.map((r) => Math.round(r[1])));
      expect(slots.size).toBe(10);
      // the expected slot of row i is the mapping formula itself, computed
      // from the same stubs (float-exact — no hand-pinned rounding)
      const extent = 10 * 22.4;
      const expected = Array.from({ length: 10 }, (_v, i) =>
        Math.floor(i * 22.4 * (100 / extent)),
      );
      expect([...slots].sort((a, b) => a - b)).toEqual(expected);
    } finally {
      recorder.restore();
    }
  });

  it("redraws only the cursor layer on scroll, at the scrollTop fraction", async () => {
    const recorder = installCanvasRecorder();
    try {
      const { container: c, ta } = await mountMinimap(10, 100);
      const map = el<HTMLCanvasElement>(c, ".hk-code-editor-minimap-map");
      const cursor = el<HTMLCanvasElement>(c, ".hk-code-editor-minimap-cursor");
      const mapRects = recorder.rectsOf(map).length;
      ta.scrollTop = 50;
      ta.dispatchEvent(new Event("scroll", { bubbles: true }));
      // scale = 100 / 224: top = 50 × scale ≈ 22.32, height ≈ 44.64 —
      // the scrollTop fraction, not a copy of the gutter translate.
      const rects = recorder.rectsOf(cursor);
      expect(rects.length).toBeGreaterThan(0);
      const box = rects[rects.length - 3]; // fill, then the two 1px edges
      expect(box[0]).toBe(0);
      expect(box[1]).toBeCloseTo(22.32, 1);
      expect(box[2]).toBe(64);
      expect(box[3]).toBeCloseTo(44.64, 1);
      // (b): scroll repainted ONLY the cursor — the map layer is untouched
      expect(recorder.rectsOf(map).length).toBe(mapRects);
    } finally {
      recorder.restore();
    }
  });

  it("jumps on pointerdown (clicked point becomes the center) and steers on drag", async () => {
    const { container: c, ta } = await mountMinimap(10, 100);
    const column = el(c, ".hk-code-editor-minimap");
    Object.defineProperty(column, "getBoundingClientRect", {
      value: () => ({ left: 0, top: 0, width: 64, height: 200 }),
    });
    // extent 224, view 100: fraction 0.5 → center 112 → scroll 62
    const down = new PointerEvent("pointerdown", {
      bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: "mouse", clientY: 100,
    });
    column.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    expect(ta.scrollTop).toBe(62);
    // drag: the window bindings steer while the pointer is down
    window.dispatchEvent(new PointerEvent("pointermove", { clientY: 150, pointerId: 1 }));
    expect(ta.scrollTop).toBe(118); // fraction 0.75 → center 168 → 118
    window.dispatchEvent(new PointerEvent("pointerup", { clientY: 150, pointerId: 1 }));
    // after the drag ends the steering is detached: a stray move is inert
    ta.scrollTop = 62;
    window.dispatchEvent(new PointerEvent("pointermove", { clientY: 200, pointerId: 1 }));
    expect(ta.scrollTop).toBe(62);
  });

  it("scales BOTH layers by devicePixelRatio exactly once per draw (S1 pin)", async () => {
    const recorder = installCanvasRecorder();
    const dpr = 2; // happy-dom reports 1 — stub the ratio the draws read
    Object.defineProperty(window, "devicePixelRatio", { value: dpr, configurable: true });
    try {
      const { container: c, state } = await mountMinimap(10, 100);
      const map = el<HTMLCanvasElement>(c, ".hk-code-editor-minimap-map");
      const cursor = el<HTMLCanvasElement>(c, ".hk-code-editor-minimap-cursor");
      const mapSizes: Array<[string, number]> = [];
      const cursorSizes: Array<[string, number]> = [];
      recordCanvasSize(map, mapSizes);
      recordCanvasSize(cursor, cursorSizes);
      // Forget the mount's draws and read ONE fresh pass: a remeasure
      // with the canvases already mounted redraws each layer exactly
      // once, synchronously. Assigning width/height resets the canvas
      // transform, so per-draw scaling is load-bearing — the map once
      // drew dpr-oversized into the top-left 1/dpr quadrant.
      // MUT:code-editor-minimap-dpr
      recorder.reset(map);
      recorder.reset(cursor);
      await remeasureSameShape(state);
      await nextTick();
      expect(recorder.scalesOf(map)).toEqual([[dpr, dpr]]);
      expect(recorder.scalesOf(cursor)).toEqual([[dpr, dpr]]);
      // backing stores are device-px: 64×2 wide, 100×2 tall, both layers
      expect(mapSizes).toEqual([["width", 128], ["height", 200]]);
      expect(cursorSizes).toEqual([["width", 128], ["height", 200]]);
    } finally {
      recorder.restore();
      delete (window as unknown as { devicePixelRatio?: number }).devicePixelRatio;
    }
  });

  it("dense regime: the pitch floor samples — one rect per painted slot", async () => {
    const recorder = installCanvasRecorder();
    try {
      // 300 × 22.4 = 6720px extent in a 100px column: pitch is about 0.33px,
      // under the 1px floor, so rows outnumber pixel slots roughly 3:1 and
      // the painted-set dedupe is the only thing keeping one rect per slot.
      // MUT:code-editor-minimap-dense
      const { container: c, state } = await mountMinimap(300, 100);
      const map = el<HTMLCanvasElement>(c, ".hk-code-editor-minimap-map");
      // read ONE fresh draw: the mount settles two deferred draws and
      // their rects would accumulate in the recorder
      recorder.reset(map);
      await remeasureSameShape(state);
      await nextTick();
      const ys = recorder.rectsOf(map).map((r) => r[1]);
      expect(ys.length).toBeGreaterThan(0);
      const slots = new Set(ys);
      // the pin: painted count EQUALS the distinct-slot set — a removed
      // dedupe paints all 300 rows into roughly 100 slots and reds this MUT:code-editor-minimap-dense
      expect(slots.size).toBe(ys.length);
      expect(slots.size).toBeLessThanOrEqual(100); // bounded by column rows
      expect(slots.size).toBeGreaterThan(50); // a real map, not a collapse
    } finally {
      recorder.restore();
    }
  });

  it("paints NOTHING on a blank line — no full-width stripe for empty rows", async () => {
    const recorder = installCanvasRecorder();
    try {
      // middle line empty: extent 67.2 in a 60px frame → scale 60/67.2;
      // rows aa/blank/bb land in three distinct slots. MUT:code-editor-minimap-blank
      const { container: c, state } = mountReactive({ modelValue: "aa\n\nbb" });
      const ta = textareaOf(c);
      Object.defineProperty(ta, "clientHeight", { value: 60 });
      const cells = els(c, ".hk-code-editor-line");
      stubOffsets(cells, [0, 22.4, 44.8], [22.4, 22.4, 22.4]);
      await remeasureSameShape(state);
      await nextTick();
      const map = el<HTMLCanvasElement>(c, ".hk-code-editor-minimap-map");
      recorder.reset(map);
      await remeasureSameShape(state);
      await nextTick();
      const extent = 3 * 22.4;
      const yOf = (i: number) => Math.floor(i * 22.4 * (60 / extent));
      const ys = recorder.rectsOf(map).map((r) => r[1]);
      expect(ys.length).toBeGreaterThan(0);
      // the two non-blank rows paint; the blank row's slot paints NOTHING —
      // the old bug fell to the block branch and striped the whole column
      expect(new Set(ys)).toEqual(new Set([yOf(0), yOf(2)]));
      expect(ys).not.toContain(yOf(1));
    } finally {
      recorder.restore();
    }
  });
});
