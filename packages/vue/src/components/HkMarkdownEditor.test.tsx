import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "sass";

import { setLocale } from "../i18n/context";
import HkMarkdownEditor, { applyLinePrefix, applyWrap } from "./HkMarkdownEditor";

/**
 * HkMarkdownEditor contract: the v-model textarea, the pure toolbar
 * transforms (applyWrap / applyLinePrefix — the string algebra every
 * action reduces to), the view segmented control (the family's
 * HkPillToggleGroup, single-choice), the three pane layouts with their
 * house scrollbar rails, and the imageDrop reporting channel (one event
 * per image file; the editor reports them instead of embedding or
 * uploading anything itself).
 * MUT:hikari-1486-R3-M18 (emit-only-files[0] mutation → "one imageDrop per
 * file" assertion red) and MUT:hikari-1486-R3-M5 (preventDefault claim
 * mutation → defaultPrevented assertion red) pin the emission contract.
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

interface EditorEvents {
  values: string[];
  views: string[];
  files: File[];
}

function mountEditor(
  props: Record<string, unknown> = {},
): { container: HTMLElement; events: EditorEvents } {
  const events: EditorEvents = { values: [], views: [], files: [] };
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () =>
      h(HkMarkdownEditor, {
        ...props,
        "onUpdate:modelValue": (v: string) => { events.values.push(v); },
        "onUpdate:view": (v: string) => { events.views.push(v); },
        onImageDrop: (f: File) => { events.files.push(f); },
      }),
  });
  app.mount(container);
  mounts.push({ app, container });
  return { container, events };
}

function textareaOf(c: HTMLElement): HTMLTextAreaElement {
  const ta = c.querySelector<HTMLTextAreaElement>(".hk-md-editor-input");
  expect(ta).not.toBeNull();
  return ta!;
}

/** A formatting action — an item of the family's icon-button group,
 *  reachable by its accessible name. */
function actionButton(c: HTMLElement, label: string): HTMLButtonElement {
  const btn = [...c.querySelectorAll<HTMLButtonElement>(".hk-md-editor-actions .hk-icon-group-item")].find(
    (b) => b.getAttribute("aria-label") === label,
  );
  expect(btn, `toolbar button "${label}"`).toBeTruthy();
  return btn!;
}

/** A view segment — a pill of the family's HkPillToggleGroup. */
function viewPill(c: HTMLElement, label: string): HTMLButtonElement {
  const btn = [...c.querySelectorAll<HTMLButtonElement>(".hk-md-editor-views .hk-pill-group-pill")].find(
    (b) => b.textContent?.trim() === label,
  );
  expect(btn, `view pill "${label}"`).toBeTruthy();
  return btn!;
}

afterEach(async () => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  // A locale test that fails mid-way must not leave the next suite's
  // labels in the wrong language.
  await setLocale("en");
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The renderer's parse pipeline is async (lazy marked/DOMPurify imports
 *  behind a coalesce window) — poll until the preview settles. */
async function settleFor(root: HTMLElement, predicate: () => boolean, tries = 240): Promise<void> {
  for (let i = 0; i < tries; i += 1) {
    if (predicate()) return;
    await sleep(5);
    await nextTick();
  }
}

/** happy-dom does not populate DragEvent/ClipboardEvent payloads; the
 *  editor only reads `.files`, so a plain stub object is the payload.
 *  comment-gate-ok: environment statement about the test runner, not a
 *  behaviour claim — the payload handling itself is pinned red-side by the
 *  drop/paste suites (MUT:hikari-1486-R3-M4/M19 gate-bypass mutations). */
function dropEvent(type: string, files: File[], types?: string[]): Event {
  const ev = new Event(type, { bubbles: true, cancelable: true });
  (ev as unknown as { dataTransfer: { files: File[]; types?: string[] } }).dataTransfer = {
    files,
    ...(types !== undefined ? { types } : {}),
  };
  return ev;
}

// ── Stylesheet contract ───────────────────────────────────────────────────
//
// The scroll bug this sheet guards against is a CSS one: a long rendering
// used to grow the editor past its host because one pane wrapper's
// automatic minimum was its content height. None of that is observable
// under happy-dom (no layout engine), so the rules are pinned as text.

