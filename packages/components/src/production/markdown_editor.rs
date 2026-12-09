// packages/components/src/production/markdown_editor.rs
// MarkdownEditor component
//
// Toolbar glyphs — mirror of Vue `HkMarkdownEditor`'s action strip. Vue
// renders every action through `h(action.icon, { size: 16 })`: a RAW lucide
// component carrying `width="16" height="16"` attributes, not an `HkIcon` rung.
// The mirror therefore uses `GlyphSize::Exact(16)` (the exact channel of the
// glyph primitive, `utils/icon.rs`), and the previous `size: 18` legacy int-px
// glyphs were a real 2px drift from the twin.
//
// Vue's toolbar carries NINE actions and has NO image entry; the mirror's
// Image button (an invented action no twin renders) is retired with that
// migration. The text entries Vue draws as glyphs — heading and link — are
// text in the mirror.

use hikari_icons::MdiIcon;
use hikari_palette::classes::{ClassesBuilder, MarkdownEditorClass, UtilityClass};

use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct MarkdownEditorComponent;

#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum MarkdownEditorMode {
    #[default]
    Edit,
    Preview,
    Split,
}

#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum MarkdownEditorSize {
    #[default]
    Medium,
    Small,
    Large,
}

#[define_props]
pub struct MarkdownEditorProps {
    #[default(String::default())]
    pub value: String,

    #[default(String::default())]
    pub placeholder: String,

    pub mode: MarkdownEditorMode,

    pub size: MarkdownEditorSize,

    #[default(true)]
    pub toolbar: bool,

    #[default(false)]
    pub line_numbers: bool,

    pub height: Option<String>,

    #[default(String::default())]
    pub class: String,

    pub on_change: Option<EventHandler<String>>,
}

