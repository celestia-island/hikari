// hi-components/src/data/sort.rs
// Sort vocabulary types
//
// The `Sort` component itself is retired (the 2026-12 no-caller sweep found
// zero users; the deprecated `Steps`-style shim ruling applies). What remains
// is the sort vocabulary `data/table.rs` drives: `SortDirection` (with the
// cycle `toggle()`) and `SortConfig` — the payloads of `table_next_sort` and
// `TableProps::on_sort_change`. The class enum lives in `hikari_palette`.

#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum SortDirection {
    #[default]
    None,
    Ascending,
    Descending,
}

impl SortDirection {
    pub fn toggle(&self) -> Self {
        match self {
            SortDirection::None => SortDirection::Ascending,
            SortDirection::Ascending => SortDirection::Descending,
            SortDirection::Descending => SortDirection::None,
        }
    }
}

#[derive(Clone, PartialEq, Debug, Default)]
pub struct SortConfig {
    pub column: String,
    pub direction: SortDirection,
}

impl SortConfig {
    pub fn new(column: impl Into<String>, direction: SortDirection) -> Self {
        Self {
            column: column.into(),
            direction,
        }
    }
}