/** Every declaration of the top-level rules whose selector is exactly
 *  `selector` in the compiled sheet, joined — sass hoists a nested
 *  `&::-webkit-scrollbar` rule out of its parent and splits the parent
 *  in two, so one selector may own more than one block. */
function ruleDeclarations(rawCss: string, selector: string): string {
  // Line-start anchored; sass expands attribute selectors unquoted and
  // breaks a selector list across lines, so both are matched loosely.
  const css = `\n${rawCss}`;
  const pattern = selector
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/"/g, "")
    .replace(/\s*,\s*/g, "\\s*,\\s*")
    .replace(/\s+/g, "\\s+");
  const opener = new RegExp(`\\n${pattern} \\{`, "g");
  const blocks: string[] = [];
  for (let m = opener.exec(css); m !== null; m = opener.exec(css)) {
    const open = m.index + m[0].length - 1;
    let depth = 0;
    for (let i = open; i < css.length; i += 1) {
      if (css[i] === "{") depth += 1;
      if (css[i] === "}") {
        depth -= 1;
        if (depth === 0) {
          blocks.push(css.slice(open + 1, i));
          opener.lastIndex = i;
          break;
        }
      }
    }
  }
  expect(blocks.length, `rule "${selector}" exists`).toBeGreaterThan(0);
  return blocks.join("\n");
}

function editorCss(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return compile(join(here, "HkMarkdownEditor.scss"), { style: "expanded" }).css;
}

