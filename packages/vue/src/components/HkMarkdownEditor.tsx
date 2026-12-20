import {
  Bold,
  Code,
  Heading2,
  Italic,
  Link,
  List,
  ListOrdered,
  Quote,
  Strikethrough,
} from "lucide-vue-next";
import { computed, h, nextTick, onBeforeUnmount, defineComponent, ref, watch, type Component } from "vue";

import HkIconButtonGroup from "./HkIconButtonGroup";
import HkMarkdownRenderer from "./HkMarkdownRenderer";
import HkPillToggleGroup from "./HkPillToggleGroup";
import { useI18n } from "../i18n/context";
import { attachOverlayScrollbars, type OverlayScrollbarHandle } from "../composables/useOverlayScrollbar";
import { useScrollScope } from "../composables/useScrollScope";
import "./HkMarkdownEditor.scss";

/** Which panes the editor shows. The source textarea is the document;
 *  the preview is its live rendering (markdown is the convenient way to
 *  write it, not a mode the writer has to pick). `text` = the source
 *  alone, `both` = the split (source | preview), `preview` = the
 *  rendering alone. */
export type HkMarkdownEditorView = "text" | "both" | "preview";

/** The view order of the segmented control, left to right. */
const VIEW_ORDER: readonly HkMarkdownEditorView[] = ["text", "both", "preview"];

function isView(value: unknown): value is HkMarkdownEditorView {
  return VIEW_ORDER.includes(value as HkMarkdownEditorView);
}

/** The result of one pure text transform: the rewritten source plus the
 *  selection the editor should restore afterwards. Selections are plain
 *  string indices into `text` — the same coordinates a textarea's
 *  selectionStart/selectionEnd speak. */
export interface MarkdownTextEdit {
  text: string;
  selectionStart: number;
  selectionEnd: number;
}