///
#[component]
pub fn MarkdownEditor(props: MarkdownEditorProps) -> Element {
    let content = use_signal(|| props.value.clone());
    let current_mode = use_signal(|| props.mode);

    let size_class = match props.size {
        MarkdownEditorSize::Small => MarkdownEditorClass::Sm,
        MarkdownEditorSize::Medium => MarkdownEditorClass::Md,
        MarkdownEditorSize::Large => MarkdownEditorClass::Lg,
    };

    let container_classes = ClassesBuilder::new()
        .add(MarkdownEditorClass::Container)
        .add(size_class)
        .add_raw(&props.class)
        .build();

    let height_style = if let Some(h) = &props.height {
        format!("height: {};", h)
    } else {
        String::new()
    };

    // Create two separate handlers for the two textareas. Each hands the host
    // the field's whole value after the event (Vue: `onInput` emits
    // `update:modelValue` with `target.value`), never the fragment this one
    // keystroke inserted.
    let handle_input_edit = {
        let on_change = props.on_change.clone();
        let content_for_edit = content.clone();
        move |e: InputEvent| {
            let new_value = e.value.clone();
            content_for_edit.set(new_value.clone());
            if let Some(handler) = on_change.as_ref() {
                handler.call(new_value);
            }
        }
    };

    let handle_input_split = {
        let on_change = props.on_change.clone();
        let content_for_split = content.clone();
        move |e: InputEvent| {
            let new_value = e.value.clone();
            content_for_split.set(new_value.clone());
            if let Some(handler) = on_change.as_ref() {
                handler.call(new_value);
            }
        }
    };

    // Insert handlers - each needs its own clones
    let insert_bold = {
        let on_change = props.on_change.clone();
        let content = content.clone();
        move |_| {
            let current = content.get();
            let new_value = format!("**{}**", current);
            content.set(new_value.clone());
            if let Some(handler) = on_change.as_ref() {
                handler.call(new_value);
            }
        }
    };

    let insert_italic = {
        let on_change = props.on_change.clone();
        let content = content.clone();
        move |_| {
            let current = content.get();
            let new_value = format!("*{}*", current);
            content.set(new_value.clone());
            if let Some(handler) = on_change.as_ref() {
                handler.call(new_value);
            }
        }
    };

    let insert_heading = {
        let on_change = props.on_change.clone();
        let content = content.clone();
        move |_| {
            let current = content.get();
            let new_value = format!("# {}", current);
            content.set(new_value.clone());
            if let Some(handler) = on_change.as_ref() {
                handler.call(new_value);
            }
        }
    };

    let insert_code = {
        let on_change = props.on_change.clone();
        let content = content.clone();
        move |_| {
            let current = content.get();
            let new_value = format!("```\n{}\n```", current);
            content.set(new_value.clone());
            if let Some(handler) = on_change.as_ref() {
                handler.call(new_value);
            }
        }
    };

    let insert_link = {
        let on_change = props.on_change.clone();
        let content = content.clone();
        move |_| {
            let current = content.get();
            let new_value = format!("[{}](url)", current);
            content.set(new_value.clone());
            if let Some(handler) = on_change.as_ref() {
                handler.call(new_value);
            }
        }
    };

    let insert_list = {
        let on_change = props.on_change.clone();
        let content = content.clone();
        move |_| {
            let current = content.get();
            let new_value = format!("- {}", current);
            content.set(new_value.clone());
            if let Some(handler) = on_change.as_ref() {
                handler.call(new_value);
            }
        }
    };

    let insert_numbered = {
        let on_change = props.on_change.clone();
        let content = content.clone();
        move |_| {
            let current = content.get();
            let new_value = format!("1. {}", current);
            content.set(new_value.clone());
            if let Some(handler) = on_change.as_ref() {
                handler.call(new_value);
            }
        }
    };

    let insert_quote = {
        let on_change = props.on_change.clone();
        let content = content.clone();
        move |_| {
            let current = content.get();
            let new_value = format!("> {}", current);
            content.set(new_value.clone());
            if let Some(handler) = on_change.as_ref() {
                handler.call(new_value);
            }
        }
    };

    // Mode setters - each needs its own clone of current_mode
    let set_mode_edit = {
        let current_mode = current_mode.clone();
        move |_| {
            current_mode.set(MarkdownEditorMode::Edit);
        }
    };

    let set_mode_preview = {
        let current_mode = current_mode.clone();
        move |_| {
            current_mode.set(MarkdownEditorMode::Preview);
        }
    };

    let set_mode_split = {
        let current_mode = current_mode.clone();
        move |_| {
            current_mode.set(MarkdownEditorMode::Split);
        }
    };

    // Get current values for display
    let current_mode_value = current_mode.get();
    let content_value = content.get();

    rsx! {
        div {
            class: container_classes,
            style: height_style,

            // Toolbar
            if props.toolbar {
                div { class: MarkdownEditorClass::Toolbar.as_class(),
                    // Format buttons
                    button {
                        class: MarkdownEditorClass::ToolbarButton.as_class(),
                        onclick: insert_bold,
                        title: "Bold",
                        HkIcon { icon: MdiIcon::FormatBold, size: GlyphSize::Exact(16) }
                    }
                    button {
                        class: MarkdownEditorClass::ToolbarButton.as_class(),
                        onclick: insert_italic,
                        title: "Italic",
                        HkIcon { icon: MdiIcon::FormatItalic, size: GlyphSize::Exact(16) }
                    }
                    button {
                        class: MarkdownEditorClass::ToolbarButton.as_class(),
                        onclick: insert_heading,
                        title: "Heading",
                        "H"
                    }
                    button {
                        class: MarkdownEditorClass::ToolbarButton.as_class(),
                        onclick: insert_code,
                        title: "Code Block",
                        HkIcon { icon: MdiIcon::Code, size: GlyphSize::Exact(16) }
                    }
                    button {
                        class: MarkdownEditorClass::ToolbarButton.as_class(),
                        onclick: insert_link,
                        title: "Link",
                        "Link"
                    }
                    button {
                        class: MarkdownEditorClass::ToolbarButton.as_class(),
                        onclick: insert_list,
                        title: "List",
                        HkIcon { icon: MdiIcon::FormatListBulleted, size: GlyphSize::Exact(16) }
                    }
                    button {
                        class: MarkdownEditorClass::ToolbarButton.as_class(),
                        onclick: insert_numbered,
                        title: "Numbered List",
                        HkIcon { icon: MdiIcon::FormatListNumbered, size: GlyphSize::Exact(16) }
                    }
                    button {
                        class: MarkdownEditorClass::ToolbarButton.as_class(),
                        onclick: insert_quote,
                        title: "Quote",
                        "\""
                    }

                    div { class: "{MarkdownEditorClass::ToolbarDivider.as_class()}" }

                    // Mode buttons
                    button {
                        class: if current_mode_value == MarkdownEditorMode::Edit {
                            "{MarkdownEditorClass::ToolbarButton.as_class()} {MarkdownEditorClass::ToolbarButtonActive.as_class()}"
                        } else {
                            "{MarkdownEditorClass::ToolbarButton.as_class()}"
                        },
                        onclick: set_mode_edit,
                        "Edit"
                    }
                    button {
                        class: if current_mode_value == MarkdownEditorMode::Preview {
                            "{MarkdownEditorClass::ToolbarButton.as_class()} {MarkdownEditorClass::ToolbarButtonActive.as_class()}"
                        } else {
                            "{MarkdownEditorClass::ToolbarButton.as_class()}"
                        },
                        onclick: set_mode_preview,
                        "Preview"
                    }
                    button {
                        class: if current_mode_value == MarkdownEditorMode::Split {
                            "{MarkdownEditorClass::ToolbarButton.as_class()} {MarkdownEditorClass::ToolbarButtonActive.as_class()}"
                        } else {
                            "{MarkdownEditorClass::ToolbarButton.as_class()}"
                        },
                        onclick: set_mode_split,
                        "Split"
                    }
                }
            }

            // Editor area
            div { class: MarkdownEditorClass::Content.as_class(),
                match current_mode_value {
                    MarkdownEditorMode::Edit => rsx! {
                        textarea {
                            class: MarkdownEditorClass::Textarea.as_class(),
                            placeholder: props.placeholder,
                            value: "{content_value}",
                            oninput: handle_input_edit,
                        }
                    },
                    MarkdownEditorMode::Preview => rsx! {
                        div { class: MarkdownEditorClass::Preview.as_class(),
                            // Basic markdown rendering (simplified)
                            div {
                                dangerous_inner_html: render_markdown_simple(&content_value),
                            }
                        }
                    },
                    MarkdownEditorMode::Split => rsx! {
                        div { class: MarkdownEditorClass::SplitContainer.as_class(),
                            textarea {
                                class: "{MarkdownEditorClass::Textarea.as_class()} {MarkdownEditorClass::SplitPane.as_class()}",
                                placeholder: props.placeholder,
                                value: "{content_value}",
                                oninput: handle_input_split,
                            }
                            div {
                                class: "{MarkdownEditorClass::Preview.as_class()} {MarkdownEditorClass::SplitPane.as_class()}",
                                div {
                                    dangerous_inner_html: render_markdown_simple(&content_value),
                                }
                            }
                        }
                    },
                }
            }
        }
    }
}