describe("HkMarkdownEditor stylesheet contract", () => {
  const css = editorCss();

  it("closes the flex chain: every pane wrapper can shrink below its content", () => {
    // The root clips; the body flexes under it; each pane wrapper gives up
    // its content-based minimum so neither pane's CONTENT reaches the
    // root's intrinsic height.
    expect(ruleDeclarations(css, ".hk-md-editor")).toMatch(/overflow: hidden;/);
    expect(ruleDeclarations(css, ".hk-md-editor-body")).toMatch(/flex: 1;/);
    expect(ruleDeclarations(css, ".hk-md-editor-body")).toMatch(/min-height: 12rem;/);
    expect(ruleDeclarations(css, ".hk-md-editor-input-pane")).toMatch(/min-height: 0;/);
    expect(ruleDeclarations(css, ".hk-md-editor-input-pane")).toMatch(/min-width: 0;/);
    const previewPane = ruleDeclarations(css, ".hk-md-editor-preview-pane");
    expect(previewPane).toMatch(/min-height: 0;/);
    expect(previewPane).toMatch(/min-width: 0;/);
    // The rails' host must be the positioned box wrapping exactly the
    // viewport (useOverlayScrollbar's mount contract).
    expect(previewPane).toMatch(/position: relative;/);
  });

  it("both scroll viewports keep native mechanics with the native bar suppressed", () => {
    // The house contract beside overflow: the suppression pair. A viewport
    // with the overlay rail attached but the native bar left on would
    // show two bars; one with neither would scroll with no bar at all.
    for (const selector of [".hk-md-editor-input", ".hk-md-editor-preview"]) {
      const decl = ruleDeclarations(css, selector);
      expect(decl, `${selector} scrolls`).toMatch(/overflow-y: auto;/);
      expect(decl, `${selector} hides the native bar (standard property)`).toMatch(/scrollbar-width: none;/);
    }
    // …and the webkit half of the pair, which compiles as a nested rule.
    expect(css).toMatch(/\.hk-md-editor-input::-webkit-scrollbar\s*\{\s*display: none;/);
    expect(css).toMatch(/\.hk-md-editor-preview::-webkit-scrollbar\s*\{\s*display: none;/);
  });

  it("a single-pane view takes the whole row and drops the divider", () => {
    expect(ruleDeclarations(css, '.hk-md-editor-body[data-view="text"] .hk-md-editor-input-pane,\n.hk-md-editor-body[data-view="preview"] .hk-md-editor-preview-pane'))
      .toMatch(/flex-basis: 100%;/);
    expect(ruleDeclarations(css, '.hk-md-editor-body[data-view="preview"] .hk-md-editor-preview'))
      .toMatch(/border-inline-start: none;/);
    // The split carries the divider on the preview's inline-start edge.
    expect(ruleDeclarations(css, ".hk-md-editor-preview")).toMatch(/border-inline-start: 1px solid/);
  });

  it("carries no hand-drawn control chrome: the toolbar is the family's", () => {
    expect(css).not.toMatch(/\.hk-md-editor-mode\b/);
    expect(css).not.toMatch(/\.hk-md-editor-modes\b/);
    expect(css).not.toMatch(/\.hk-md-editor-action\s*\{/);
    expect(css).not.toMatch(/\.hk-md-editor-action:hover/);
    // What remains of the toolbar row is layout plus the two components'
    // host hooks — no button styling of the editor's own.
    const toolbar = ruleDeclarations(css, ".hk-md-editor-toolbar");
    expect(toolbar).toMatch(/display: flex;/);
    expect(ruleDeclarations(css, ".hk-md-editor-views")).toMatch(/margin-inline-start: auto;/);
    // Compound with the group's class: the size class alone ties at
    // (0,1,0), and source order between two sheets is not a contract.
    expect(ruleDeclarations(css, ".hk-icon-group.hk-md-editor-actions")).toMatch(/--hk-icon-group-item-size: 1\.75rem;/);
  });

  it("the hidden source pane is really hidden, stacked hosts split the row", () => {
    // `display: flex` on the pane outranks the UA `[hidden]` rule, so the
    // attribute's display: none is restated on the pane itself.
    expect(ruleDeclarations(css, ".hk-md-editor-input-pane[hidden]")).toMatch(/display: none;/);
    // Narrow hosts stack the panes: the body turns column, each pane takes
    // an equal share of a bounded row, and the divider follows the block axis.
    const stacked = css.slice(css.indexOf("@media (max-width: 640px)"));
    expect(stacked).toMatch(/\.hk-md-editor-body\s*\{\s*flex-direction: column;/);
    expect(stacked).toMatch(/\.hk-md-editor-input-pane,\s*\.hk-md-editor-preview-pane\s*\{\s*flex: 1 1 0%;/);
    expect(stacked).toMatch(/\.hk-md-editor-preview\s*\{\s*border-inline-start: none;\s*border-block-start: 1px solid/);
    expect(stacked).toMatch(/\.hk-md-editor-body\[data-view=preview\] \.hk-md-editor-preview\s*\{\s*border-block-start: none;/);
  });
});

// ── Pure helpers ──────────────────────────────────────────────────────────

describe("applyWrap", () => {
  it("wraps a middle selection and keeps it selected inside the markers", () => {
    const edit = applyWrap("hello world", 6, 11, "**");
    expect(edit.text).toBe("hello **world**");
    // selection restored INSIDE the wrap, still around "world"
    expect(edit.text.slice(edit.selectionStart, edit.selectionEnd)).toBe("world");
  });

  it("parks the caret between the markers for an empty selection", () => {
    const edit = applyWrap("hello", 5, 5, "`");
    expect(edit.text).toBe("hello``");
    expect(edit.selectionStart).toBe(6);
    expect(edit.selectionEnd).toBe(6);
  });

  it("supports asymmetric markers (link text)", () => {
    const edit = applyWrap("say hi", 4, 6, "[", "]()");
    expect(edit.text).toBe("say [hi]()");
    expect(edit.text.slice(edit.selectionStart, edit.selectionEnd)).toBe("hi");
  });

  it("clamps an out-of-range selection instead of corrupting the source", () => {
    // Both indices clamp to the end: an empty-selection wrap there.
    const edit = applyWrap("abc", 10, 99, "*");
    expect(edit.text).toBe("abc**");
    expect(edit.selectionStart).toBe(4);
    expect(edit.selectionEnd).toBe(4);
  });
});

describe("applyLinePrefix", () => {
  it("prefixes the line holding a mid-line caret", () => {
    const edit = applyLinePrefix("one\ntwo\nthree", 5, 5, "## ");
    expect(edit.text).toBe("one\n## two\nthree");
    // selection covers the rewritten line
    expect(edit.text.slice(edit.selectionStart, edit.selectionEnd)).toBe("## two");
  });

  it("prefixes each selected line (multiline selection)", () => {
    const edit = applyLinePrefix("a\nb\nc", 0, 3, "- ");
    expect(edit.text).toBe("- a\n- b\nc");
    expect(edit.text.slice(edit.selectionStart, edit.selectionEnd)).toBe("- a\n- b");
  });

  it("numbers ordered-list lines per line index", () => {
    const edit = applyLinePrefix("x\ny\nz", 0, 6, (i) => `${i + 1}. `);
    expect(edit.text).toBe("1. x\n2. y\n3. z");
  });

  it("operates through the last line without a trailing newline", () => {
    const edit = applyLinePrefix("first\nlast", 7, 7, "> ");
    expect(edit.text).toBe("first\n> last");
  });

  it("MUT:outdent-start-zero — anchors line 0 when the caret is at 0 and the source starts with a newline", () => {
    // start=0 with a leading "\n": `lastIndexOf("\n", 0)` finds the newline
    // ITSELF, so lineStart became 1 while lineEnd stayed 0 — the recombine
    // duplicated the leading newline and prefixed a phantom empty line
    // (L14623, the #1998-pattern defect in the master copy).
    const edit = applyLinePrefix("\nsecond", 0, 0, "- ");
    expect(edit.text, "line 0 is the empty string before the newline").toBe("- \nsecond");
    expect(edit.selectionStart, "the selection covers the inserted prefix").toBe(0);
    expect(edit.selectionEnd).toBe(2);
  });
});

// ── Component ─────────────────────────────────────────────────────────────

describe("HkMarkdownEditor", () => {
  it("typing in the textarea emits update:modelValue", async () => {
    const { container, events } = mountEditor({ modelValue: "" });
    const ta = textareaOf(container);
    ta.value = "hello";
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(events.values).toEqual(["hello"]);
  });

  it("toolbar bold wraps the current textarea selection", async () => {
    const { container, events } = mountEditor({ modelValue: "hello world" });
    const ta = textareaOf(container);
    ta.selectionStart = 6;
    ta.selectionEnd = 11;
    actionButton(container, "Bold").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(events.values).toEqual(["hello **world**"]);
  });

  it("toolbar ordered list prefixes each selected line", async () => {
    const { container, events } = mountEditor({ modelValue: "a\nb" });
    const ta = textareaOf(container);
    ta.selectionStart = 0;
    ta.selectionEnd = 3;
    actionButton(container, "Ordered list").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(events.values).toEqual(["1. a\n2. b"]);
  });

  it("toolbar link puts the caret in the url slot — empty selection too (R2 S1 pin)", async () => {
    // The caret assertion needs the v-model loop CLOSED (the restored
    // selection lands on the fed-back value), so this harness is stateful.
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      data: () => ({ value: "hello world" }),
      render() {
        return h(HkMarkdownEditor, {
          modelValue: this.value,
          "onUpdate:modelValue": (v: string) => { this.value = v; },
        });
      },
    });
    app.mount(container);
    mounts.push({ app, container });

    // Empty selection at the end: `hello world[]()` … caret in the url slot.
    const ta = textareaOf(container);
    ta.focus();
    ta.selectionStart = 11;
    ta.selectionEnd = 11;
    actionButton(container, "Link").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    await nextTick();
    expect(ta.value).toBe("hello world[]()");
    expect(ta.selectionStart).toBe(14);
    expect(ta.selectionEnd).toBe(14);

    // Non-empty selection: the selection becomes the link text, caret in
    // the url slot — `hello [world]()[]()` … caret after the FIRST `(`.
    ta.selectionStart = 6;
    ta.selectionEnd = 11;
    actionButton(container, "Link").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    await nextTick();
    expect(ta.value).toBe("hello [world]()[]()");
    expect(ta.selectionStart).toBe(14);
    expect(ta.selectionEnd).toBe(14);
  });

  it("view toggle emits update:view (and never echoes the active view)", async () => {
    // The no-op guard reads the FED-BACK view prop, so the harness has to
    // close the v-model:view loop like a real host.
    const events: string[] = [];
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      data: () => ({ view: "both" as string }),
      render() {
        return h(HkMarkdownEditor, {
          modelValue: "",
          view: this.view,
          "onUpdate:view": (v: string) => { events.push(v); this.view = v; },
        });
      },
    });
    app.mount(container);
    mounts.push({ app, container });

    // Both is the default and reads active first.
    expect(viewPill(container, "Both").hasAttribute("data-active")).toBe(true);
    viewPill(container, "Preview only").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(events).toEqual(["preview"]);
    // The active state followed the emitted view; re-clicking is a no-op.
    const preview = viewPill(container, "Preview only");
    expect(preview.hasAttribute("data-active")).toBe(true);
    preview.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(events).toEqual(["preview"]);
    viewPill(container, "Text only").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(events).toEqual(["preview", "text"]);
  });

  it("the view control and the formatting strip are the family's components, not hand-drawn", () => {
    const { container } = mountEditor({ modelValue: "" });
    // The segmented control IS an HkPillToggleGroup (role=group, its own
    // pill class, the host's accessible name) — a bespoke button row
    // would fail every one of these.
    const group = container.querySelector<HTMLElement>(".hk-md-editor-views.hk-pill-group");
    expect(group, "view control is an HkPillToggleGroup").not.toBeNull();
    expect(group!.getAttribute("role")).toBe("group");
    expect(group!.getAttribute("aria-label")).toBe("View");
    expect(
      [...group!.querySelectorAll(".hk-pill-group-pill")].map((p) => p.textContent?.trim()),
    ).toEqual(["Text only", "Both", "Preview only"]);
    // The formatting actions ARE an HkIconButtonGroup (buttons mode).
    const strip = container.querySelector<HTMLElement>(".hk-md-editor-actions.hk-icon-group");
    expect(strip, "actions are an HkIconButtonGroup").not.toBeNull();
    expect(strip!.classList.contains("hk-icon-group-buttons")).toBe(true);
    expect(container.querySelector(".hk-md-editor-mode, .hk-md-editor-modes")).toBeNull();
  });

  it("both panes mount the house scrollbar rail on their own wrapper", async () => {
    const { container } = mountEditor({ modelValue: "# hi" });
    // The rails attach in the post-flush of the mounting tick.
    await nextTick();
    // Each track is a child of the box that wraps exactly its viewport:
    // the textarea's pane and the preview's pane. One rail per pane — the
    // native bars are suppressed in the SCSS, so a missing track would
    // leave a scrolling pane with no scrollbar at all.
    expect(container.querySelectorAll(".hk-md-editor-input-pane > .hk-scrollbar-track")).toHaveLength(1);
    expect(container.querySelectorAll(".hk-md-editor-preview-pane > .hk-scrollbar-track")).toHaveLength(1);
    // The preview viewport itself is the scroller (mechanics in CSS).
    const preview = container.querySelector<HTMLElement>(".hk-md-editor-preview");
    expect(preview!.parentElement?.classList.contains("hk-md-editor-preview-pane")).toBe(true);
  });

  it("both view (the default) renders the live preview for a heading", async () => {
    const { container } = mountEditor({ modelValue: "# hi" });
    expect(container.querySelector(".hk-md-editor")!.getAttribute("data-view")).toBe("both");
    const preview = container.querySelector<HTMLElement>(".hk-md-editor-preview");
    expect(preview, "preview pane renders in both view").not.toBeNull();
    // The preview IS a mounted HkMarkdownRenderer fed the live source.
    // MUT:mdview-renderer-starved (feeding the renderer a constant instead
    // of the live modelValue → the settled "hi" assertion goes red).
    // Under happy-dom DOMPurify strips heading ELEMENTS (verified:
    // sanitize('<h1>hi</h1>') → 'hi'), so the assertion rides the
    // renderer's own output classes plus the settled text content —
    // the same textContent idiom HkMarkdownRenderer's suites use.
    // comment-gate-ok: verified environment fact (probe output quoted
    // above), not an unproven behaviour claim; the renderer wiring itself
    // is pinned by the mutation record of this suite (a renderer left
    // out of the preview → these preview assertions go red).
    expect(preview!.querySelector(".hk-markdown .hk-markdown-body")).not.toBeNull();
    await settleFor(container, () =>
      (preview!.querySelector(".hk-markdown-body")?.textContent ?? "").includes("hi"),
    );
    expect(preview!.querySelector(".hk-markdown-body")?.textContent).toContain("hi");
    // The rendering is markdown rather than the raw-source fallback.
    expect(preview!.querySelector(".hk-markdown")?.hasAttribute("data-plain")).toBe(false);
  });

  it("text view renders the source alone — no preview pane, no preview rail", async () => {
    const { container } = mountEditor({ modelValue: "# hi", view: "text" });
    await nextTick();
    expect(container.querySelector(".hk-md-editor")!.getAttribute("data-view")).toBe("text");
    expect(container.querySelector(".hk-md-editor-preview")).toBeNull();
    expect(container.querySelector(".hk-md-editor-preview-pane")).toBeNull();
    expect(container.querySelectorAll(".hk-scrollbar-track")).toHaveLength(1);
    expect(container.querySelector(".hk-md-editor-input")).not.toBeNull();
    // The formatting strip stays: there is still text to format.
    expect(container.querySelector(".hk-md-editor-actions")).not.toBeNull();
  });

  it("preview view shows the rendering alone: the source pane hides, the strip goes inert", async () => {
    const { container, events } = mountEditor({ modelValue: "# hi", view: "preview" });
    await nextTick();
    const body = container.querySelector(".hk-md-editor-body")!;
    expect(body.getAttribute("data-view")).toBe("preview");
    expect(container.querySelector(".hk-md-editor-preview")).not.toBeNull();
    // The source pane is hidden, not unmounted (the textarea's undo
    // history and caret survive the round trip — the round-trip suite
    // below pins the same element) — and a hidden pane is out of the tab
    // order and the accessibility tree.
    // MUT:mdview-source-unmounted (rendering the source pane only when
    // the view is not preview → the hidden assertion here and the
    // same-textarea assertion in the round-trip suite go red).
    const pane = container.querySelector<HTMLElement>(".hk-md-editor-input-pane")!;
    expect(pane.hidden).toBe(true);
    expect(container.querySelector(".hk-md-editor-preview-pane")).not.toBeNull();
    // The formatting actions have no source to act on: every item inert.
    for (const item of container.querySelectorAll<HTMLButtonElement>(".hk-md-editor-actions .hk-icon-group-item")) {
      expect(item.disabled).toBe(true);
    }
    // A disabled item swallows the click: nothing reaches the model.
    actionButton(container, "Bold").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(events.values).toEqual([]);
    // The preview region and the source keep their accessible names.
    expect(container.querySelector(".hk-md-editor-preview")!.getAttribute("role")).toBe("region");
    expect(container.querySelector(".hk-md-editor-preview")!.getAttribute("aria-label")).toBe("Preview");
    expect(textareaOf(container).getAttribute("aria-label")).toBe("Message body");
  });

  it("a view switch moves the rail to the pane that is on the page and keeps the source's state", async () => {
    // The preview's rail follows the element actually mounted: it mounts
    // while the rendering shows and leaves with it. The source pane's rail
    // is attached once — a view switch leaves its textarea mounted.
    // MUT:mdview-rail-detach-dropped (skipping either rail's detach on
    // resync → the rails suite's live-handle registry goes red).
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      data: () => ({ view: "both" as string, body: "" as string }),
      render() {
        return h(HkMarkdownEditor, {
          modelValue: this.body,
          view: this.view,
          "onUpdate:modelValue": (v: string) => { this.body = v; },
          "onUpdate:view": (v: string) => { this.view = v; },
        });
      },
    });
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    expect(container.querySelectorAll(".hk-scrollbar-track")).toHaveLength(2);
    const textarea = textareaOf(container);
    textarea.focus();
    textarea.setSelectionRange(1, 1);
    viewPill(container, "Preview only").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(container.querySelector(".hk-md-editor-body")!.getAttribute("data-view")).toBe("preview");
    expect(container.querySelector<HTMLElement>(".hk-md-editor-input-pane")!.hidden).toBe(true);
    expect(container.querySelectorAll(".hk-md-editor-preview-pane > .hk-scrollbar-track")).toHaveLength(1);
    viewPill(container, "Text only").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(container.querySelector(".hk-md-editor-preview")).toBeNull();
    expect(container.querySelector(".hk-md-editor-preview-pane")).toBeNull();
    expect(container.querySelectorAll(".hk-scrollbar-track")).toHaveLength(1);
    expect(container.querySelector(".hk-md-editor-input-pane > .hk-scrollbar-track")).not.toBeNull();
    expect(container.querySelector<HTMLElement>(".hk-md-editor-input-pane")!.hidden).toBe(false);
    // The SAME textarea element came back, with its value and selection.
    expect(textareaOf(container)).toBe(textarea);
    viewPill(container, "Both").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(container.querySelector(".hk-md-editor-body")!.getAttribute("data-view")).toBe("both");
    expect(container.querySelectorAll(".hk-scrollbar-track")).toHaveLength(2);
  });

  it("a locale switch relabels the pills and the formatting strip like the rest of the page", async () => {
    const { container } = mountEditor({ modelValue: "" });
    await nextTick();
    expect(viewPill(container, "Both").hasAttribute("data-active")).toBe(true);
    await setLocale("zh-Hans");
    await nextTick();
    expect(
      [...container.querySelectorAll(".hk-md-editor-views .hk-pill-group-pill")].map((p) => p.textContent?.trim()),
    ).toEqual(["仅文本", "全体显示", "仅预览"]);
    expect(container.querySelector(".hk-md-editor-views")!.getAttribute("aria-label")).toBe("视图");
    expect(container.querySelector(".hk-md-editor-actions .hk-icon-group-item[data-key='bold']")!.getAttribute("aria-label")).toBe("粗体");
    await setLocale("en");
    await nextTick();
    expect(
      [...container.querySelectorAll(".hk-md-editor-views .hk-pill-group-pill")].map((p) => p.textContent?.trim()),
    ).toEqual(["Text only", "Both", "Preview only"]);
  });

  it("a stale view binding warns in dev instead of silently showing no active pill", () => {
    // The retired `view="split"` binding (a host that has not migrated)
    // trips the prop validator — Vue's own dev warning, nothing custom.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const { container } = mountEditor({ modelValue: "", view: "split" });
      const calls = warn.mock.calls.map((args) => args.map(String).join(" "));
      expect(calls.some((text) => text.includes("Invalid prop") && text.includes('"view"'))).toBe(true);
      expect(container.querySelectorAll(".hk-md-editor-views [data-active]")).toHaveLength(0);
    } finally {
      warn.mockRestore();
    }
  });

  it("toolbar=false hides the actions but keeps the view control", () => {
    const { container } = mountEditor({ modelValue: "", toolbar: false });
    expect(container.querySelector(".hk-md-editor-actions")).toBeNull();
    expect(container.querySelector(".hk-md-editor-views.hk-pill-group")).not.toBeNull();
  });

  it("dropping an image file emits one imageDrop per file and prevents the default", async () => {
    const png = new File(["x"], "a.png", { type: "image/png" });
    const jpg = new File(["y"], "b.jpg", { type: "image/jpeg" });
    const txt = new File(["z"], "c.txt", { type: "text/plain" });
    const { container, events } = mountEditor({ modelValue: "" });
    const pane = container.querySelector<HTMLElement>(".hk-md-editor-input-pane")!;
    const ev = dropEvent("drop", [png, jpg, txt]);
    pane.dispatchEvent(ev);
    await nextTick();
    expect(events.files).toEqual([png, jpg]);
    expect(ev.defaultPrevented, "an image drop is claimed, never navigated").toBe(true);
  });

  it("dragover highlights the pane; dragleave and drop clear it", async () => {
    const file = new File(["x"], "a.png", { type: "image/png" });
    const { container } = mountEditor({ modelValue: "" });
    const pane = container.querySelector<HTMLElement>(".hk-md-editor-input-pane")!;

    // The highlight is a rendered attribute — it flushes on the next patch
    // tick, not synchronously with the event.
    pane.dispatchEvent(dropEvent("dragover", [file]));
    await nextTick();
    expect(pane.hasAttribute("data-dragging"), "dragover sets data-dragging").toBe(true);

    pane.dispatchEvent(new Event("dragleave", { bubbles: true }));
    await nextTick();
    expect(pane.hasAttribute("data-dragging"), "dragleave clears data-dragging").toBe(false);

    pane.dispatchEvent(dropEvent("dragover", [file]));
    await nextTick();
    pane.dispatchEvent(dropEvent("drop", [file]));
    await nextTick();
    expect(pane.hasAttribute("data-dragging"), "drop clears data-dragging").toBe(false);
  });

  it("an in-page drag (no Files payload type) never highlights", async () => {
    const { container } = mountEditor({ modelValue: "" });
    const pane = container.querySelector<HTMLElement>(".hk-md-editor-input-pane")!;
    // A text/node drag over the pane advertises non-Files types — the
    // highlight is reserved for file drags only.
    pane.dispatchEvent(dropEvent("dragover", [], ["text/plain"]));
    await nextTick();
    expect(pane.hasAttribute("data-dragging")).toBe(false);
  });

  it("pasting an image emits imageDrop and prevents the default", async () => {
    const file = new File(["x"], "shot.png", { type: "image/png" });
    const { container, events } = mountEditor({ modelValue: "" });
    const ta = textareaOf(container);
    const ev = new Event("paste", { bubbles: true, cancelable: true });
    (ev as unknown as { clipboardData: { files: File[] } }).clipboardData = { files: [file] };
    ta.dispatchEvent(ev);
    await nextTick();
    expect(events.files).toEqual([file]);
    expect(ev.defaultPrevented).toBe(true);
  });

  it("a non-image drop falls through to the browser default", async () => {
    const txt = new File(["z"], "notes.txt", { type: "text/plain" });
    const { container, events } = mountEditor({ modelValue: "" });
    const pane = container.querySelector<HTMLElement>(".hk-md-editor-input-pane")!;
    const ev = dropEvent("drop", [txt]);
    pane.dispatchEvent(ev);
    await nextTick();
    expect(events.files).toEqual([]);
    expect(ev.defaultPrevented).toBe(false);
  });

  it("imageDrop=false disables the channel: no emit, default not prevented", async () => {
    const file = new File(["x"], "a.png", { type: "image/png" });
    const { container, events } = mountEditor({ modelValue: "", imageDrop: false });
    const pane = container.querySelector<HTMLElement>(".hk-md-editor-input-pane")!;
    const dropEv = dropEvent("drop", [file]);
    pane.dispatchEvent(dropEv);

    const ta = textareaOf(container);
    const pasteEv = new Event("paste", { bubbles: true, cancelable: true });
    (pasteEv as unknown as { clipboardData: { files: File[] } }).clipboardData = { files: [file] };
    ta.dispatchEvent(pasteEv);
    await nextTick();
    expect(events.files).toEqual([]);
    expect(dropEv.defaultPrevented).toBe(false);
    expect(pasteEv.defaultPrevented).toBe(false);
  });

  it("disabled blocks the channel too and disables the textarea and controls", async () => {
    const file = new File(["x"], "a.png", { type: "image/png" });
    const { container, events } = mountEditor({ modelValue: "", disabled: true });
    const pane = container.querySelector<HTMLElement>(".hk-md-editor-input-pane")!;
    const dropEv = dropEvent("drop", [file]);
    pane.dispatchEvent(dropEv);
    await nextTick();
    expect(events.files).toEqual([]);
    expect(dropEv.defaultPrevented).toBe(false);
    expect(textareaOf(container).disabled).toBe(true);
    expect(actionButton(container, "Bold").disabled).toBe(true);
    expect(viewPill(container, "Preview only").disabled).toBe(true);
  });
});
