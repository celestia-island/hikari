// hi-components/src/data/node_arrow.rs
// TreeNodeArrow component - expand/collapse arrow for tree nodes

use crate::prelude::*;

#[derive(Clone, PartialEq, Props)]
pub struct TreeNodeArrowProps {
    #[props(default)]
    pub expanded: bool,

    #[props(default)]
    pub disabled: bool,

    #[props(default)]
    pub class: String,

    pub onclick: EventHandler<MouseEvent>,
}

impl Default for TreeNodeArrowProps {
    fn default() -> Self {
        Self {
            expanded: false,
            disabled: false,
            class: String::new(),
            onclick: EventHandler::new(|_| {}),
        }
    }
}

#[component]
pub fn TreeNodeArrow(props: TreeNodeArrowProps) -> Element {
    if props.disabled {
        // Disabled state - show placeholder
        rsx! {
            span { class: "hk-tree-node-arrow-placeholder" }
        }
    } else {
        // Active state - show clickable arrow. Vue's arrow is ONE right
        // chevron (`ChevronRight size={14}`) that the sheet rotates from
        // `.hk-tree-node-arrow-expanded svg` — the glyph is never swapped for
        // a down variant, so the mirror renders the same exact-channel glyph
        // (`width="14" height="14"` on the svg) and lets the same rule rotate
        // it. Vue joins the class list conditionally; an unconditional format!
        // would leave double/trailing spaces in the attribute.
        let mut arrow_class = String::from("hk-tree-node-arrow");
        if props.expanded {
            arrow_class.push_str(" hk-tree-node-arrow-expanded");
        }
        if !props.class.is_empty() {
            arrow_class.push(' ');
            arrow_class.push_str(&props.class);
        }
        let handler = props.onclick;

        rsx! {
            span {
                class: arrow_class,
                "aria-hidden": "true",
                onclick: move |e: MouseEvent| {
                    e.stop_propagation();
                    handler.call(e);
                },
                HkIcon {
                    icon: MdiIcon::ChevronRight,
                    size: GlyphSize::Exact(14),
                    mechanism: GlyphMechanism::Intrinsic,
                    glyph_box: GlyphBox::Svg,
                    svg_attr_host: false,
                }
            }
        }
    }
}
