//! Data component classes (Filter, Selection, Tree, Collapse, etc.)

use serde::{Deserialize, Serialize};

use crate::classes::UtilityClass;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum FilterClass {
    Filter,
    FilterContainer,
    FilterTrigger,
    FilterActive,
    FilterIcon,
    FilterBadge,
    FilterDropdownIcon,
    FilterDropdown,
    FilterHeader,
    FilterTitle,
    FilterClearBtn,
    FilterOptions,
    FilterOption,
    FilterCheckbox,
    FilterLabel,
    FilterFooter,
    FilterHint,
}

impl UtilityClass for FilterClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            FilterClass::Filter => "filter",
            FilterClass::FilterContainer => "filter-container",
            FilterClass::FilterTrigger => "filter-trigger",
            FilterClass::FilterActive => "filter-active",
            FilterClass::FilterIcon => "filter-icon",
            FilterClass::FilterBadge => "filter-badge",
            FilterClass::FilterDropdownIcon => "filter-dropdown-icon",
            FilterClass::FilterDropdown => "filter-dropdown",
            FilterClass::FilterHeader => "filter-header",
            FilterClass::FilterTitle => "filter-title",
            FilterClass::FilterClearBtn => "filter-clear-btn",
            FilterClass::FilterOptions => "filter-options",
            FilterClass::FilterOption => "filter-option",
            FilterClass::FilterCheckbox => "filter-checkbox",
            FilterClass::FilterLabel => "filter-label",
            FilterClass::FilterFooter => "filter-footer",
            FilterClass::FilterHint => "filter-hint",
        }
    }
}

impl FilterClass {
    /// Every variant, for guard tests that keep the `filter` stylesheet in
    /// correspondence with the reserved emission API (see
    /// `packages/components/tests/class_sheet_correspondence_tests.rs`).
    pub fn all() -> [FilterClass; 17] {
        [
            FilterClass::Filter,
            FilterClass::FilterContainer,
            FilterClass::FilterTrigger,
            FilterClass::FilterActive,
            FilterClass::FilterIcon,
            FilterClass::FilterBadge,
            FilterClass::FilterDropdownIcon,
            FilterClass::FilterDropdown,
            FilterClass::FilterHeader,
            FilterClass::FilterTitle,
            FilterClass::FilterClearBtn,
            FilterClass::FilterOptions,
            FilterClass::FilterOption,
            FilterClass::FilterCheckbox,
            FilterClass::FilterLabel,
            FilterClass::FilterFooter,
            FilterClass::FilterHint,
        ]
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum SelectionClassNew {
    SelectionColumn,
    SelectionFixed,
    SelectionHeader,
    SelectionAll,
    SelectionCheckbox,
    SelectionRow,
    SelectionItem,
    RowSelection,
    RowSelectionLabel,
    RowSelectionInput,
    RowSelectionCustom,
    RowSelectionChecked,
    RowSelectionRadioDot,
}

impl UtilityClass for SelectionClassNew {
    fn as_suffix(&self) -> &'static str {
        match self {
            SelectionClassNew::SelectionColumn => "selection-column",
            SelectionClassNew::SelectionFixed => "selection-fixed",
            SelectionClassNew::SelectionHeader => "selection-header",
            SelectionClassNew::SelectionAll => "selection-all",
            SelectionClassNew::SelectionCheckbox => "selection-checkbox",
            SelectionClassNew::SelectionRow => "selection-row",
            SelectionClassNew::SelectionItem => "selection-item",
            SelectionClassNew::RowSelection => "row-selection",
            SelectionClassNew::RowSelectionLabel => "row-selection-label",
            SelectionClassNew::RowSelectionInput => "row-selection-input",
            SelectionClassNew::RowSelectionCustom => "row-selection-custom",
            SelectionClassNew::RowSelectionChecked => "row-selection-checked",
            SelectionClassNew::RowSelectionRadioDot => "row-selection-radio-dot",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TreeClassNew {
    TreeContainer,
    Tree,
}

impl UtilityClass for TreeClassNew {
    fn as_suffix(&self) -> &'static str {
        match self {
            TreeClassNew::TreeContainer => "tree-container",
            TreeClassNew::Tree => "tree",
        }
    }
}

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
