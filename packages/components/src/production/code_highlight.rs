// packages/components/src/production/code_highlight.rs
// Code highlighting component
//
// NOTE: This component provides a styled code display with line numbers
// and copy functionality. The `language-{lang}` class is added to the code
// element for integration with external syntax highlighters like Prism.js
// or highlight.js. For built-in Rust-based highlighting, consider
// integrating with syntect.
//
// COPY FEEDBACK (user direction 2026-11-11): the copy button's face is
// CONSTANT — it never flips to "Copied"/check. The REAL write result is
// pushed into the crate's own toast store (`feedback::toast` — hosts
// rendering the family ToastComponent see it; without one the click is
// silent, the same contract the Vue HkErrorLanding declares).

use hikari_i18n::t;
use hikari_palette::classes::{ClassesBuilder, CodeHighlightClass};
#[cfg(all(target_arch = "wasm32", target_os = "unknown"))]
use wasm_bindgen::prelude::*;

use crate::basic::{IconButton, IconButtonProps, IconButtonSize, IconButtonVariant};
#[cfg(all(target_arch = "wasm32", target_os = "unknown"))]
use crate::feedback::toast::use_toast;
use crate::prelude::*;
use crate::styled::StyledComponent;

// Helper function to copy text to clipboard (WASM only). The second
// parameter receives the REAL write result: the async-clipboard promise
// resolves true/false, the execCommand fallback resolves with
// `execCommand`'s own return — so the Rust side can push an HONEST
// toast instead of claiming success for a rejected write.
#[cfg(all(target_arch = "wasm32", target_os = "unknown"))]
#[wasm_bindgen(inline_js = r#"
export function copyToClipboard(text, onResult) {
    const finish = (success) => {
        if (typeof onResult === 'function') onResult(Boolean(success));
    };
    if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(() => finish(true)).catch(() => finish(false));
    } else {
        // Fallback to execCommand
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'absolute';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        const success = document.execCommand('copy');
        document.body.removeChild(textarea);
        finish(success);
        return Promise.resolve(success);
    }
}
"#)]
#[allow(unsafe_code)]
unsafe extern "C" {
    fn copyToClipboard(text: &str, on_result: &js_sys::Function);
}

#[cfg(all(target_arch = "wasm32", target_os = "unknown"))]
fn copy_to_clipboard(text: &str, on_result: impl FnOnce(bool) + 'static) {
    // Same idiom `platform::set_timeout` uses: hand the JS side a
    // one-shot closure. `once_into_js` releases it to the JS GC, which
    // owns it until the promise settles and calls it.
    let callback = wasm_bindgen::closure::Closure::once_into_js(on_result);
    let callback = js_sys::Function::from(callback);
    copyToClipboard(text, &callback);
}

pub struct CodeHighlightComponent;

/// NOTE ON THEMING: this Rust/WASM component ships self-contained palettes
/// as deliberate content — each `data-palette` selects a full, explicit
/// token set, and the card's own sheet defines the default (TokyoNight)
/// set on the card root, so a host gets readable tokens without a theme
/// provider. Every rule in that sheet is scoped under `.hk-code-highlight`:
/// nothing here reaches the document when no card renders. A host that
/// highlights through its own theme can still style its own
/// `.language-*` classes on top; the card never paints outside its own
/// subtree. (The Vue-side fenced-code path is a different component —
/// `HkMarkdownRenderer`, which highlights through a host-provided global
/// `hljs`; it shares no palette vocabulary with this card.)
/// Selectable syntax highlighting palettes inspired by popular Neovim colorschemes.
/// Each palette defines CSS variables for syntax token colors.
#[derive(Debug, Clone, PartialEq, Default)]
pub enum CodePalette {
    /// TokyoNight — deep blues, muted purples. Good default for dark themes.
    #[default]
    TokyoNight,
    /// Catppuccin Mocha — warm pastels on a dark base.
    Catppuccin,
    /// Gruvbox — retro groove, earthy oranges and greens.
    Gruvbox,
    /// Nord — arctic, north-bluish color palette.
    Nord,
    /// One Dark (Atom) — balanced, high-contrast.
    OneDark,
    /// GitHub Light — clean, light background.
    GithubLight,
}

