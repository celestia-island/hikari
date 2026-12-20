// DataTable — the read-only Rust mirror of Vue's `HkDataTable`.
//
// Vue's `HkDataTable` is a typed-field grid COMPOSED on `HkTable` (the
// 2026-12-20 user ruling: composition, not inheritance). This mirror is the
// same composition on the Rust side: it projects typed records onto the
// positional `TableRow`s the Rust `Table` already renders, and hands it
// column headers that carry the field-type glyph.
//
// WHAT THIS MIRROR DOES NOT DO (and why — see the delta list in
// `docs/<locale>/components/data-table.md`):
//   * FORMULAS are never evaluated here. A formula field renders whatever
//     value the host already put in the cell; the engine lives in the
//     `hikari-wasm-formula` component, which a Rust host reaches through
//     its own path (or not at all). A cell that has not been computed renders
//     empty.
//   * EDITING is Vue-only (the editor, focus and keyboard contract live in
//     the Vue component).
//   * SORT / SEARCH / FILTERS are Vue-only; the host pre-arranges
//     `records` and the mirror renders them in that order.
//   * RELATIONS render their ids joined, or the em dash when the cell is
//     empty — Vue's fallback when the host supplies no `relationDisplay`
//     hook.
//   * BOOLEANS say the localized word (Vue paints an icon plus hidden
//     text; a text mirror has only the word).

use crate::data::table::TableSize;
use crate::data::{Table, TableColumn, TableProps, TableRow};
use crate::prelude::*;
use crate::styled::StyledComponent;
use hikari_i18n::t;

/// The styled-component registration (styles come from the composed
/// `Table`, so this one ships no sheet of its own).
pub struct DataTableComponent;

impl StyledComponent for DataTableComponent {
    fn styles() -> &'static str {
        // Pure composition: the glyph headers reuse the table's own
        // header cell classes and the cells are plain table text.
        ""
    }

    fn name() -> &'static str {
        "data-table"
    }
}

/// The typed-field families a column can carry (Vue: `HkDataFieldType`).
/// The mirror only uses the family for the header glyph; the cell text is
/// whatever the record carries.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum DataTableFieldType {
    Text,
    Number,
    Select,
    MultiSelect,
    Date,
    Boolean,
    Status,
    Formula,
    Relation,
}

impl DataTableFieldType {
    /// The glyph Vue's default header paints (Vue: `TYPE_GLYPH`), so a Rust
    /// host and a Vue host read the same column the same way.
    pub fn glyph(self) -> &'static str {
        match self {
            DataTableFieldType::Text => "A",
            DataTableFieldType::Number => "#",
            DataTableFieldType::Select => "\u{25BE}",
            DataTableFieldType::MultiSelect => "\u{2630}",
            DataTableFieldType::Date => "\u{25F7}",
            DataTableFieldType::Boolean => "\u{2611}",
            DataTableFieldType::Status => "\u{25CF}",
            DataTableFieldType::Formula => "\u{192}",
            DataTableFieldType::Relation => "\u{21C4}",
        }
    }
}

/// One typed field (Vue: `HkDataField`).
#[derive(Clone, PartialEq, Debug)]
pub struct DataTableField {
    /// Stable field key — the cell address within a record.
    pub key: String,
    /// Display label; `None` falls back to `key` (Vue: `label ?? key`).
    pub label: Option<String>,
    /// The field family; drives the header glyph.
    pub field_type: DataTableFieldType,
}

impl DataTableField {
    pub fn new(key: impl Into<String>, field_type: DataTableFieldType) -> Self {
        Self {
            key: key.into(),
            label: None,
            field_type,
        }
    }

    pub fn label(mut self, label: impl Into<String>) -> Self {
        self.label = Some(label.into());
        self
    }
}

/// A cell value as the mirror reads it (Vue: `unknown`).
#[derive(Clone, PartialEq, Debug)]
pub enum DataCellValue {
    Empty,
    Text(String),
    Number(f64),
    Boolean(bool),
    /// A relation / multi-select cell's members. An EMPTY list is an empty
    /// relation (Vue: the em dash); a non-empty one joins with ", ".
    List(Vec<String>),
}

