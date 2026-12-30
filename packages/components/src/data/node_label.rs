// hi-components/src/data/node_label.rs
// TreeNodeLabel component - label text for tree nodes

use crate::prelude::*;

#[define_props]
pub struct TreeNodeLabelProps {
    pub label: String,

    #[default]
    pub icon: Option<Element>,

    #[default]
    pub class: String,
}

#[component]
pub fn TreeNodeLabel(props: TreeNodeLabelProps) -> Element {
    // Build icon and label separately, then combine
    let icon_el = if let Some(icon) = &props.icon {
        rsx! {
            span { class: "hk-tree-node-icon", {icon.clone()} }
        }
    } else {
        VNode::empty()
    };

    // Vue's label span is `class="hk-tree-node-label"` with no extra class;
    // the prop stays for compatibility, joined only when non-empty (an
    // unconditional format! would leave a trailing space in the attribute).
    let label_class = if props.class.is_empty() {
        "hk-tree-node-label".to_string()
    } else {
        format!("hk-tree-node-label {}", props.class)
    };
    let label_el = rsx! {
        span { class: label_class, "{props.label}" }
    };

    VNode::Fragment(vec![icon_el, label_el])
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Vue's label span is `class="hk-tree-node-label"` with no extra class:
    /// the prop joins only when non-empty (no trailing space).
    #[test]
    fn tree_node_label_class_has_no_trailing_space() {
        let html = TreeNodeLabel(TreeNodeLabelProps {
            label: "L".into(),
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("class=\"hk-tree-node-label\""), "{html}");
        assert!(!html.contains("hk-tree-node-label \""), "{html}");
        let html = TreeNodeLabel(TreeNodeLabelProps {
            label: "L".into(),
            class: "extra".into(),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            html.contains("class=\"hk-tree-node-label extra\""),
            "{html}"
        );
    }
}