fn render_markdown_simple(markdown: &str) -> String {
    let mut html = markdown.to_string();

    // Escape HTML
    html = html.replace('&', "&amp;");
    html = html.replace('<', "&lt;");
    html = html.replace('>', "&gt;");

    // Headers
    html = html.replace("\n### ", "\n<h3>");
    html = html.replace("\n## ", "\n<h2>");
    html = html.replace("\n# ", "\n<h1>");

    // Bold
    html = html
        .replace("**", "<strong>")
        .replacen("<strong>", "</strong>", 1);
    while html.contains("<strong>") {
        html = html.replacen("<strong>", "</strong>", 1);
    }

    // Italic
    html = html.replace("*", "<em>").replacen("<em>", "</em>", 1);
    while html.contains("<em>") {
        html = html.replacen("<em>", "</em>", 1);
    }

    // Code
    html = html.replace("`", "<code>").replacen("<code>", "</code>", 1);
    while html.contains("<code>") {
        html = html.replacen("<code>", "</code>", 1);
    }

    // Line breaks
    html = html.replace("\n", "<br>");

    // Wrap in paragraph
    format!("<div class=\"markdown-content\">{}</div>", html)
}

impl StyledComponent for MarkdownEditorComponent {
    fn styles() -> &'static str {
        r#"
.hk-markdown-editor {
    background-color: var(--hi-color-bg-container);
    border: 1px solid var(--hi-color-border);
    border-radius: var(--radius-md, 8px);
    overflow: hidden;
    display: flex;
    flex-direction: column;
}

.hk-markdown-editor:focus-within {
    border-color: var(--hi-color-primary);
    box-shadow: 0 0 0 2px var(--hi-color-primary-glow, rgba(127, 127, 127, 0.35));
}

[data-theme="dark"] .hk-markdown-editor {
    background-color: var(--hi-surface);
}

.hk-markdown-editor-sm {
    min-height: 150px;
}

.hk-markdown-editor-md {
    min-height: 250px;
}

.hk-markdown-editor-lg {
    min-height: 400px;
}

.hk-markdown-editor-toolbar {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 8px;
    background-color: var(--hi-color-bg-elevated);
    border-bottom: 1px solid var(--hi-color-border);
    flex-wrap: wrap;
}

.hk-markdown-editor-toolbar-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    background-color: transparent;
    border: 1px solid transparent;
    border-radius: var(--radius-md, 8px);
    color: var(--hi-text-secondary);
    cursor: pointer;
    transition: all 0.2s ease;
}