impl DataCellValue {
    /// Whether the cell carries nothing (an absent value, or a relation
    /// with no members).
    pub fn is_blank(&self) -> bool {
        matches!(self, DataCellValue::Empty)
            || matches!(self, DataCellValue::List(items) if items.is_empty())
    }

    /// The text a cell paints: a number the way JavaScript prints it, a
    /// boolean as the localized word (`hk.dataTable.yes` / `no`; Vue
    /// paints an icon plus that hidden text), a list comma-joined.
    pub fn display(&self) -> String {
        match self {
            // The catalogue hangs its keys under `[components]`; every one
            // of the crate's existing call sites spells the key that way.
            DataCellValue::Boolean(true) => t("components.hk.dataTable.yes", "Yes").to_string(),
            DataCellValue::Boolean(false) => t("components.hk.dataTable.no", "No").to_string(),
            DataCellValue::Number(n) => format_number(*n),
            DataCellValue::Text(s) => s.clone(),
            DataCellValue::List(items) => items.join(", "),
            DataCellValue::Empty => String::new(),
        }
    }
}

/// A number the way JavaScript's `String(n)` prints it for the values a
/// table cell carries: an integral value without the trailing `.0`, a
/// non-finite one by name (`NaN` / `Infinity` — Vue's `String(NaN)`),
/// everything else through Rust's shortest round-trip form.
///
/// NOT `json_number_text`: that one is JSON's domain (no NaN, `0` for
/// non-finite) and this is JavaScript's `String()`. Known divergences,
/// both pinned in the tests: JavaScript switches to exponent notation at
/// 1e21 and above (`1e+21`) and below 1e-6 (`1e-7`); Rust's shortest form
/// spells both out in full.
fn format_number(n: f64) -> String {
    if n.is_nan() {
        return "NaN".to_string();
    }
    if n.is_infinite() {
        return if n > 0.0 { "Infinity" } else { "-Infinity" }.to_string();
    }
    if n == 0.0 || (n.fract() == 0.0 && n.abs() < 1e15) {
        // `-0.0` prints as `0` in JavaScript; Rust would keep the sign.
        format!("{}", n as i64)
    } else {
        format!("{}", n)
    }
}

/// One typed record (Vue: `HkDataRecord`).
#[derive(Clone, PartialEq, Debug)]
pub struct DataTableRecord {
    /// Stable row identity (Vue: `id` — the row key).
    pub id: String,
    /// The cells, addressed by field key.
    pub cells: Vec<(String, DataCellValue)>,
}

impl DataTableRecord {
    pub fn new(id: impl Into<String>) -> Self {
        Self {
            id: id.into(),
            cells: Vec::new(),
        }
    }

    pub fn cell(mut self, key: impl Into<String>, value: DataCellValue) -> Self {
        self.cells.push((key.into(), value));
        self
    }
}

/// The em dash an empty relation cell reads as (Vue's no-hook fallback).
pub const DATA_TABLE_EMPTY_RELATION: &str = "\u{2014}";

/// The text a record's cell carries for a field.
///
/// A RELATION field with no members (or no cell at all) reads as the em
/// dash, exactly Vue's fallback when the host supplies no hook; every
/// other missing key renders empty (Vue reads `undefined`). The three
/// "no members" spellings — no cell, `List([])`, `Empty` — agree; a
/// relation cell holding `Text("")` is a VALUE and stays empty. A record that
/// names the same key twice keeps the LAST value, as a JavaScript object
/// literal would.
pub fn data_table_cell_text(record: &DataTableRecord, field: &DataTableField) -> String {
    let found = record
        .cells
        .iter()
        .rev()
        .find(|(key, _)| key == &field.key)
        .map(|(_, value)| value);
    match found {
        // Every "no members" spelling (an empty list, an explicit Empty)
        // reads the same on a relation; other fields render blank as empty.
        Some(value) if value.is_blank() => {
            if field.field_type == DataTableFieldType::Relation {
                DATA_TABLE_EMPTY_RELATION.to_string()
            } else {
                String::new()
            }
        }
        Some(value) => value.display(),
        None if field.field_type == DataTableFieldType::Relation => {
            DATA_TABLE_EMPTY_RELATION.to_string()
        }
        None => String::new(),
    }
}

