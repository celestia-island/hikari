// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.

import { computed, defineComponent } from "vue";

import HIconButton from "./HkIconButton";
import { highlight, useHighlight } from "../composables/useHighlight";
import { useI18n } from "../i18n/context";
import { useClipboardWithToast } from "../runtime/useClipboard";
import { useToast } from "../runtime/useToast";
import "./HkCodeHighlight.scss";

/** The six syntax palettes, spelled as the `data-palette` values the Rust
 *  half publishes (`CodePalette::data_attr`): `tokyonight` / `catppuccin` /
 *  `gruvbox` / `nord` / `onedark` / `github-light`. */
export type HkCodeHighlightPalette =
  | "tokyonight"
  | "catppuccin"
  | "gruvbox"
  | "nord"
  | "onedark"
  | "github-light";

/** The icon-button steps the copy control accepts — the family ladder
 *  (`HkIconButton`'s own `size` union), so a card beside 32px corner
 *  controls can pass 32 and read as one row. */
export type HkCodeHighlightIconSize = 16 | 24 | 28 | 32 | 36 | 40;

/**
 * HkCodeHighlight — the Vue half of the code card pair.
 *
 * The Rust `CodeHighlight` (packages/components/src/production/code_highlight.rs)
 * and this component are ONE card rendered twice: the same root class, the
 * same header/left+right clusters, the same gutter and `pre > code` body, the
 * same six `data-palette` token sets — both ride the single canonical sheet
 * `HkCodeHighlight.scss` (the crate compiles its vendored mirror).
 *
 * The props stand beside the Rust struct field for field, defaults included.
 */