impl CodePalette {
    /// The `data-palette` attribute value used to select the CSS variable set.
    pub fn data_attr(&self) -> &'static str {
        match self {
            Self::TokyoNight => "tokyonight",
            Self::Catppuccin => "catppuccin",
            Self::Gruvbox => "gruvbox",
            Self::Nord => "nord",
            Self::OneDark => "onedark",
            Self::GithubLight => "github-light",
        }
    }

    /// CSS variable definitions for this palette. Emitted as a block scoped to
    /// the card root: `.hk-code-highlight[data-palette="<attr>"]`. Never a
    /// document-wide `:root` declaration — this sheet is compiled into every
    /// `register_all()` host's bundle, and a card that is not rendered must not
    /// change the host's custom properties.
    pub fn css_vars(&self) -> &'static str {
        match self {
            // TokyoNight
            Self::TokyoNight => {
                r#"
.hk-code-highlight[data-palette="tokyonight"]{
--code-syntax-comment:#565f89;--code-syntax-string:#9ece6a;--code-syntax-keyword:#bb9af7;
--code-syntax-function:#7aa2f7;--code-syntax-type:#2ac3de;--code-syntax-constant:#ff9e64;
--code-syntax-operator:#89ddff;--code-syntax-punctuation:#c0caf5;--code-syntax-tag:#f7768e;
--code-syntax-attribute:#bb9af7;--code-syntax-number:#ff9e64;--code-syntax-regexp:#b4f9f8;
}"#
            }
            // Catppuccin Mocha
            Self::Catppuccin => {
                r#"
.hk-code-highlight[data-palette="catppuccin"]{
--code-syntax-comment:#6c7086;--code-syntax-string:#a6e3a1;--code-syntax-keyword:#cba6f7;
--code-syntax-function:#89b4fa;--code-syntax-type:#89dceb;--code-syntax-constant:#fab387;
--code-syntax-operator:#94e2d5;--code-syntax-punctuation:#cdd6f4;--code-syntax-tag:#f38ba8;
--code-syntax-attribute:#cba6f7;--code-syntax-number:#fab387;--code-syntax-regexp:#f5c2e7;
}"#
            }
            // Gruvbox
            Self::Gruvbox => {
                r#"
.hk-code-highlight[data-palette="gruvbox"]{
--code-syntax-comment:#928374;--code-syntax-string:#b8bb26;--code-syntax-keyword:#d3869b;
--code-syntax-function:#fabd2f;--code-syntax-type:#83a598;--code-syntax-constant:#fe8019;
--code-syntax-operator:#8ec07c;--code-syntax-punctuation:#ebdbb2;--code-syntax-tag:#fb4934;
--code-syntax-attribute:#d3869b;--code-syntax-number:#d3869b;--code-syntax-regexp:#fe8019;
}"#
            }
            // Nord
            Self::Nord => {
                r#"
.hk-code-highlight[data-palette="nord"]{
--code-syntax-comment:#616e88;--code-syntax-string:#a3be8c;--code-syntax-keyword:#81a1c1;
--code-syntax-function:#88c0d0;--code-syntax-type:#8fbcbb;--code-syntax-constant:#d08770;
--code-syntax-operator:#81a1c1;--code-syntax-punctuation:#e5e9f0;--code-syntax-tag:#bf616a;
--code-syntax-attribute:#b48ead;--code-syntax-number:#b48ead;--code-syntax-regexp:#ebcb8b;
}"#
            }
            // One Dark
            Self::OneDark => {
                r#"
.hk-code-highlight[data-palette="onedark"]{
--code-syntax-comment:#7f848e;--code-syntax-string:#98c379;--code-syntax-keyword:#c678dd;
--code-syntax-function:#61afef;--code-syntax-type:#56b6c2;--code-syntax-constant:#d19a66;
--code-syntax-operator:#56b6c2;--code-syntax-punctuation:#abb2bf;--code-syntax-tag:#e06c75;
--code-syntax-attribute:#d19a66;--code-syntax-number:#d19a66;--code-syntax-regexp:#98c379;
}"#
            }
            // GitHub Light
            Self::GithubLight => {
                r#"
.hk-code-highlight[data-palette="github-light"]{
--code-syntax-comment:#6a737d;--code-syntax-string:#032f62;--code-syntax-keyword:#d73a49;
--code-syntax-function:#6f42c1;--code-syntax-type:#22863a;--code-syntax-constant:#005cc5;
--code-syntax-operator:#d73a49;--code-syntax-punctuation:#24292e;--code-syntax-tag:#22863a;
--code-syntax-attribute:#6f42c1;--code-syntax-number:#005cc5;--code-syntax-regexp:#032f62;
}"#
            }
        }
    }
}