/// Project typed records onto the positional rows the Rust `Table` renders:
/// one `TableRow` per record, one cell per field, in field order.
pub fn data_table_rows(records: &[DataTableRecord], fields: &[DataTableField]) -> Vec<TableRow> {
    records
        .iter()
        .map(|record| {
            TableRow::new(
                fields
                    .iter()
                    .map(|field| data_table_cell_text(record, field))
                    .collect::<Vec<_>>(),
            )
            .key(record.id.clone())
        })
        .collect()
}

/// The header title Vue's default `header-<key>` control paints for a field:
/// the type glyph, a space, then the label. (Vue draws the glyph in its own
/// `<span>`; a text-only mirror joins them.)
pub fn data_table_header_title(field: &DataTableField) -> String {
    format!(
        "{} {}",
        field.field_type.glyph(),
        field.label.clone().unwrap_or_else(|| field.key.clone())
    )
}

#[define_props]
pub struct DataTableProps {
    /// The typed field model; order is column order (Vue: required `fields`).
    pub fields: Vec<DataTableField>,

    /// The records, rendered in the order given (Vue: `records`; a Vue host
    /// searches / filters / sorts BEFORE handing them over, and so must a
    /// Rust one — this mirror has no sort of its own).
    #[default]
    pub records: Vec<DataTableRecord>,

    /// Accessible caption (Vue: `caption`).
    pub caption: Option<String>,

    /// Size step (`hk-table-{size}`).
    #[default]
    pub size: TableSize,

    /// Draw cell borders (Vue: `bordered`).
    #[default]
    pub bordered: bool,

    /// Alternate row backgrounds (Vue: `striped`).
    #[default]
    pub striped: bool,

    /// Highlight the row under the pointer (Vue: `hover`).
    #[default]
    pub hover: bool,

    /// Pin the header row to the top of the scrolling container the HOST
    /// supplies (Vue: `stickyHeader`; see `TableProps::sticky_header`).
    #[default]
    pub sticky_header: bool,

    /// Vue's copy layer switch (Vue: `copyCells`, default `false` here and
    /// in Vue). Passed through to the composed table, which has no
    /// clipboard runtime wired on this side.
    #[default]
    pub copy_cells: bool,

    /// Empty-state text; `""` falls back to the table's own "No data"
    /// (Vue: `emptyText`).
    #[default]
    pub empty_text: String,

    /// Appended to the table host (Vue merges a consumer class onto the root).
    #[default]
    pub class: String,
}