function clampIndex(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Wrap the current selection with markers (pure). `before`/`after` default
 * to the same string (`**`, `*`, `` ` ``, `~~` …). The returned selection is
 * restored INSIDE the wrap: a non-empty selection stays selected around its
 * wrapped text, an empty one parks the caret between the markers so the
 * next keystroke lands inside the emphasis.
 */
export function applyWrap(
  source: string,
  selectionStart: number,
  selectionEnd: number,
  before: string,
  after: string = before,
): MarkdownTextEdit {
  const start = clampIndex(selectionStart, 0, source.length);
  const end = clampIndex(selectionEnd, start, source.length);
  const selected = source.slice(start, end);
  const text = source.slice(0, start) + before + selected + after + source.slice(end);
  const inner = start + before.length;
  return { text, selectionStart: inner, selectionEnd: inner + selected.length };
}

/**
 * Prefix every line covered by the selection (pure). The operated range is
 * the full line range containing the selection — a caret mid-line still
 * prefixes that whole line, and a selection spanning lines prefixes each
 * one. `prefix` is either a literal (`- `, `> `, `## `) or a per-line
 * factory receiving the zero-based line index (ordered lists emit
 * `1. `, `2. `, …). The returned selection covers the rewritten lines.
 */
export function applyLinePrefix(
  source: string,
  selectionStart: number,
  selectionEnd: number,
  prefix: string | ((lineIndex: number) => string),
): MarkdownTextEdit {
  const start = clampIndex(selectionStart, 0, source.length);
  const end = clampIndex(selectionEnd, start, source.length);
  // start=0 with a leading "\n" is the boundary: `lastIndexOf("\n", 0)` finds
  // the newline ITSELF, so +1 anchored line 1 while the line still ends at 0
  // (the recombine duplicated the leading newline and prefixed a phantom
  // line — MUT:outdent-start-zero). Line 0 starts at 0, period.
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
      const marker = typeof prefix === "function" ? prefix(index) : prefix;
      const rebuiltLine = marker + line;
      if (index === 0) outStart = cursor;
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

/** The translator shape from useI18n. */
type Translate = (key: string, fallback?: string) => string;

/** The toolbar vocabulary, in render order. Icons are lucide components.
 *  Labels are RESOLVER closures so every i18n key sits at a literal
 *  `t("hikari::…")` call site — the i18n usage-surface audit scans
 *  literals adjacent to `t(`, and keys moved into a data table would
 *  silently escape it (a typo'd key would fall back to English in all
 *  11 locales with every gate green). */
type ToolbarActionId =
  | "bold"
  | "italic"
  | "strikethrough"
  | "code"
  | "link"
  | "heading"
  | "bulletList"
  | "orderedList"
  | "quote";

const TOOLBAR: Array<{
  id: ToolbarActionId;
  icon: Component;
  label: (t: Translate) => string;
}> = [
  { id: "bold", icon: Bold, label: (t) => t("hikari::mdEditor.bold", "Bold") },
  { id: "italic", icon: Italic, label: (t) => t("hikari::mdEditor.italic", "Italic") },
  { id: "strikethrough", icon: Strikethrough, label: (t) => t("hikari::mdEditor.strikethrough", "Strikethrough") },
  { id: "code", icon: Code, label: (t) => t("hikari::mdEditor.code", "Inline code") },
  { id: "link", icon: Link, label: (t) => t("hikari::mdEditor.link", "Link") },
  { id: "heading", icon: Heading2, label: (t) => t("hikari::mdEditor.heading", "Heading") },
  { id: "bulletList", icon: List, label: (t) => t("hikari::mdEditor.bulletList", "Bullet list") },
  { id: "orderedList", icon: ListOrdered, label: (t) => t("hikari::mdEditor.orderedList", "Ordered list") },
  { id: "quote", icon: Quote, label: (t) => t("hikari::mdEditor.quote", "Quote") },
];

/** View-segment label — every key at a literal `t(` call site for the same
 *  usage-surface reason as the toolbar closures above. */
function viewLabel(t: Translate, view: HkMarkdownEditorView): string {
  switch (view) {
    case "text":
      return t("hikari::mdEditor.viewText", "Text only");
    case "both":
      return t("hikari::mdEditor.viewBoth", "Both");
    case "preview":
      return t("hikari::mdEditor.viewPreview", "Preview only");
  }
}

/** One toolbar action as a pure string transform of the current source +
 *  selection (no DOM). `link` is the one wrap that moves the caret OUT of
 * the wrapped text: the selection becomes the link text (empty selection →
 * empty text) and the caret always parks in the empty url slot. */
function toolbarEdit(
  id: ToolbarActionId,
  source: string,
  selectionStart: number,
  selectionEnd: number,
): MarkdownTextEdit {
  switch (id) {
    case "bold":
      return applyWrap(source, selectionStart, selectionEnd, "**");
    case "italic":
      return applyWrap(source, selectionStart, selectionEnd, "*");
    case "strikethrough":
      return applyWrap(source, selectionStart, selectionEnd, "~~");
    case "code":
      return applyWrap(source, selectionStart, selectionEnd, "`");
    case "link": {
      const edit = applyWrap(source, selectionStart, selectionEnd, "[", "]()");
      // applyWrap parks the selection ON `]` — for an empty selection the
      // collapsed caret sits there too. +2 lands just after `(`: the empty
      // url slot, on both the empty and non-empty paths.
      const caret = edit.selectionEnd + 2;
      return { ...edit, selectionStart: caret, selectionEnd: caret };
    }
    case "heading":
      return applyLinePrefix(source, selectionStart, selectionEnd, "## ");
    case "bulletList":
      return applyLinePrefix(source, selectionStart, selectionEnd, "- ");
    case "orderedList":
      return applyLinePrefix(source, selectionStart, selectionEnd, (i) => `${i + 1}. `);
    case "quote":
      return applyLinePrefix(source, selectionStart, selectionEnd, "> ");
  }
}

/** Image files of a drag/paste payload — the only kinds this editor ever
 *  claims. Everything else falls through to the browser default. */
function imageFilesOf(list: FileList | null | undefined): File[] {
  return [...(list ?? [])].filter((f) => f.type.startsWith("image/"));
}

/**
 * HkMarkdownEditor — the family's standard two-pane rich-text editor.
 * Left: the textarea (every toolbar action a pure string transform over
 * the current selection, refocused with a restored selection after each
 * action). Right: the live rendering of that source through
 * HkMarkdownRenderer. The right-hand segmented control (the family's
 * HkPillToggleGroup, single-choice) picks which panes show — the source
 * alone, both, or the rendering alone. Image drops/pastes are REPORTED
 * (one `imageDrop` event per file) and never embedded or uploaded: the
 * host owns the upload and inserts its own marker.
 *
 * Geometry: the root is `overflow: hidden` and every pane wrapper is a
 * `min-height: 0` flex item, so a host that bounds the root (a
 * `flex: 1` + `min-height: 0` chain, or an explicit height) gets two
 * panes that scroll INSIDE themselves under the house overlay rail — a
 * long rendering never grows the editor past its host. A host that
 * leaves it content-sized gets a 12rem floor and may grow with the
 * rendering.
 */
export default defineComponent({
  name: "HkMarkdownEditor",
  props: {
    modelValue: { type: String, default: "" },
    view: {
      type: String as () => HkMarkdownEditorView,
      default: "both",
      // A stale binding (the retired `view="split"`) warns in dev instead
      // of silently rendering no active pill.
      validator: isView,
    },
    placeholder: { type: String, default: "" },
    disabled: { type: Boolean, default: false },
    /** Toolbar actions row. The view segmented control always renders. */
    toolbar: { type: Boolean, default: true },
    /** Report drag-dropped and pasted images through `imageDrop`. */
    imageDrop: { type: Boolean, default: true },
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    "update:view": (_view: HkMarkdownEditorView) => true,
    imageDrop: (_file: File) => true,
  },
  setup(props, { emit }) {
    // The scroll scope captured ONCE at setup (null without a scope):
    // attaches re-fire from watcher callbacks, where inject has no
    // component instance to read — the captured value carries the scope
    // membership across every re-attach (useScrollScope 2026-12 slice).
    const scrollScope = useScrollScope();

    const { t } = useI18n();
    const textareaRef = ref<HTMLTextAreaElement | null>(null);
    const previewRef = ref<HTMLDivElement | null>(null);
    // Drag-over highlight state — an attribute so the SCSS owns the look
    // and tests can read it without a computed style engine.
    const dragging = ref(false);
    // The two panes' house scrollbars. The textarea keeps its native
    // scroll mechanics (a textarea cannot take an arbitrary wrapper); the
    // preview is its own scroll viewport. Both suppress the native bar in
    // the SCSS and ride the shared overlay chrome, whose tracks mount on
    // each pane's wrapper (the box that wraps exactly that viewport) —
    // the exact mount the master-detail rail uses.
    let inputRail: OverlayScrollbarHandle | null = null;
    let previewRail: OverlayScrollbarHandle | null = null;
    // One sync per ref, so each rail follows only its own element: the
    // source pane is mounted for the editor's whole life and its rail
    // attaches exactly once; the preview pane mounts while the rendering
    // shows, and its rail attaches then and retires when the pane goes.
    function syncInputRail(): void {
      inputRail?.detach();
      inputRail = null;
      const textarea = textareaRef.value;
      const inputHost = textarea?.parentElement;
      if (textarea && inputHost) {
        inputRail = attachOverlayScrollbars(textarea, { axis: "vertical", host: inputHost, scope: scrollScope });
      }
    }
    function syncPreviewRail(): void {
      previewRail?.detach();
      previewRail = null;
      // The preview's wrapper is its DOM parent by construction, which is
      // the overlay engine's default host.
      const preview = previewRef.value;
      if (preview?.parentElement) {
        previewRail = attachOverlayScrollbars(preview, { axis: "vertical", scope: scrollScope });
      }
    }
    watch(textareaRef, syncInputRail, { flush: "post" });
    watch(previewRef, syncPreviewRail, { flush: "post" });
    onBeforeUnmount(() => {
      inputRail?.detach();
      inputRail = null;
      previewRail?.detach();
      previewRail = null;
    });

    function onInput(e: Event): void {
      emit("update:modelValue", (e.target as HTMLTextAreaElement).value);
    }

    function runAction(key: string): void {
      if (props.disabled || props.view === "preview") return;
      if (!TOOLBAR.some((action) => action.id === key)) return;
      const id = key as ToolbarActionId;
      const ta = textareaRef.value;
      if (!ta) return;
      const edit = toolbarEdit(id, props.modelValue, ta.selectionStart, ta.selectionEnd);
      emit("update:modelValue", edit.text);
      // The textarea's value follows modelValue back down; the selection
      // is restored one patch later, after the new value has landed.
      void nextTick(() => {
        const el = textareaRef.value;
        if (!el) return;
        el.focus();
        el.setSelectionRange(edit.selectionStart, edit.selectionEnd);
      });
    }

    function onDragOver(e: DragEvent): void {
      if (!props.imageDrop || props.disabled) return;
      // During dragover the payload files are not readable yet — the
      // affordance keys off `types` when the environment provides it.
      const types = e.dataTransfer?.types;
      if (types && !Array.from(types).includes("Files")) return;
      e.preventDefault();
      dragging.value = true;
    }

    function onDragLeave(): void {
      dragging.value = false;
    }

    function onDrop(e: DragEvent): void {
      dragging.value = false;
      if (!props.imageDrop || props.disabled) return;
      const files = imageFilesOf(e.dataTransfer?.files);
      if (files.length === 0) return; // non-image drop: browser default
      e.preventDefault();
      for (const file of files) emit("imageDrop", file);
    }

    function onPaste(e: ClipboardEvent): void {
      if (!props.imageDrop || props.disabled) return;
      const files = imageFilesOf(e.clipboardData?.files);
      if (files.length === 0) return; // ordinary paste stays native
      e.preventDefault();
      for (const file of files) emit("imageDrop", file);
    }

    /** Single-choice pill host: the selected set holds exactly the one
     *  view and a toggle REPLACES it (HkPillToggleGroup is multi-select
     *  by contract — the family's idiom for a radio pill strip). */
    function switchView(view: string): void {
      if (props.disabled || props.view === view || !isView(view)) return;
      emit("update:view", view);
    }

    // Labels are computed so a locale switch relabels the strip and the
    // pills like every other string on the page (t reads the active
    // locale; a plain array built once would freeze the mount-time one).
    const viewOptions = computed(() =>
      VIEW_ORDER.map((view) => ({ value: view, label: viewLabel(t, view) })),
    );
    const actionOptions = computed(() =>
      TOOLBAR.map((action) => ({
        key: action.id,
        label: action.label(t),
        icon: h(action.icon, { size: 16, "aria-hidden": "true" }),
      })),
    );
    const selectedView = computed(() => new Set<string>([props.view]));

    return () => {
      return (
        <div class="hk-md-editor" data-view={props.view}>
          <div class="hk-md-editor-toolbar">
            {props.toolbar && (
              // The formatting actions need a source to act on: with the
              // source pane hidden (preview view) the strip reads inert.
              <HkIconButtonGroup
                class="hk-md-editor-actions"
                mode="buttons"
                variant="plain"
                size="sm"
                options={actionOptions.value}
                disabled={props.disabled || props.view === "preview"}
                onSelect={runAction}
              />
            )}
            <HkPillToggleGroup
              class="hk-md-editor-views"
              label={t("hikari::mdEditor.viewLabel", "View")}
              options={viewOptions.value}
              selected={selectedView.value}
              disabled={props.disabled}
              onToggle={switchView}
            />
          </div>
          <div class="hk-md-editor-body" data-view={props.view}>
            {/* The source pane stays MOUNTED and merely hides in preview
                view: unmounting the textarea would throw away its undo
                history, caret and scroll position on every round trip. The
                rendering is stateless, so the preview pane mounts only
                while it shows. */}
            <div
              class="hk-md-editor-input-pane"
              hidden={props.view === "preview" || undefined}
              data-dragging={dragging.value || undefined}
              onDragover={onDragOver}
              onDragleave={onDragLeave}
              onDrop={onDrop}
            >
              <textarea
                ref={textareaRef}
                class="hk-md-editor-input"
                value={props.modelValue}
                placeholder={props.placeholder}
                disabled={props.disabled}
                aria-label={t("hikari::mdEditor.editorAriaLabel", "Message body")}
                onInput={onInput}
                onPaste={onPaste}
              />
            </div>
            {props.view !== "text" && (
              <div class="hk-md-editor-preview-pane">
                <div
                  ref={previewRef}
                  class="hk-md-editor-preview"
                  role="region"
                  aria-label={t("hikari::mdEditor.previewLabel", "Preview")}
                >
                  <HkMarkdownRenderer content={props.modelValue} />
                </div>
              </div>
            )}
          </div>
        </div>
      );
    };
  },
});