#[define_props]
pub struct CodeHighlightProps {
    /// Language token shown in the header's LEFT slot (also the
    /// `language-<lang>` class the highlighter keys off). Ignored when
    /// [`Self::label`] is set.
    #[default("".to_string())]
    pub language: String,

    /// Custom header label, replacing the uppercased language token
    /// (`CardHeaders`/`SectionCard` precedent: a `title` that wins over the
    /// derived value). Hosts use it for a filename, a step name or a
    /// human-readable language — anything but the raw token.
    pub label: Option<String>,

    /// Extra marks rendered AFTER the label in the header's left cluster
    /// (badges, `<kbd>` hints, a copy-of filename chip). The Vue twin is a
    /// named slot; Rust hosts pass elements.
    pub label_extra: Option<Element>,

    /// Host controls rendered in the header's RIGHT cluster, BEFORE the
    /// copy button — the family's other header action docks (`PageHeader`,
    /// `SectionCard`, `TitleBar` all take an `actions` element this way).
    /// A "Preview/Source" toggle, a language picker or a "run" button lives
    /// here instead of forcing the host to re-implement the whole card.
    pub actions: Option<Element>,

    #[default("".to_string())]
    pub code: String,

    /// ALREADY-HIGHLIGHTED source markup, which wins over [`Self::code`] —
    /// the card never discards a host's token spans.
    ///
    /// A host that highlights on the SERVER (lagrange's docs renderer owns a
    /// syntect pipeline) cannot hand this card plain text — doing so would
    /// throw the spans away. The card's job is the chrome (header slots,
    /// gutter, copy control); the token markup belongs to whoever can
    /// highlight. Trusted markup only: it is injected as HTML.
    /// MUT:code-html-wins — preferring `code` renders the raw source and
    /// loses every token span; `pre_highlighted_markup_wins_over_plain_text`
    /// in `tests/codeblock_ssr_test.rs` reds on both span assertions.
    pub code_html: Option<String>,

    #[default(true)]
    pub line_numbers: bool,

    /// Render the card's own header. Hosts that already provide the language
    /// label, pane switch and copy action turn this off instead of hiding a
    /// duplicate header with local CSS. `false` closes the WHOLE header:
    /// `actions` and the copy control are header-scoped and are omitted too,
    /// so the outer card must render every action it still needs.
    #[default(true)]
    pub show_header: bool,

    /// Standalone cards keep their border/radius/shadow. Embedded panes pass
    /// false so the outer card owns the only frame.
    #[default(true)]
    pub framed: bool,

    #[default(true)]
    pub copyable: bool,

    /// Render the copy control as an `IconButton` (the family's standard
    /// icon button) instead of the text button. Hosts embedding the card in
    /// dense chrome want the compact form; the text form stays the default
    /// because it is the one that reads as "Copy" without an icon
    /// vocabulary.
    #[default(false)]
    pub copy_as_icon: bool,