.hk-markdown-editor-toolbar-button:hover {
    background-color: var(--hi-color-hover, rgba(127, 127, 127, 0.08));
    color: var(--hi-text-primary);
}

.hk-markdown-editor-toolbar-button-active {
    background-color: var(--hi-color-primary);
    color: var(--hi-color-icon-on-solid, #ffffff);
}

.hk-markdown-editor-toolbar-divider {
    width: 1px;
    height: 24px;
    background-color: var(--hi-color-border);
    margin: 0 4px;
}

.hk-markdown-editor-content {
    flex: 1;
    display: flex;
    overflow: hidden;
}

.hk-markdown-editor-textarea {
    width: 100%;
    flex: 1;
    padding: 16px;
    border: none;
    outline: none;
    resize: none;
    font-family: ui-monospace, 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', monospace;
    font-size: 14px;
    line-height: 1.6;
    color: var(--hi-text-primary);
    background-color: transparent;
}

.hk-markdown-editor-textarea::placeholder {
    color: var(--hi-color-text-tertiary, rgba(127, 127, 127, 0.75));
}

.hk-markdown-editor-preview {
    flex: 1;
    padding: 16px;
    overflow-y: auto;
    color: var(--hi-text-primary);
    line-height: 1.6;
}

.hk-markdown-editor-preview .markdown-content {
    font-size: 14px;
}

.hk-markdown-editor-preview h1,
.hk-markdown-editor-preview h2,
.hk-markdown-editor-preview h3 {
    margin: 16px 0 8px 0;
    font-weight: 600;
    color: var(--hi-text-primary);
}

.hk-markdown-editor-preview strong {
    font-weight: 600;
}

.hk-markdown-editor-preview code {
    background-color: var(--hi-color-bg-elevated);
    padding: 2px 6px;
    border-radius: var(--radius-sm, 4px);
    font-family: ui-monospace, 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', monospace;
    font-size: 13px;
}

.hk-markdown-editor-split-container {
    display: flex;
    flex: 1;
    overflow: hidden;
}

.hk-markdown-editor-split-pane {
    width: 50% !important;
    border-right: 1px solid var(--hi-color-border);
}

.hk-markdown-editor-split-pane:last-child {
    border-right: none;
}
"#
    }

    fn name() -> &'static str {
        "markdown-editor"
    }
}

#[cfg(test)]
mod tests {
    use std::cell::RefCell;
    use std::rc::Rc;

    use super::*;

    #[test]
    fn an_editor_input_event_hands_the_host_the_field_s_value() {
        // Both textareas (the edit pane and the split pane's editor) emit
        // `update:modelValue` with `target.value`.
        for mode in [MarkdownEditorMode::Edit, MarkdownEditorMode::Split] {
            let received = Rc::new(RefCell::new(Vec::<String>::new()));
            let sink = Rc::clone(&received);
            let node = MarkdownEditor(MarkdownEditorProps {
                mode,
                on_change: Some(EventHandler::new(move |value: String| {
                    sink.borrow_mut().push(value);
                })),
                ..Default::default()
            });
            assert!(
                crate::testing::type_into(
                    &node,
                    "textarea",
                    "hk-markdown-editor-textarea",
                    "#",
                    "# hi"
                ),
                "no editor textarea with an input listener is rendered in {mode:?}"
            );
            assert_eq!(*received.borrow(), vec!["# hi".to_string()], "in {mode:?}");
        }
    }
}