export default defineComponent({
  name: "HkCodeHighlight",
  props: {
    /** Language token: the header's left-slot label (uppercased by the
     *  sheet) AND the `language-<lang>` class on the code element, which is
     *  the integration point for an external highlighter. Ignored as a
     *  label while `label` is set. */
    language: { type: String, default: "" },
    /** Custom header label, replacing the language token (a filename, a
     *  step name, a human-readable language). Rust's `Option<String>`. */
    label: { type: String, default: undefined },
    /** The source text. Used as the copy payload even when `codeHtml`
     *  supplies the rendered body. */
    code: { type: String, default: "" },
    /** ALREADY-HIGHLIGHTED markup, which wins over `code` — a host with its
     *  own highlighter keeps its token spans. TRUSTED markup only: it is
     *  injected as HTML, exactly like the Rust half's `dangerous_inner_html`.
     *  Pass markup you produced, never user input. */
    codeHtml: { type: String, default: undefined },
    /** Render the line-number gutter beside the code. Rust's
     *  `#[default(true)]`. */
    lineNumbers: { type: Boolean, default: true },
    /** Render the card's own header. `false` closes the WHOLE header — the
     *  slots and the copy control are header-scoped and go with it. */
    showHeader: { type: Boolean, default: true },
    /** Standalone cards keep their border/radius/shadow; an embedded pane
     *  passes `false` so the outer card owns the only frame. Lands on the
     *  root as `data-framed`. */
    framed: { type: Boolean, default: true },
    /** Render the copy control in the header's right cluster. */
    copyable: { type: Boolean, default: true },
    /** Render the copy control as the family's ghost `HkIconButton` instead
     *  of the text button. Rust's `#[default(false)]`. */
    copyAsIcon: { type: Boolean, default: false },
    /** Icon-button step for the `copyAsIcon` face. No effect while
     *  `copyAsIcon` is `false`. */
    copyIconSize: { type: Number, default: 28 },
    /** Syntax palette: selects the `data-palette` value, and with it one of
     *  the six card-scoped token sets the sheet publishes — `tokyonight`
     *  (the default), `catppuccin`, `gruvbox`, `nord`, `onedark`,
     *  `github-light`. Typed as `string` so the prop declaration needs no
     *  cast; `HkCodeHighlightPalette` is the exported union to write against. */
    palette: { type: String, default: "tokyonight" },
    /** Caps the content box with an inline `max-height` (the value is written
     *  verbatim) so a long file scrolls inside a dialog; the box's own
     *  `overflow-y: auto` and the hidden native bar come from the sheet. */
    maxHeight: { type: String, default: undefined },
    /** Soft-wrap long lines instead of scrolling horizontally. The first
     *  consumer renders one-line install commands hundreds of characters
     *  long, where the column's right edge clips the instruction (the sheet
     *  hides the platform bar, the scrolling stays). Lands on the root as
     *  the `hk-code-highlight-wrap` modifier class. */
    wrap: { type: Boolean, default: false },
    /** Extra class, appended after the card classes on the root. */
    class: { type: String, default: "" },
    /** Inline style written onto the ROOT, the family's convention. */
    style: { type: String, default: "" },
  },
  setup(props, { slots }) {
    const { t } = useI18n();
    const { version } = useHighlight();
    const clipboard = useClipboardWithToast(useToast());

    /** The icon step as the union `HkIconButton` takes. Narrowing through
     *  the ladder table instead of a cast keeps the prop declaration clean and
     *  gives an unknown step the family default (28) at runtime, the same
     *  fallback the Rust enum has. */
    const iconSize = computed<HkCodeHighlightIconSize>(() => {
      const ladder = [16, 24, 28, 32, 36, 40] as const;
      return ladder.find((step) => step === props.copyIconSize) ?? 28;
    });

    /** The header label: `label` wins over the raw token on both halves. */
    const labelText = computed(() => props.label ?? props.language);

    /** Rust's `str::lines()` counts a trailing newline as the end of the
     *  last line rather than as one more empty line, so the gutter cells
     *  agree line for line. */
    const lineCount = computed(() => {
      if (props.code === "") return 0;
      const rows = props.code.split(/\r?\n/);
      if (rows.length > 1 && rows[rows.length - 1] === "") rows.pop();
      return rows.length;
    });

    const gutter = computed(() =>
      Array.from({ length: lineCount.value }, (_unused, index) => index + 1),
    );

    /** The content box's own cap. `style` belongs to the ROOT (where a Vue
     *  host expects a component's style), so it is not folded in here: the
     *  Rust render composes `max_height` and `style` into one attribute on
     *  this box instead — one of the halves' divergences, recorded in the PR
     *  body rather than left silent. */
    const contentStyle = computed(() =>
      props.maxHeight ? `max-height: ${props.maxHeight};` : undefined,
    );

    /** The rendered body. Already-highlighted markup wins; otherwise the
     *  source goes through the package's shared highlighter, which returns
     *  ESCAPED text until its wasm artifact loads (never raw input). Without
     *  a language the source is a text node, so plain text needs no HTML
     *  door at all. */
    const bodyHtml = computed(() => {
      if (props.codeHtml !== undefined) return props.codeHtml;
      if (!props.language) return null;
      // Establish the lazy-load dependency: `version` bumps when the artifact
      // resolves, and this computed re-runs so colour replaces plaintext.
      void version.value;
      return highlight(props.code, props.language);
    });

    const iconCopyLabel = computed(() =>
      t("hikari::clipboard.clickToCopy", "Click to copy"),
    );
    const textCopyLabel = computed(() => t("hikari::protocol.copy", "Copy"));

    /** The shared clipboard-with-toast path: the write and the result toast
     *  are the family's, not this card's own. The control's face stays
     *  constant (no "Copied" flip, no reset timer), the same contract the
     *  Rust half documents. */
    function copyCode(): void {
      void clipboard.copy(props.code);
    }

    return () => {
      const classes = ["hk-code-highlight"];
      if (props.wrap) classes.push("hk-code-highlight-wrap");
      if (props.class) classes.push(props.class);

      const copyControl = !props.copyable ? null : props.copyAsIcon ? (
        <HIconButton
          variant="ghost"
          size={iconSize.value}
          icon="Copy"
          aria-label={iconCopyLabel.value}
          // `title` is an attribute, not a prop of HkIconButton (which spreads
          // its attrs onto the button) — the same spread idiom HkToast uses.
          {...{ title: iconCopyLabel.value }}
          onClick={copyCode}
        />
      ) : (
        <button
          class="hk-code-highlight-copy"
          type="button"
          aria-label={textCopyLabel.value}
          title={textCopyLabel.value}
          onClick={copyCode}
        >
          {textCopyLabel.value}
        </button>
      );

      const html = bodyHtml.value;

      return (
        <div
          class={classes}
          data-palette={props.palette}
          data-framed={props.framed ? "true" : "false"}
          style={props.style}
        >
          {props.showHeader ? (
            <div class="hk-code-highlight-header">
              {/* LEFT cluster: the label (or the language token) plus any
                  extra marks the host docked after it. */}
              <div class="hk-code-highlight-language hk-code-highlight-label">
                {labelText.value}
                {slots.labelExtra?.()}
              </div>
              {/* RIGHT cluster: host actions first, then this card's own
                  copy control — the card's control sits closest to the
                  corner. */}
              <div class="hk-code-highlight-actions">
                {slots.actions?.()}
                {copyControl}
              </div>
            </div>
          ) : null}
          <div class="hk-code-highlight-content" style={contentStyle.value}>
            {props.lineNumbers ? (
              <div class="hk-code-highlight-line-numbers">
                {gutter.value.map((number) => (
                  <div class="hk-code-highlight-line-number">{number}</div>
                ))}
              </div>
            ) : null}
            <pre class="hk-code-highlight-code">
              {html !== null ? (
                <code class={`language-${props.language}`} v-html={html} />
              ) : (
                <code class={`language-${props.language}`}>{props.code}</code>
              )}
            </pre>
          </div>
        </div>
      );
    };
  },
});