    /// Icon size for the [`Self::copy_as_icon`] face. The compact 28px form
    /// is the component default; a host whose code cards sit beside headers
    /// whose action rows render 32px controls (the docs code cards next to
    /// the diagram cards' 32px ghost buttons — measured 2026-12-06, a 4px
    /// mismatch between two adjacent cards' corner controls) passes
    /// [`IconButtonSize::S32`] so the corner controls read as one family.
    /// No effect while [`Self::copy_as_icon`] is `false`.
    #[default(IconButtonSize::S28)]
    pub copy_icon_size: IconButtonSize,

    /// Syntax highlighting palette. See [`CodePalette`].
    #[default(CodePalette::TokyoNight)]
    pub palette: CodePalette,

    pub max_height: Option<String>,

    #[default("".to_string())]
    pub class: String,

    #[default("".to_string())]
    pub style: String,
}

#[component]
pub fn CodeHighlight(props: CodeHighlightProps) -> Element {
    let lines: Vec<&str> = props.code.lines().collect();
    let line_count = lines.len();

    let container_classes = ClassesBuilder::new()
        .add(CodeHighlightClass::Container)
        .add_raw(&props.class)
        .build();

    let header_classes = ClassesBuilder::new()
        .add(CodeHighlightClass::Header)
        .build();

    let language_classes = ClassesBuilder::new()
        .add(CodeHighlightClass::Language)
        .build();
    // The header's left cluster carries its own hook so a host-supplied
    // label can be styled without touching the language token's rule (the
    // language class stays on the same element for compatibility).
    let label_classes = format!("{language_classes} hk-code-highlight-label");
    let actions_classes = "hk-code-highlight-actions".to_string();

    let copy_classes = ClassesBuilder::new()
        .add(CodeHighlightClass::CopyButton)
        .build();

    let code_classes = ClassesBuilder::new().add(CodeHighlightClass::Code).build();

    let line_classes = ClassesBuilder::new()
        .add(CodeHighlightClass::LineNumbers)
        .build();

    let content_classes = ClassesBuilder::new()
        .add(CodeHighlightClass::Content)
        .build();

    let max_height_style = if let Some(ref height) = props.max_height {
        format!("max-height: {}; overflow-y: auto; {}", height, props.style)
    } else {
        props.style.clone()
    };

    let code_for_copy = props.code.clone();
    // NOT `code`: the rsx macro reads a BARE identifier child as an ATTRIBUTE,
    // so a variable sharing the element's tag name rendered
    // `<code code="…"></code>` — an empty element with the whole source in an
    // attribute. That is the SSR defect consumers hit (lagrange hand-wrote
    // this markup to avoid it). A distinct name plus an explicit text node
    // keeps the source where it belongs.
    let code_text = props.code.clone();
    // Pre-highlighted markup wins: a host with its own highlighter keeps its
    // spans instead of losing them to this card's plain-text path.
    let code_html = props.code_html.clone();
    let language = props.language.clone();

    // The copy control's face is CONSTANT (user direction 2026-11-11: a
    // copy control's text never flips to "Copied"). The click pushes the
    // REAL write result into the crate's own toast store (see
    // `feedback::toast`) — hosts rendering the family ToastComponent see
    // it; hosts without one hear nothing, the same contract the Vue
    // HkErrorLanding declares. No copied signal, no flipped classes, no
    // reset timer.

    let button_text = t("components.hk.code.copy", "Copy");
    // `label` wins over the raw language token; uppercased like the token
    // (the sheet's `text-transform` is what actually renders it that way,
    // this keeps the text node honest for copy/inspection).
    let label_text = props.label.clone().unwrap_or_else(|| language.clone());

    let language_class = format!("language-{}", language);
    let framed_attr = if props.framed { "true" } else { "false" };

    // Pre-compute line number elements outside rsx! using VElement builder
    let line_number_nodes: Vec<VNode> = (1..=line_count)
        .map(|i| {
            VNode::Element(Box::new(
                VElement::new("div")
                    .class("hk-code-highlight-line-number")
                    .child(VNode::Text(VText::new(&i.to_string()))),
            ))
        })
        .collect();

    // The copy control is a COMPONENT (the family's IconButton) or a text
    // button, chosen here rather than inside `rsx!` — the macro takes
    // component calls as interpolated elements, not as inline blocks.
    let copy_control: Option<Element> = if !props.copyable {
        None
    } else if props.copy_as_icon {
        let label = button_text.clone();
        let code_for_icon_copy = code_for_copy.clone();
        Some(IconButton(IconButtonProps {
            icon: Some(MdiIcon::ContentCopy),
            variant: IconButtonVariant::Ghost,
            size: props.copy_icon_size,
            aria_label: Some(label.clone()),
            title: Some(label),
            onclick: Some(event_handler(move |_event: MouseEvent| {
                #[cfg(all(target_arch = "wasm32", target_os = "unknown"))]
                {
                    let code_for_copy = code_for_icon_copy.clone();
                    copy_to_clipboard(&code_for_copy, move |ok: bool| {
                        let store = use_toast();
                        if ok {
                            store.success(&t("components.hk.code.copyOk", "Copied"));
                        } else {
                            store.error(&t("components.hk.code.copyFailed", "Copy failed"));
                        }
                    });
                }
                #[cfg(not(all(target_arch = "wasm32", target_os = "unknown")))]
                {
                    let _ = &code_for_icon_copy;
                }
            })),
            ..Default::default()
        }))
    } else {
        let label = button_text.clone();
        let code_for_text_copy = code_for_copy.clone();
        Some(rsx! {
            button {
                class: copy_classes.clone(),
                "aria-label": label.clone(),
                "title": label.clone(),
                onclick: move |_| {
                    #[cfg(all(target_arch = "wasm32", target_os = "unknown"))]
                    {
                        // The REAL write result lands in the callback (the
                        // promise settles after this handler returns); the
                        // button itself never mutates.
                        let code_for_copy = code_for_text_copy.clone();
                        copy_to_clipboard(&code_for_copy, move |ok| {
                            let store = use_toast();
                            if ok {
                                store.success(&t("components.hk.code.copyOk", "Copied"));
                            } else {
                                store.error(&t("components.hk.code.copyFailed", "Copy failed"));
                            }
                        });
                    }
                    #[cfg(not(all(target_arch = "wasm32", target_os = "unknown")))]
                    {
                        // Server renders never fire clicks; keep the branch
                        // an explicit no-op.
                        let _ = code_for_text_copy;
                    }
                },
                {label}
            }
        })
    };

    rsx! {
        div {
            class: container_classes,
            "data-palette": props.palette.data_attr(),
            "data-framed": framed_attr,

            if props.show_header {
                div {
                    class: header_classes,

                    // LEFT cluster: the host's label (or the language token)
                    // plus any extra marks it docked there.
                    div {
                        class: label_classes,
                        {label_text.clone()}
                        if let Some(extra) = &props.label_extra {
                            {extra.clone()}
                        }
                    }

                    // RIGHT cluster: host actions first, then this card's own
                    // copy control — the family's header-action order (the
                    // card's own control sits closest to the corner).
                    div {
                        class: actions_classes,
                        if let Some(actions) = &props.actions {
                            {actions.clone()}
                        }
                        if let Some(copy_control) = &copy_control {
                            {copy_control.clone()}
                        }
                    }
                }
            }

            div {
                class: content_classes,
                style: max_height_style,

                if props.line_numbers {
                    div {
                        class: line_classes,
                        ..line_number_nodes
                    }
                }

                pre {
                    class: code_classes,
                    code {
                        class: language_class.clone(),
                        if let Some(html) = &code_html {
                            {VNode::Element(Box::new(VElement::new("span").dangerous_inner_html(html)))}
                        } else {
                            {code_text.clone()}
                        }
                    }
                }
            }
        }
    }
}

