// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.

import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import {
  codeEditorIndent,
  codeEditorLineCount,
  codeEditorOutdent,
  default as HkCodeEditor,
  formatJsonSource,
  type HkCodeEditorLineGeometry,
} from "./HkCodeEditor";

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

/** The dock's format control, reachable by its accessible name. */
function formatButton(c: HTMLElement): HTMLButtonElement {
  return el<HTMLButtonElement>(c, '.hk-code-editor-dock button[aria-label="Format code"]');
}

function keydown(target: EventTarget, init: KeyboardEventInit, composing = false): KeyboardEvent {
  const ev = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
  if (composing) {
    // happy-dom does not surface `isComposing` through the init dict
    // reliably — pin it directly, the way an IME-embedded event actually arrives.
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
    // clamped out-of-range selection never corrupts the text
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
    const ev = keydown(ta, { altKey: true, shiftKey: true, key: "F" });
    await nextTick();
    expect(ev.defaultPrevented).toBe(true);
    expect(events.values).toEqual([PRETTY]);
  });

  it("never hijacks IME composition", () => {
    const { container: c, events } = mountEditor({ modelValue: '{"a":1}', language: "json" });
    const ta = textareaOf(c);
    const ev = keydown(ta, { altKey: true, shiftKey: true, key: "F" }, true);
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
    keydown(ta, { altKey: true, shiftKey: true, key: "F" });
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

  it("carries per-line geometry rows for the follow-up minimap", () => {
    // A type-level pin: the exported seam must stay consumable as plain
    // rows. happy-dom has no layout engine (every offset reads 0), so this
    // guards the SHAPE the minimap PR will render from, not px values.
    const geometry: HkCodeEditorLineGeometry[] = [
      { line: 1, top: 0, height: 22.4 },
      { line: 2, top: 22.4, height: 44.8 },
    ];
    expect(geometry[0].line).toBe(1);
    expect(geometry[1].height).toBeGreaterThan(geometry[0].height);
  });
});