/// The read-only typed grid, composed on [`Table`].
#[component]
pub fn DataTable(props: DataTableProps) -> Element {
    let columns: Vec<TableColumn> = props
        .fields
        .iter()
        .map(|field| TableColumn::new(field.key.clone(), data_table_header_title(field)))
        .collect();
    let rows = data_table_rows(&props.records, &props.fields);
    Table(TableProps {
        columns,
        rows,
        caption: props.caption.clone(),
        size: props.size,
        bordered: props.bordered,
        striped: props.striped,
        hover: props.hover,
        sticky_header: props.sticky_header,
        empty_text: props.empty_text.clone(),
        copy_cells: props.copy_cells,
        class: props.class.clone(),
        ..Default::default()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fields() -> Vec<DataTableField> {
        vec![
            DataTableField::new("name", DataTableFieldType::Text).label("Name"),
            DataTableField::new("size", DataTableFieldType::Number).label("Size"),
            DataTableField::new("ok", DataTableFieldType::Boolean),
            DataTableField::new("rel", DataTableFieldType::Relation).label("Rel"),
        ]
    }

    #[test]
    fn glyphs_match_the_vue_header() {
        // Vue: TYPE_GLYPH — every family, so both hosts decorate a column
        // identically.
        let all = [
            (DataTableFieldType::Text, "A"),
            (DataTableFieldType::Number, "#"),
            (DataTableFieldType::Select, "\u{25BE}"),
            (DataTableFieldType::MultiSelect, "\u{2630}"),
            (DataTableFieldType::Date, "\u{25F7}"),
            (DataTableFieldType::Boolean, "\u{2611}"),
            (DataTableFieldType::Status, "\u{25CF}"),
            (DataTableFieldType::Formula, "\u{192}"),
            (DataTableFieldType::Relation, "\u{21C4}"),
        ];
        for (field_type, glyph) in all {
            assert_eq!(field_type.glyph(), glyph, "{field_type:?}");
        }
    }

    #[test]
    fn header_title_is_glyph_space_label_and_falls_back_to_the_key() {
        let titled = data_table_header_title(&fields()[0]);
        assert_eq!(titled, "A Name");
        // `ok` carries no label: the key stands in, with no trailing space
        // (Vue: `label ?? key`)
        assert_eq!(data_table_header_title(&fields()[2]), "\u{2611} ok");
        let bare = DataTableField::new("x", DataTableFieldType::Text).label("");
        // an explicit empty label is a label: glyph, space, nothing
        assert_eq!(data_table_header_title(&bare), "A ");
    }

    #[test]
    fn records_project_positionally_in_field_order() {
        let record = DataTableRecord::new("r1")
            .cell("size", DataCellValue::Number(2.0))
            .cell("name", DataCellValue::Text("b".into()));
        let rows = data_table_rows(&[record], &fields());
        assert_eq!(rows.len(), 1);
        assert_eq!(rows[0].key.as_deref(), Some("r1"));
        // cells come out in FIELD order whatever order they were set in
        assert_eq!(rows[0].cells[0], "b");
        assert_eq!(rows[0].cells[1], "2");
        // a record without the key renders empty (Vue: undefined -> "")
        assert_eq!(rows[0].cells[2], "");
    }

    #[test]
    fn a_duplicate_key_keeps_the_last_value_like_an_object_literal() {
        let field = DataTableField::new("n", DataTableFieldType::Number);
        let record = DataTableRecord::new("r1")
            .cell("n", DataCellValue::Number(1.0))
            .cell("n", DataCellValue::Number(2.0));
        assert_eq!(data_table_cell_text(&record, &field), "2");
    }

    #[test]
    fn an_empty_relation_reads_as_the_dash_like_vue() {
        let rel = DataTableField::new("rel", DataTableFieldType::Relation);
        // no cell at all
        assert_eq!(
            data_table_cell_text(&DataTableRecord::new("r1"), &rel),
            "\u{2014}"
        );
        // an explicitly empty list
        let empty = DataTableRecord::new("r1").cell("rel", DataCellValue::List(vec![]));
        assert_eq!(data_table_cell_text(&empty, &rel), "\u{2014}");
        // the third spelling: an explicit Empty cell
        let blank = DataTableRecord::new("r1").cell("rel", DataCellValue::Empty);
        assert_eq!(data_table_cell_text(&blank, &rel), "\u{2014}");
        // a relation cell holding an empty TEXT is a value, not a blank
        let text = DataTableRecord::new("r1").cell("rel", DataCellValue::Text(String::new()));
        assert_eq!(data_table_cell_text(&text, &rel), "");
        // a non-relation list field with no members reads empty, not a dash
        let tags = DataTableField::new("tags", DataTableFieldType::MultiSelect);
        let no_tags = DataTableRecord::new("r1").cell("tags", DataCellValue::List(vec![]));
        assert_eq!(data_table_cell_text(&no_tags, &tags), "");
    }

    #[test]
    fn cell_text_follows_the_vue_display_rules() {
        assert_eq!(DataCellValue::Number(10.0).display(), "10");
        assert_eq!(DataCellValue::Number(1.5).display(), "1.5");
        // the words come from the i18n catalogue
        assert_eq!(DataCellValue::Boolean(true).display(), "Yes");
        assert_eq!(DataCellValue::Boolean(false).display(), "No");
        // the relation / multi-select fallback joins with ", "
        assert_eq!(
            DataCellValue::List(vec!["t1".into(), "t2".into()]).display(),
            "t1, t2"
        );
        assert_eq!(DataCellValue::Empty.display(), "");
    }

    #[test]
    fn the_boolean_words_resolve_from_the_catalogue_not_the_fallback() {
        // The catalogue hangs its keys under [components]; a lookup that
        // drops that prefix silently falls back to English in EVERY locale,
        // which is the shape of a localization that never happened (the
        // English test above cannot tell the two apart). Install a real
        // context (the thread-local starts empty) and read the words through
        // the catalogue in two languages.
        hikari_i18n::provide_i18n(hikari_i18n::Language::English, hikari_i18n::I18nKeys::new());
        assert_eq!(DataCellValue::Boolean(true).display(), "Yes");
        assert_eq!(DataCellValue::Boolean(false).display(), "No");
        hikari_i18n::provide_i18n(
            hikari_i18n::Language::ChineseSimplified,
            hikari_i18n::I18nKeys::new(),
        );
        // the translated word, not the English fallback
        assert_eq!(DataCellValue::Boolean(true).display(), "\u{662F}");
        assert_eq!(DataCellValue::Boolean(false).display(), "\u{5426}");
        // the bare (unprefixed) spelling does not resolve: the prefix is load-bearing
        assert_eq!(hikari_i18n::t("hk.dataTable.yes", "fallback"), "fallback");
    }

    #[test]
    fn number_text_matches_javascript_string_for_the_edge_cases() {
        for (n, want) in [(1e20, "100000000000000000000"), (-2.5, "-2.5"), (-0.0, "0")] {
            assert_eq!(DataCellValue::Number(n).display(), want, "for {n}");
        }
        assert_eq!(DataCellValue::Number(f64::NAN).display(), "NaN");
        assert_eq!(DataCellValue::Number(f64::INFINITY).display(), "Infinity");
        // The two pinned divergences: JavaScript would say `1e+21` and
        // `1e-7`; Rust's shortest form spells both out.
        assert_eq!(
            DataCellValue::Number(1e21).display(),
            "1000000000000000000000"
        );
        assert_eq!(DataCellValue::Number(1e-7).display(), "0.0000001");
    }

    #[test]
    fn the_mirror_composes_the_table_with_glyph_headers() {
        let html = DataTable(DataTableProps {
            fields: fields(),
            records: vec![
                DataTableRecord::new("r1").cell("name", DataCellValue::Text("Ada".into())),
            ],
            copy_cells: true,
            ..Default::default()
        })
        .render_to_html();
        // the header carries every field's glyph, in order
        assert!(html.contains("A Name"));
        assert!(html.contains("# Size"));
        assert!(html.contains("\u{21C4} Rel"));
        // the one record's cell is in the body
        assert!(html.contains("Ada"));
        assert!(html.contains("hk-table"));
        // and the composed table is a data table (its host class)
        assert!(html.contains("hk-table-host"));
    }

    #[test]
    fn every_table_prop_is_passed_through_not_dropped() {
        // The mirror is pure composition, so a prop it forgets to hand the
        // table is dropped SILENTLY — the default render is identical. Pin
        // each pass-through with a non-default value and the table-side
        // signature it must produce.
        let html = DataTable(DataTableProps {
            fields: fields(),
            caption: Some("Fleet".into()),
            size: TableSize::Small,
            bordered: true,
            striped: true,
            hover: true,
            sticky_header: true,
            copy_cells: true,
            empty_text: "Nothing to show".into(),
            class: "probe-host".into(),
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            "hk-table-sm",
            "hk-table-bordered",
            "hk-table-striped",
            "hk-table-hover",
            "hk-table-sticky-header",
            "data-copy-cells",
            "probe-host",
            "Fleet",
            "Nothing to show",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
    }

    #[test]
    fn the_styled_registration_is_pure_composition() {
        assert_eq!(DataTableComponent::styles(), "");
        assert_eq!(DataTableComponent::name(), "data-table");
    }
}