impl StyledComponent for CodeHighlightComponent {
    fn styles() -> &'static str {
        r#"
.hk-code-highlight {
    background-color: var(--hi-color-bg-container, #ffffff);
    border: 1px solid var(--hi-color-border, #e2e8f0);
    border-radius: var(--radius-md, 8px);
    overflow: hidden;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.hk-code-highlight[data-framed="false"] {
    border: 0;
    border-radius: 0;
    box-shadow: none;
}

.hk-code-highlight-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.75rem 1rem;
    background-color: var(--hi-color-bg-elevated, #f6f8fa);
    border-bottom: 1px solid var(--hi-color-border, #e2e8f0);
}

.hk-code-highlight-language {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--hi-color-primary, #3b82f6);
    text-transform: uppercase;
    letter-spacing: 0.05em;
}

.hk-code-highlight-copy {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.375rem;
    padding: 0.375rem 0.75rem;
    font-size: 0.75rem;
    background-color: transparent;
    border: 1px solid var(--hi-color-border, #e2e8f0);
    border-radius: var(--radius-sm, 4px);
    color: var(--hi-color-text-secondary, #64748b);
    cursor: pointer;
    transition: all 0.2s ease;
}

.hk-code-highlight-copy svg {
    display: block;
}

.hk-code-highlight-copy:hover {
    background-color: var(--hi-color-primary, #3b82f6);
    color: var(--hi-color-text-on-solid, #ffffff);
    border-color: var(--hi-color-primary, #3b82f6);
    box-shadow: 0 0 8px var(--hi-color-primary-glow, rgba(127, 127, 127, 0.35));
}

/* Header slots (2026-11-28): the RIGHT cluster holds host actions plus this
   card's own copy control, in that order — so the card's control sits
   closest to the corner, the family's header-action convention. The LEFT
   cluster takes a host label plus any extra marks. */
.hk-code-highlight-actions {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    flex-shrink: 0;
}

.hk-code-highlight-label {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.hk-code-highlight-content {
    display: flex;
    background-color: var(--hi-color-bg-container, #ffffff);
}

.hk-code-highlight-line-numbers {
    flex-shrink: 0;
    padding: 1rem 0.5rem;
    background-color: var(--hi-color-bg-elevated, #f6f8fa);
    border-right: 1px solid var(--hi-color-border, #e2e8f0);
    text-align: right;
    user-select: none;
}

.hk-code-highlight-line-number {
    font-family: ui-monospace, 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', monospace;
    font-size: 0.875rem;
    line-height: 1.6;
    color: var(--hi-color-text-tertiary, #94a3b8);
}

/* margin: 0 — the UA `pre { margin-block: 1em }` otherwise pushes the code
   column half a line below the line-number gutter in the flex row.
   font metrics must also be pinned here, not only on `code`: the pre's own
   strut (inherited family/size/line-height, e.g. body sans at 1.65) both
   stretches every line box and shifts its baseline, drifting code away
   from the gutter numbers. */
.hk-code-highlight-code {
    flex: 1;
    margin: 0;
    padding: 1rem;
    overflow-x: auto;
    background-color: transparent;
    border: none;
    font-family: ui-monospace, 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', monospace;
    font-size: 0.875rem;
    line-height: 1.6;
}

.hk-code-highlight-code code {
    font-family: ui-monospace, 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', monospace;
    font-size: 0.875rem;
    line-height: 1.6;
    color: var(--hi-color-text-primary, #1f2328);
}

/* Syntax highlighting — palette-driven CSS variables.
   Each palette (TokyoNight, Catppuccin, Gruvbox, Nord, OneDark, GitHub Light)
   defines its own set of --code-syntax-* variables via [data-palette="..."].
   A host can override any variable or add a palette in its site CSS, but the
   override must TARGET THE CARD (e.g. `.hk-code-highlight { --code-syntax-keyword: … }`
   or `.hk-code-highlight[data-palette="my-set"] { … }`): the card root declares
   these properties itself, so an ancestor-level declaration no longer reaches
   it — the element's own declaration beats inheritance. */

/* Default palette: TokyoNight, defined ON the card root so a host that
   never renders a card gains no document-wide custom properties. */
.hk-code-highlight {
--code-syntax-comment:#565f89;--code-syntax-string:#9ece6a;--code-syntax-keyword:#bb9af7;
--code-syntax-function:#7aa2f7;--code-syntax-type:#2ac3de;--code-syntax-constant:#ff9e64;
--code-syntax-operator:#89ddff;--code-syntax-punctuation:#c0caf5;--code-syntax-tag:#f7768e;
--code-syntax-attribute:#bb9af7;--code-syntax-number:#ff9e64;--code-syntax-regexp:#b4f9f8;
}

/* Palette definitions */
.hk-code-highlight[data-palette="tokyonight"]{
--code-syntax-comment:#565f89;--code-syntax-string:#9ece6a;--code-syntax-keyword:#bb9af7;
--code-syntax-function:#7aa2f7;--code-syntax-type:#2ac3de;--code-syntax-constant:#ff9e64;
--code-syntax-operator:#89ddff;--code-syntax-punctuation:#c0caf5;--code-syntax-tag:#f7768e;
--code-syntax-attribute:#bb9af7;--code-syntax-number:#ff9e64;--code-syntax-regexp:#b4f9f8;
}
.hk-code-highlight[data-palette="catppuccin"]{
--code-syntax-comment:#6c7086;--code-syntax-string:#a6e3a1;--code-syntax-keyword:#cba6f7;
--code-syntax-function:#89b4fa;--code-syntax-type:#89dceb;--code-syntax-constant:#fab387;
--code-syntax-operator:#94e2d5;--code-syntax-punctuation:#cdd6f4;--code-syntax-tag:#f38ba8;
--code-syntax-attribute:#cba6f7;--code-syntax-number:#fab387;--code-syntax-regexp:#f5c2e7;
}
.hk-code-highlight[data-palette="gruvbox"]{
--code-syntax-comment:#928374;--code-syntax-string:#b8bb26;--code-syntax-keyword:#d3869b;
--code-syntax-function:#fabd2f;--code-syntax-type:#83a598;--code-syntax-constant:#fe8019;
--code-syntax-operator:#8ec07c;--code-syntax-punctuation:#ebdbb2;--code-syntax-tag:#fb4934;
--code-syntax-attribute:#d3869b;--code-syntax-number:#d3869b;--code-syntax-regexp:#fe8019;
}
.hk-code-highlight[data-palette="nord"]{
--code-syntax-comment:#616e88;--code-syntax-string:#a3be8c;--code-syntax-keyword:#81a1c1;
--code-syntax-function:#88c0d0;--code-syntax-type:#8fbcbb;--code-syntax-constant:#d08770;
--code-syntax-operator:#81a1c1;--code-syntax-punctuation:#e5e9f0;--code-syntax-tag:#bf616a;
--code-syntax-attribute:#b48ead;--code-syntax-number:#b48ead;--code-syntax-regexp:#ebcb8b;
}
.hk-code-highlight[data-palette="onedark"]{
--code-syntax-comment:#7f848e;--code-syntax-string:#98c379;--code-syntax-keyword:#c678dd;
--code-syntax-function:#61afef;--code-syntax-type:#56b6c2;--code-syntax-constant:#d19a66;
--code-syntax-operator:#56b6c2;--code-syntax-punctuation:#abb2bf;--code-syntax-tag:#e06c75;
--code-syntax-attribute:#d19a66;--code-syntax-number:#d19a66;--code-syntax-regexp:#98c379;
}
.hk-code-highlight[data-palette="github-light"]{
--code-syntax-comment:#6a737d;--code-syntax-string:#032f62;--code-syntax-keyword:#d73a49;
--code-syntax-function:#6f42c1;--code-syntax-type:#22863a;--code-syntax-constant:#005cc5;
--code-syntax-operator:#d73a49;--code-syntax-punctuation:#24292e;--code-syntax-tag:#22863a;
--code-syntax-attribute:#6f42c1;--code-syntax-number:#005cc5;--code-syntax-regexp:#032f62;
}

/* Syntax token → CSS variable mapping.
   Works with both Prism.js (.token-*) and syntect (.comment, .keyword, etc.)
   token class names.

   EVERY selector is scoped under the card root. Both vocabularies use BARE
   class names (.comment, .string, .keyword, .label, .tag, .number, ...), and
   this sheet is compiled into the registry bundle of any host that calls
   register_all()/register_available(). Unscoped, those rules would paint the
   host's own document — every .label and .tag on the page would take the
   card's token colour. Scoping keeps the palette contract (a card's own
   subtree still resolves the same variables) while making the sheet's reach
   exactly the card. */
.hk-code-highlight .token-comment, .hk-code-highlight .token-prolog,
.hk-code-highlight .token-doctype, .hk-code-highlight .token-cdata,
.hk-code-highlight .comment {
    color: var(--code-syntax-comment);
    font-style: italic;
}

.hk-code-highlight .token-punctuation, .hk-code-highlight .punctuation {
    color: var(--code-syntax-punctuation);
}

.hk-code-highlight .token-property, .hk-code-highlight .token-tag,
.hk-code-highlight .token.boolean, .hk-code-highlight .token.number,
.hk-code-highlight .token.constant, .hk-code-highlight .token.symbol,
.hk-code-highlight .tag, .hk-code-highlight .number,
.hk-code-highlight .numeric, .hk-code-highlight .constant {
    color: var(--code-syntax-constant);
}

.hk-code-highlight .token-selector, .hk-code-highlight .token.attr-name,
.hk-code-highlight .token.string, .hk-code-highlight .token.char,
.hk-code-highlight .token.builtin, .hk-code-highlight .token.inserted,
.hk-code-highlight .string {
    color: var(--code-syntax-string);
}

.hk-code-highlight .token-operator, .hk-code-highlight .token-entity,
.hk-code-highlight .token.url,
.hk-code-highlight .language-css .token.string,
.hk-code-highlight .style .token.string,
.hk-code-highlight .operator {
    color: var(--code-syntax-operator);
}

.hk-code-highlight .token-atrule, .hk-code-highlight .token.attr-value,
.hk-code-highlight .token.keyword,
.hk-code-highlight .keyword, .hk-code-highlight .storage,
.hk-code-highlight .annotation {
    color: var(--code-syntax-keyword);
}

.hk-code-highlight .token-function, .hk-code-highlight .token.class-name,
.hk-code-highlight .function {
    color: var(--code-syntax-function);
}

.hk-code-highlight .token-regex, .hk-code-highlight .token.important,
.hk-code-highlight .token.variable,
.hk-code-highlight .entity, .hk-code-highlight .type {
    color: var(--code-syntax-type);
}

.hk-code-highlight .token-attribute-name, .hk-code-highlight .attribute-name,
.hk-code-highlight .property {
    color: var(--code-syntax-attribute);
}

.hk-code-highlight .token-deleted {
    color: var(--code-syntax-tag);
}

.hk-code-highlight .support, .hk-code-highlight .meta,
.hk-code-highlight .variable {
    color: var(--code-syntax-function);
}

.hk-code-highlight .label {
    color: var(--code-syntax-constant);
}

"#
    }

    fn name() -> &'static str {
        "code-highlight"
    }
}
