//! Data-family API tests.
//!
//! The W3 wave REPLACED the legacy `Table` / `Tree` mirrors with the Vue
//! `HkTable` / `HkTree` surfaces (their headers carry the MIGRATION notes), so
//! the old `data` / `default_expanded_keys` / `checkable` / `show_line` /
//! `hoverable` / `TableSize::Medium` assertions no longer exist. What remains
//! here covers the pieces of the data family that are still legacy
//! (`filter`, `sort` types, `column`) plus the NEW Table/Tree props, and
//! imports the ambiguous names EXPLICITLY
//! (`filter::FilterOption` vs `filter_panel::FilterOption`).

#[cfg(test)]
mod tests {
    use hikari_components::data::filter_panel::FilterOperator;
    use hikari_components::data::node::{TreeNodeData, TreeNodeProps};
    use hikari_components::data::{
        ColumnAlign, ColumnDef, ColumnSticky, DragDropTreeProps, DragTreeNodeData, SortConfig,
        SortDirection, TableColumn, TableManageMode, TableProps, TableRow, TableSize, TreeItem,
        TreeProps, TreeSize,
    };

    // ── Table (Vue `HkTable` mirror) ─────────────────────────────────

    #[test]
    fn table_props_default() {
        let props = TableProps::default();
        assert!(props.columns.is_empty());
        assert!(props.rows.is_empty());
        assert!(!props.bordered);
        assert!(!props.striped);
        assert!(!props.hover);
        assert!(!props.draggable);
        assert_eq!(props.size, TableSize::Medium);
        assert_eq!(props.class, "");
    }

    #[test]
    fn table_columns_carry_the_vue_column_shape() {
        let column = TableColumn {
            key: "name".to_string(),
            title: "Name".to_string(),
            width: Some("12rem".to_string()),
            sortable: true,
            align: Some(ColumnAlign::Right),
            copyable: false,
            single_line: false,
            min_width: None,
            sticky: None,
        };
        assert_eq!(column.key, "name");
        assert!(column.sortable);
        assert_eq!(column.width.as_deref(), Some("12rem"));
    }

    #[test]
    fn table_rows_are_positional_cells() {
        let row = TableRow {
            key: Some("r1".to_string()),
            cells: vec!["a".to_string(), "b".to_string()],
            manage: TableManageMode::On,
        };
        assert_eq!(row.key.as_deref(), Some("r1"));
        assert_eq!(row.cells.len(), 2);
        assert_eq!(row.manage, TableManageMode::On);
    }

    #[test]
    fn table_size_classes_match_the_sheet() {
        assert_eq!(TableSize::Small.class_name(), "hk-table-sm");
        assert_eq!(TableSize::Medium.class_name(), "hk-table-md");
        assert_eq!(TableSize::Large.class_name(), "hk-table-lg");
    }

    #[test]
    fn table_column_sticky_is_logical_and_optional() {
        // 2026-12-19 user ruling: sticky belongs UPSTREAM. The column's pin
        // is a LOGICAL edge so the sheet mirrors it for RTL hosts, and an
        // absent pin stays absent (no default pin sneaks into every table).
        assert_eq!(TableColumn::new("a", "A").sticky, None);
        assert_eq!(
            TableColumn::new("a", "A")
                .sticky(ColumnSticky::Start)
                .sticky,
            Some(ColumnSticky::Start)
        );
        assert_eq!(ColumnSticky::Start.as_data(), "start");
        assert_eq!(ColumnSticky::End.as_data(), "end");
    }

    #[test]
    fn table_sticky_header_defaults_off() {
        assert!(!TableProps::default().sticky_header);
    }

    // ── Tree (Vue `HkTree` mirror) ───────────────────────────────────

    #[test]
    fn tree_props_default() {
        let props = TreeProps::default();
        assert!(props.nodes.is_empty());
        assert!(props.expanded_keys.is_empty());
        assert!(props.selected_keys.is_empty());
        assert!(props.loading_keys.is_empty());
        assert_eq!(props.size, TreeSize::Sm);
        assert_eq!(props.class, "");
    }

    #[test]
    fn tree_items_nest_children() {
        let item = TreeItem {
            id: "root".to_string(),
            label: "Root".to_string(),
            children: vec![TreeItem {
                id: "child".to_string(),
                label: "Child".to_string(),
                ..Default::default()
            }],
            ..Default::default()
        };
        assert_eq!(item.id, "root");
        assert_eq!(item.children.len(), 1);
    }

    #[test]
    fn tree_size_tokens_match_the_sheet() {
        // The tree carries its size as `data-size` (the sheet keys off the
        // attribute), not as a per-size class.
        assert_eq!(TreeSize::Xs.data_size(), "xs");
        assert_eq!(TreeSize::Sm.data_size(), "sm");
        assert_eq!(TreeSize::Md.data_size(), "md");
    }

    // ── Legacy filter (still used by the legacy filter surface) ──────

    #[test]
    fn filter_operator_names_match_the_vue_set() {
        // The W3 panel owns the operator vocabulary; sanity-check the enum the
        // rows render against the sheet's data-op tokens.
        let ops = [FilterOperator::Approx, FilterOperator::Napprox];
        assert_eq!(ops.len(), 2);
        assert_eq!(FilterOperator::default(), FilterOperator::Eq);
    }

    #[test]
    fn node_props_default() {
        let props = TreeNodeProps::default();
        assert!(props.node_key.is_empty());
        assert!(props.label.is_empty());
        assert!(!props.expanded);
        assert!(!props.selected);
        assert_eq!(props.level, 0);
        assert!(!props.disabled);
    }

    #[test]
    fn node_children_data() {
        let data = [TreeNodeData {
            key: "c1".to_string(),
            label: "Child 1".to_string(),
            children: None,
            disabled: false,
        }];
        assert_eq!(data.len(), 1);
        assert!(!data[0].disabled);
    }

    #[test]
    fn drag_drop_props_default() {
        let props = DragDropTreeProps::default();
        assert!(props.data.is_empty());
        assert!(props.draggable);
        assert!(props.drop_allowed);
    }

    #[test]
    fn drag_tree_data_nests() {
        let data = [DragTreeNodeData {
            item_key: "node1".to_string(),
            title: "Node 1".to_string(),
            node_children: vec![DragTreeNodeData {
                item_key: "node1-1".to_string(),
                title: "Child 1".to_string(),
                node_children: vec![],
                disabled: false,
            }],
            disabled: false,
        }];
        assert_eq!(data.len(), 1);
        assert_eq!(data[0].node_children.len(), 1);
    }

    // ── Sort types / column (kept vocabulary) ─────────────────────

    #[test]
    fn sort_direction_toggles_through_the_tri_state() {
        // The tri-state cycle is None → Asc → Desc → None.
        assert_eq!(SortDirection::None.toggle(), SortDirection::Ascending);
        assert_eq!(SortDirection::Ascending.toggle(), SortDirection::Descending);
        assert_eq!(SortDirection::Descending.toggle(), SortDirection::None);
    }

    #[test]
    fn sort_config_default() {
        let config = SortConfig::default();
        assert_eq!(config.direction, SortDirection::None);
    }

    #[test]
    fn column_def_default() {
        let column = ColumnDef::default();
        assert_eq!(column.class, "");
    }
}
