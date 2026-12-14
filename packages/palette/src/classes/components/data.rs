//! Data component classes (DragDropTree, VirtualScroll, TreeNode, Collapse).

use serde::{Deserialize, Serialize};

use crate::classes::UtilityClass;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum DragDropTreeClass {
    DragDropTree,
    DragNode,
    Dragging,
    DragOver,
    NodeDisabled,
}

impl UtilityClass for DragDropTreeClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            DragDropTreeClass::DragDropTree => "drag-drop-tree",
            DragDropTreeClass::DragNode => "drag-node",
            DragDropTreeClass::Dragging => "drag-node-dragging",
            DragDropTreeClass::DragOver => "drag-node-drag-over",
            DragDropTreeClass::NodeDisabled => "drag-node-disabled",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum VirtualScrollClass {
    VirtualTree,
    NodeDisabled,
}

impl UtilityClass for VirtualScrollClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            VirtualScrollClass::VirtualTree => "virtual-tree",
            VirtualScrollClass::NodeDisabled => "tree-node-disabled",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TreeNodeClass {
    TreeNode,
    TreeNodeSelected,
    TreeNodeDisabled,
    TreeNodeParent,
}

impl UtilityClass for TreeNodeClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            TreeNodeClass::TreeNode => "tree-node",
            TreeNodeClass::TreeNodeSelected => "tree-node-selected",
            TreeNodeClass::TreeNodeDisabled => "tree-node-disabled",
            TreeNodeClass::TreeNodeParent => "tree-node-parent",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum CollapseClass {
    CollapseContent,
    Expanded,
    Collapsed,
    TreeNodeChildren,
    TreeExpanded,
    TreeCollapsed,
}

impl UtilityClass for CollapseClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            CollapseClass::CollapseContent => "collapse-content",
            CollapseClass::Expanded => "collapse-expanded",
            CollapseClass::Collapsed => "collapse-collapsed",
            CollapseClass::TreeNodeChildren => "tree-node-children",
            CollapseClass::TreeExpanded => "tree-expanded",
            CollapseClass::TreeCollapsed => "tree-collapsed",
        }
    }
}
