// hi-components/src/data/node.rs
// TreeNode component for tree data structures

use hikari_palette::classes::{ClassesBuilder, TreeNodeClass};

use crate::data::{TreeNodeArrow, TreeNodeContent, TreeNodeLabel};
use crate::prelude::*;
use crate::styled::StyledComponent;

/// The stylesheet handle for the tree-node family's chrome. The Rust
/// component itself ships no sheet of its own — its classes reached the
/// wasm build unpainted — so this is the family's first paint, consumed
/// from the canonical Vue sheet (the `empty_state` wiring precedent).
pub struct TreeNodeComponent;

#[derive(Clone, PartialEq, Debug)]
pub struct TreeNodeData {
    pub key: String,
    pub label: String,
    pub children: Option<Vec<TreeNodeData>>,
    pub disabled: bool,
}

#[define_props]
pub struct TreeNodeProps {
    pub node_key: String,

    pub label: String,

    pub node_children: Option<Vec<TreeNodeData>>,

    #[default]
    pub icon: Option<Element>,

    #[default]
    pub disabled: bool,

    #[default]
    pub expanded: bool,

    #[default]
    pub selected: bool,

    #[default]
    pub level: usize,

    #[default]
    pub class: String,

    #[default]
    pub onclick: Option<EventHandler<MouseEvent>>,
}

///
#[component]
pub fn TreeNode(props: TreeNodeProps) -> Element {
    let mut is_expanded = use_signal(|| props.expanded);
    let has_children = props.node_children.is_some();

    let node_classes = ClassesBuilder::new()
        .add(TreeNodeClass::TreeNode)
        .add_if(TreeNodeClass::TreeNodeSelected, || props.selected)
        .add_if(TreeNodeClass::TreeNodeDisabled, || props.disabled)
        .add_if(TreeNodeClass::TreeNodeParent, || has_children)
        // Vue appends the extra class only when it is non-empty; an
        // unconditional raw add would leave a trailing space in the attribute.
        .add_if_raw(&props.class, || !props.class.is_empty())
        .build();

    let node_key = props.node_key.clone();
    let level = props.level;

    // Pre-build child nodes as Vec<Element> to avoid let statements in for loop
    let child_nodes: Vec<Element> = if has_children && is_expanded.get() {
        if let Some(children) = &props.node_children {
            children
                .iter()
                .map(|child| {
                    rsx! {
                        TreeNode {
                            node_key: child.key.clone(),
                            label: child.label.clone(),
                            node_children: child.children.clone(),
                            disabled: child.disabled,
                            level: props.level + 1,
                        }
                    }
                })
                .collect()
        } else {
            vec![]
        }
    } else {
        vec![]
    };

    // Clone signals for use in closures
    let is_expanded_for_click = is_expanded.clone();
    let is_expanded_for_arrow = is_expanded.clone();
    let is_expanded_for_children = is_expanded.clone();

    rsx! {
        li {
            class: node_classes,
            role: "treeitem",
            "data-node-key": node_key,
            "data-level": level,
            aria_expanded: if has_children { is_expanded.get().to_string() } else { "false".to_string() },
            aria_selected: props.selected.to_string(),
            aria_disabled: props.disabled.to_string(),

            TreeNodeContent {
                level: props.level,
                disabled: props.disabled,
                class: props.class.clone(),
                onclick: EventHandler::new(move |e| {
                    if !props.disabled {
                        if has_children {
                            is_expanded_for_click.set(!is_expanded_for_click.get());
                        }

                        if let Some(handler) = props.onclick.as_ref() {
                            handler.call(e);
                        }
                    }
                }),

                // Expand/collapse arrow
                TreeNodeArrow {
                    expanded: is_expanded_for_arrow.get(),
                    disabled: props.disabled,
                    onclick: EventHandler::new(move |e: MouseEvent| {
                        e.stop_propagation();
                        if !props.disabled {
                            is_expanded_for_arrow.set(!is_expanded_for_arrow.get());
                        }
                    }),
                }

                // Node label with optional icon
                TreeNodeLabel { label: props.label.clone(), icon: props.icon.clone() }
            }

            // Render children if expanded
            if has_children && is_expanded_for_children.get() {
                ul {
                    class: "hk-tree-node-children",
                    role: "group",
                    ..child_nodes
                }
            }
        }
    }
}

impl StyledComponent for TreeNodeComponent {
    fn styles() -> &'static str {
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkTreeNode.scss", no_hash }
            .0
    }

    fn name() -> &'static str {
        "tree-node"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tree_node_styles_come_from_the_canonical_vue_sheet() {
        let css = TreeNodeComponent::styles();
        for needle in [
            ".hk-tree-node",
            ".hk-tree-node-content",
            ".hk-tree-node-arrow",
            ".hk-tree-node-children",
        ] {
            assert!(
                css.contains(needle),
                "tree-node css must carry {needle}: {css}"
            );
        }
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored tree-node sheet"
        );
    }

    /// Vue's arrow is ONE right chevron (`ChevronRight size={14}`) that the
    /// sheet rotates from `.hk-tree-node-arrow-expanded svg` — exact channel
    /// (14px pair on the svg), never the boxed legacy Icon and never a
    /// down-variant swap. The class list joins conditionally (no trailing
    /// space). MUT:tree-node-arrow-exact.
    #[test]
    fn tree_node_arrow_renders_the_exact_channel_chevron() {
        let html = TreeNode(TreeNodeProps {
            node_key: "k".into(),
            label: "L".into(),
            node_children: Some(vec![]),
            expanded: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(
            html.contains("hk-tree-node-arrow hk-tree-node-arrow-expanded"),
            "{html}"
        );
        assert!(
            !html.contains("hk-tree-node-arrow  "),
            "no double space in the arrow class: {html}"
        );
        assert!(
            html.contains("width=\"14\" height=\"14\""),
            "the arrow svg carries the 14px pair: {html}"
        );
        assert!(
            html.contains("lucide-chevron-right"),
            "the arrow is the lucide ChevronRight: {html}"
        );
        assert!(!html.contains("hk-icon "), "boxed legacy icon: {html}");
        assert!(
            !html.contains("class=\"hk-icon\""),
            "bare icon box flip: {html}"
        );
        assert!(html.contains("aria-hidden=\"true\""), "{html}");
    }

    /// The node class joins the extra class only when non-empty: a bare node
    /// emits `class="hk-tree-node"` with no trailing space.
    #[test]
    fn tree_node_class_has_no_trailing_space() {
        let html = TreeNode(TreeNodeProps {
            node_key: "k".into(),
            label: "L".into(),
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("class=\"hk-tree-node\""), "{html}");
        let html = TreeNode(TreeNodeProps {
            node_key: "k".into(),
            label: "L".into(),
            class: "extra".into(),
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("hk-tree-node extra"), "{html}");
        assert!(!html.contains("hk-tree-node  "), "{html}");
    }
}
