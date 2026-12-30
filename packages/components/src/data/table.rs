// hi-components/src/data/table.rs
// Table — mirror of the canonical Vue `HkTable` (column definitions,
// tri-state sort, selection, row-actions column, drag grip column, empty
// state).
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkTable.scss`, vendored under
// `src/styles/vue-mirror/` and guarded by `tests/vue_mirror_drift_tests.rs`),
// compiled with `no_hash` so the `.hk-table*` / `.hk-text-*` class names are
// literal and identical in both forms. DOM contract (mirrors the Vue render
// output; the `sections` branch is Vue-only — see the deltas):
//
//   div.hk-table-host [host class]
//     div.hk-table-wrapper
//       table.hk-table hk-table-{size} [.hk-table-bordered] [.hk-table-striped]
//             [.hk-table-hover] [.hk-table-draggable] [data-copy-cells]
//         caption.hk-table-sr-only?                 (caption)
//         thead
//           tr.hk-table-header-row
//             th.hk-table-header-cell.hk-table-drag-col   (draggable; width 36px)
//             th.hk-table-header-cell                      (selectable; width 40px)
//               label.hk-table-checkbox-label
//                 input.hk-table-checkbox-input
//                       [type=checkbox] [checked] [aria-checked=mixed]
//                 span.hk-table-checkbox.hk-table-checkbox-md
//                      [.hk-table-checkbox-checked]
//                   span[style="display:contents"]         (✓ svg markup)
//             th.hk-table-header-cell [.hk-text-{align}]
//                 [.hk-table-header-sortable] [.hk-table-header-sorted]
//                 (singleLine: width+min-width declarations; nowrap is
//                  every header cell's baseline)
//               span.hk-table-header-label {title}
//               span[style="display:contents"]             (▲ sort svg markup)
//             th.hk-table-header-cell.hk-table-manage-head (manageable; width 36px)
//               span.hk-table-sr-only {Row actions}
//         tbody.hk-table-body
//           tr.hk-table-row                                (key = row key)
//             td.hk-table-cell.hk-table-drag-cell          (draggable)
//               span.hk-table-drag-handle role=button tabindex=0
//                    [aria-label] [title] [aria-keyshortcuts]
//                    [aria-disabled] [data-disabled]
//                 svg.lucide.lucide-grip-vertical-icon.lucide-grip-vertical
//             td.hk-table-cell                             (selectable; width 40px)
//               label.hk-table-checkbox-label …            (same checkbox shape)
//             td.hk-table-cell [.hk-text-{align}] [data-copy-cell] [title={copy hint}] {cell text}
//                 singleLine columns: [.hk-table-cell-singleline]
//                 (style: max-width/min-width) [title={full value}]
//             td.hk-table-cell.hk-table-manage-cell        (manageable)
//               button.hk-icon-button …                    (⋯ trigger)
//           ── or, with no rows ──
//           tr > td.hk-table-empty colspan={total_columns} {empty content}
//           ── or, with `sections` (Vue-only; see deltas) ──
//           tbody.hk-table-body.hk-table-section-body [data-section-key]
//             tr.hk-table-section-row
//               th.hk-table-section-cell [scope=rowgroup] [colspan={total_columns}]
//                 span.hk-table-section-label? {section label}
//                 …                                      (`section` slot content)
//             tr.hk-table-row …                          (that section's rows)
//           tbody.hk-table-body                          (when every section is empty)
//             tr > td.hk-table-empty [colspan={total_columns}]
//
// State contract (the tairitsu 0.5.22 limit this wave works under, ledger
// L48): Vue keeps `sortKey` / `sortDirection` / `selectedRowKeys` in local
// `ref`s. `use_signal` allocates a fresh signal per render and `use_state`
// shares ONE slot per component type, so BOTH are unavailable here: the three
// values are CONTROLLED props (`sort_column` + `sort_direction`,
// `selected_keys`) and every transition leaves through a callback
// (`on_sort_change`, `on_selected_change`, `on_reorder`, `on_manage`). The
// mirror stores nothing itself.
//
// Deltas vs Vue (documented, not accidental):
//   * NO pagination shell: the canonical component has no pagination prop
//     and no pager in its markup. Paging stays a separate concern
//     (`data/pagination.rs` here; there is no Vue pager component).
//     Sticky headers and pinned columns are NO LONGER a delta — they moved
//     upstream (2026-12-19) and this mirror carries them too:
//     see [`TableProps::sticky_header`] and [`TableColumn::sticky`].
//   * the wrapper's overlay scrollbar is not attached (no scrollbar runtime
//     this wave); the sheet hides the native rail
//     (`.hk-table-wrapper { scrollbar-width: none }`) because Vue mounts the
//     shared overlay scrollbar, so a wide table scrolls with an invisible
//     rail.
//   * `copy_cells` defaults to FALSE (Vue: true). Vue's click-to-copy layer
//     runs the clipboard-with-toast runtime; with no clipboard handle in this
//     wave the honest default is the sheet's opt-out branch (plain selectable
//     text). Setting it true applies Vue's affordance (no-select cells + the
//     `pointer` cursor; the COPY semantics live in the `title` hint) — the
//     host owns the click handling. The cursor rides the
//     `data-copy-cell` marker, emitted for exactly the cells whose background
//     click copies (copyable column, non-empty text), so the pointer and the
//     `title` hint advertise the same predicate Vue uses (2026-11-07).
//   * no per-cell slot content (Vue: `slots[\`cell-${key}\`]`): a cell is
//     text ([`TableRow::cells`]); the `title` copy hint and the
//     `data-copy-cell` cursor marker are emitted for text cells only, exactly
//     Vue's default branch. Whitespace definitions differ from JS in exactly
//     two code points (`str::trim` drops U+0085 but keeps U+FEFF; JS
//     `String.trim` does the reverse), which can only matter for a cell made
//     solely of one of those invisible characters.
//   * `draggable` mirrors the grip column, the inert-while-sorted rule and
//     the keyboard twin (ArrowUp/ArrowDown on the focused handle emits
//     `reorder`). The POINTER engine (ghost clone, FLIP shift, pointer
//     capture, live strip measurement) is not mirrored — it needs
//     per-instance refs + measurement, which tairitsu 0.5.22 does not expose.
//   * `sections` (grouped tables: ONE `<thead>` + one `<tbody>` per section
//     with a `<th scope="rowgroup">` band, sorting WITHIN a section,
//     selection ACROSS the whole table, and FLAT reorder indices) is
//     Vue-only for now: the section model + band render are not carried in
//     this wave. The controlled-state half needs no DOM state (the keyboard
//     reorder already emits flat pairs); only the section-clamped POINTER
//     strip needs per-section DOM query/clamp state, and that engine is
//     already unmirrored above.
//   * SPAN ROWS (2026-12-19) are Vue-only like `sections`: a row carrying
//     Vue's `HkTableRowSpanField` marker renders its start-pinned identity
//     cells normally and ONE cell across the rest, fed by the `span-row`
//     slot — a summary / not-applicable band that the column model cannot
//     express. This mirror has neither: a row here is always
//     `columns.len()` text cells.
//   * CUSTOM COLUMN HEADERS (2026-12-20) are Vue-only too: the
//     `header-<key>` slot takes over a column's header LABEL only (the th,
//     its classes, the sticky inset and the sort click stay the table's),
//     which is what a composing consumer needs to draw a field-type icon or
//     a per-column menu. A header here is plain `TableColumn::title` text.
//   * DATATABLE (2026-12-20) composes THIS table on both sides: Vue's
//     `HkDataTable` and the Rust `DataTable` mirror (`data_table.rs`) both
//     hand it positional rows and glyph-prefixed titles. The mirror is
//     read-only — formulas, editing, sort, search, filters and the
//     relation hook stay Vue-only (see its own header).
//   * `manageable` is a boolean (render the column) and the per-row verdict
//     rides [`TableRow::manage`]: Vue's gate is `boolean | (row) => boolean |
//     "disabled"`, and a function prop cannot be a `PartialEq` props field.
//   * `HkRowActions` is not mirrored in this wave: the trigger is the
//     mirrored `IconButton` (ghost / 28) whose default slot carries the bare
//     lucide `MoreHorizontal` `<svg>` — the same button `HkRowActions` renders.
//   * `on_manage` emits the resolved row KEY and `on_selected_change` the
//     selected KEYS (Vue emits row objects, plus the opener element for
//     `manage`).
//   * `TableRow::key` is Vue's `rowKey` read; absent, the DISPLAY index is
//     the identity (Vue's `String(index)` fallback) — so an active sort
//     re-identifies unkeyed rows, exactly like Vue.
//   * a header checkbox reports the third selection state as
//     `aria-checked="mixed"` when only some displayed rows are selected
//     (Vue paints a binary checkbox and has no mixed state).
//
// MIGRATION (this file replaces the legacy `Table`; the exported names
// `Table` / `TableProps` / `TableComponent` and [`TableSize`] are kept so
// `styled.rs` and `prelude.rs` keep resolving):
//   * `data: Vec<Vec<String>>` (positional cell grid) →
//     `rows: Vec<TableRow>` (`TableRow::cells` stays positional and gains the
//     optional row key + the manage verdict).
//   * `columns: Vec<ColumnDef>` → `columns: Vec<TableColumn>` (Vue's
//     `Column`: key / title / width / sortable / align / copyable). A legacy
//     [`ColumnDef`] converts through `From`; its `fixed` / `filterable` /
//     `resizable` / `min_width` / `max_width` fields have no rule in the
//     canonical sheet and are dropped.
//   * `hoverable` → `hover` (Vue's prop name); the legacy `TableAlign` enum is
//     gone — a column carries `Option<ColumnAlign>` and the cell emits Vue's
//     `hk-text-{align}` (NOT the legacy `hk-align-*` names).
//   * `filters: TableFilters` + `on_filter_change` are GONE: `HkTable` has no
//     column filtering (`HkFilterBar` is the filter surface). `TableFilters`
//     disappears with them.
//   * `sort_column` / `sort_direction` keep their names but are now CONTROLLED
//     inputs; `on_sort_change` carries Vue's tri-state cycle
//     (asc → desc → unsorted).
//   * `empty_text` default is Vue's `""` and resolves through i18n
//     (`hikari::table.noData`, "No data") — the legacy literal
//     `"No data available"` is retired.
//   * the legacy `sort_data` comparator parsed cells as `f64` first; the Vue
//     comparator compares the values as they are, so a numeric column must be
//     formatted for lexicographic order (zero padded), exactly like the Vue
//     form.
//   * new on this face: `selectable` + `selected_keys` + `on_selected_change`,
//     `draggable` + `on_reorder`, `manageable` + `on_manage`, `caption`,
//     `copy_cells`, and the `empty` slot.

use hikari_i18n::t;

use crate::basic::{IconButton, IconButtonProps, IconButtonSize, IconButtonVariant};
use crate::data::column::{ColumnAlign, ColumnDef};
use crate::data::sort::{SortConfig, SortDirection};
use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct TableComponent;

// ── static SVG markup the sheet styles ────────────────────────────────────
// The checkbox tick and the sort chevron still ride `dangerous_inner_html` on
// a paint-inert `display:contents` host: their Vue markup carries no class
// pair a real element tree would have to reproduce beyond the sheet class, and
// the host is what puts them in the SVG namespace (ledger L49). The drag grip
// and the row-actions ellipsis are real `svg` element trees below — tairitsu
// 0.6 creates SVG-only tag names in the SVG namespace, so they serialize as
// the exact Vue child list with no wrapper. The classes are byte-identical to
// the Vue markup so the mirrored sheet styles them.
const CHECK_SVG: &str = r#"<svg class="hk-table-checkbox-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>"#;
const SORT_ICON_SVG: &str = r#"<svg class="hk-table-sort-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>"#;
const SORT_ICON_DESC_SVG: &str = r#"<svg class="hk-table-sort-icon hk-table-sort-icon-desc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>"#;

/// A raw lucide glyph as a real `svg` element tree (Vue's bare
/// `<GripVertical size={14}/>` / `<MoreHorizontal size={14}/>`).
///
/// The frame is lucide's 24-unit one and the body comes straight from the
/// packed glyph archive, so the Rust picture and the Vue module cannot drift:
/// `lucide_name` is the library's own module name (which is NOT always the
/// `MdiIcon` Display string — `DotsHorizontal` draws lucide `ellipsis`), and
/// only the class pair derives from it.
fn table_lucide_svg(icon: MdiIcon, lucide_name: &str, size: u32) -> Element {
    let mut svg = VElement::new("svg")
        .attr("xmlns", "http://www.w3.org/2000/svg")
        .attr("width", size.to_string())
        .attr("height", size.to_string())
        .attr("viewBox", "0 0 24 24")
        .attr("fill", "none")
        .attr("stroke", "currentColor")
        .attr("stroke-width", "2")
        .attr("stroke-linecap", "round")
        .attr("stroke-linejoin", "round")
        .class(format!(
            "lucide lucide-{lucide_name}-icon lucide-{lucide_name}"
        ))
        .attr("aria-hidden", "true");
    if let Some(data) = hikari_icons::get(&icon.to_string()) {
        for element in data.elements {
            let mut child = VElement::new(element.tag);
            for &(key, value) in element.attributes {
                child = child.attr(key, value);
            }
            svg = svg.child(VNode::Element(Box::new(child)));
        }
    }
    VNode::Element(Box::new(svg))
}

/// Vue's drag handle: `<GripVertical size={14} aria-hidden="true"/>` — lucide's
/// own six-dot geometry directly inside `span.hk-table-drag-handle`.
fn table_grip_vertical_icon() -> Element {
    table_lucide_svg(MdiIcon::GripVertical, "grip-vertical", 14)
}

/// Vue's row-actions glyph: `<MoreHorizontal size={14}/>` — the bare `svg`
/// default-slot child of `span.hk-icon-button-icon`.
fn table_row_actions_icon() -> Element {
    table_lucide_svg(MdiIcon::DotsHorizontal, "ellipsis", 14)
}

/// The paint-inert host every SVG glyph hangs on (`dangerous_inner_html`
/// suppresses an element's own children, so the markup cannot sit beside a
/// sibling).
fn svg_host(markup: &'static str) -> Element {
    VNode::Element(Box::new(
        VElement::new("span")
            .style("display:contents")
            .dangerous_inner_html(markup),
    ))
}

/// Size step (Vue: `sm | md | lg`, default `md`). The identifiers are the
/// pre-mirror ones (public call sites pass `TableSize::Medium`); the emitted
/// class is Vue's `hk-table-{size}` exactly.
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum TableSize {
    Small,
    #[default]
    Medium,
    Large,
}

impl TableSize {
    /// The `hk-table-{size}` modifier exactly as Vue emits it.
    pub fn class_name(self) -> &'static str {
        match self {
            TableSize::Small => "hk-table-sm",
            TableSize::Medium => "hk-table-md",
            TableSize::Large => "hk-table-lg",
        }
    }
}

/// Which edge a column pins to (Vue: `Column.sticky`). LOGICAL, not
/// physical: the sheet resolves it through `inset-inline-start` /
/// `inset-inline-end`, so an RTL host mirrors for free.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum ColumnSticky {
    /// Pin to the inline-start edge (left in LTR, right in RTL).
    Start,
    /// Pin to the inline-end edge (right in LTR, left in RTL).
    End,
}

impl ColumnSticky {
    /// The value the sheet keys its edge rules on (`data-sticky`).
    pub fn as_data(self) -> &'static str {
        match self {
            ColumnSticky::Start => "start",
            ColumnSticky::End => "end",
        }
    }
}

/// One column definition (Vue: the `Column` interface).
#[derive(Clone, PartialEq, Debug)]
pub struct TableColumn {
    /// The cell key: Vue reads `row[key]`, the mirror reads the cell at this
    /// column's POSITION (rows are positional, see the header migration).
    pub key: String,

    /// The header label (`hk-table-header-label`).
    pub title: String,

    /// `style="width: …"` on the header cell, verbatim (Vue: `width`).
    pub width: Option<String>,

    /// Click-to-sort eligibility (OR'd with the table-level `sortable`).
    pub sortable: bool,

    /// Cell/header alignment (Vue: `align`, default none). Emitted as the
    /// sheet's `hk-text-{left,center,right}` helper.
    pub align: Option<ColumnAlign>,

    /// Whether a text cell participates in the click-to-copy layer (Vue
    /// default true; only consulted while `TableProps::copy_cells` is on).
    pub copyable: bool,

    /// 2026-12-05 user ruling (Vue: `singleLine`): identity/label columns
    /// never wrap. The cell renders ONE line — text past `width` clips to
    /// an ellipsis (the full value rides the cell's hover `title`) and the
    /// header label stays on one line too. Pair with `width`: without that
    /// bound there is nothing to clip against.
    pub single_line: bool,

    /// Floor for a `singleLine` column (`min-width` on the column's th and
    /// td; Vue: `minWidth`). Read only together with `single_line`.
    pub min_width: Option<String>,

    /// Pin this column to an edge of the horizontal scrollport while the
    /// table pans (Vue: `sticky`; 2026-12-19 user ruling — sticky belongs
    /// UPSTREAM, so a comparison table's identity columns stop being a
    /// per-host copy).
    ///
    /// The edge is LOGICAL: the sheet resolves it through
    /// `inset-inline-start` / `inset-inline-end`, so an RTL host pins the
    /// same columns at the mirrored side with no call-site change. Pins
    /// STACK: consecutive columns pinned to one edge accumulate the
    /// preceding ones' `width`, so a two-column identity block pins as a
    /// block. Pair the flag with `width` — the offset has to know how wide
    /// the previous pin is.
    pub sticky: Option<ColumnSticky>,
}

impl Default for TableColumn {
    fn default() -> Self {
        Self {
            key: String::new(),
            title: String::new(),
            width: None,
            sortable: false,
            align: None,
            // Vue's `copyable` default is true, so it cannot be derived.
            copyable: true,
            single_line: false,
            min_width: None,
            sticky: None,
        }
    }
}

impl TableColumn {
    pub fn new(key: impl Into<String>, title: impl Into<String>) -> Self {
        Self {
            key: key.into(),
            title: title.into(),
            ..Default::default()
        }
    }

    pub fn width(mut self, width: impl Into<String>) -> Self {
        self.width = Some(width.into());
        self
    }

    pub fn single_line(mut self, single_line: bool) -> Self {
        self.single_line = single_line;
        self
    }

    pub fn min_width(mut self, min_width: impl Into<String>) -> Self {
        self.min_width = Some(min_width.into());
        self
    }

    pub fn sticky(mut self, sticky: ColumnSticky) -> Self {
        self.sticky = Some(sticky);
        self
    }

    pub fn sortable(mut self, sortable: bool) -> Self {
        self.sortable = sortable;
        self
    }

    pub fn align(mut self, align: ColumnAlign) -> Self {
        self.align = Some(align);
        self
    }

    pub fn copyable(mut self, copyable: bool) -> Self {
        self.copyable = copyable;
        self
    }
}

/// The bridge for a legacy [`ColumnDef`] column: the overlapping fields map
/// one-to-one and the ones the canonical sheet has no rule for are dropped
/// (see the header migration).
impl From<ColumnDef> for TableColumn {
    fn from(column: ColumnDef) -> Self {
        Self {
            key: column.column_key,
            title: column.title,
            width: column.width,
            sortable: column.sortable,
            align: Some(column.align),
            copyable: true,
            single_line: false,
            min_width: None,
            // The legacy ColumnDef has no pin flag; the canonical sheet's
            // rule is the one the migration is moving onto.
            sticky: None,
        }
    }
}

/// The per-row row-actions verdict (Vue: the `manageable` gate's return).
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum TableManageMode {
    /// The ⋯ trigger renders and activates.
    #[default]
    On,
    /// The trigger renders but refuses activation (read-only rows keep the
    /// affordance where actions would live).
    Disabled,
    /// No trigger at all — Vue renders an empty cell (a row without actions
    /// gets no ⋯, not a dead button).
    Off,
}

impl TableManageMode {
    /// Whether the cell carries the trigger (Vue: `mode !== "off"`).
    pub fn renders_trigger(self) -> bool {
        !matches!(self, TableManageMode::Off)
    }

    /// Whether the rendered trigger refuses activation.
    pub fn is_disabled(self) -> bool {
        matches!(self, TableManageMode::Disabled)
    }
}

/// One data row. `cells` stays POSITIONAL (index-aligned with
/// [`TableProps::columns`]) — the legacy `Vec<Vec<String>>` shape — and gains
/// Vue's row identity plus the manage verdict.
#[derive(Clone, PartialEq, Debug, Default)]
pub struct TableRow {
    /// The row identity (Vue: `row[rowKey]`). `None` falls back to the
    /// DISPLAY index, exactly Vue's `String(index)`.
    pub key: Option<String>,

    /// Cell text, index-aligned with `columns`; a short row leaves the
    /// trailing cells empty (the sort comparator treats them as `null`, which
    /// Vue sorts LAST in both directions).
    pub cells: Vec<String>,

    /// This row's row-actions verdict (Vue: the per-row gate result).
    pub manage: TableManageMode,
}

impl TableRow {
    /// Build a row from positional cells (`&str` and `String` both work).
    pub fn new<S: Into<String>>(cells: Vec<S>) -> Self {
        Self {
            cells: cells.into_iter().map(Into::into).collect(),
            ..Default::default()
        }
    }

    pub fn key(mut self, key: impl Into<String>) -> Self {
        self.key = Some(key.into());
        self
    }

    pub fn manage(mut self, manage: TableManageMode) -> Self {
        self.manage = manage;
        self
    }
}

/// The three-way selection state of a key set (the header checkbox's
/// binary `checked` plus the mixed state the sheet has no rule for).
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum TableSelectionState {
    #[default]
    None,
    Partial,
    All,
}

impl TableSelectionState {
    /// Vue's `allChecked`: every displayed row is selected (and there is at
    /// least one row).
    pub fn is_all(self) -> bool {
        matches!(self, TableSelectionState::All)
    }

    /// The header input's `aria-checked` token: `true` / `mixed` / absent
    /// (Vue emits no state of its own — see the header delta).
    pub fn aria_checked(self) -> Option<&'static str> {
        match self {
            TableSelectionState::All => Some("true"),
            TableSelectionState::Partial => Some("mixed"),
            TableSelectionState::None => None,
        }
    }
}

/// Vue's `reorder(fromIndex, toIndex)` payload.
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub struct TableReorder {
    pub from: usize,
    pub to: usize,
}

// ── pure helpers (the geometry/identity math this component runs on) ──────

/// Vue's `getRowKey(row, index)`.
pub fn table_row_key(row: &TableRow, index: usize) -> String {
    row.key.clone().unwrap_or_else(|| index.to_string())
}

/// The sheet's alignment helper class for a column (Vue emits `hk-text-*`,
/// the legacy `hk-align-*` names are retired).
pub fn table_cell_align_class(align: Option<ColumnAlign>) -> Option<&'static str> {
    match align {
        Some(ColumnAlign::Left) => Some("hk-text-left"),
        Some(ColumnAlign::Center) => Some("hk-text-center"),
        Some(ColumnAlign::Right) => Some("hk-text-right"),
        None => None,
    }
}

/// A column `width`/`min_width` value may arrive as a bare CSS value
/// (`"200px"` — the Vue contract, what `style="width: …"` means) or as a
/// full declaration (`"width:12rem"` — the crate's legacy passthrough
/// convention, which the flag-less th path emits verbatim). A singleLine
/// composition WRAPS the value into a declaration, so a wrapped input
/// must be stripped to its value side first — otherwise the emitted
/// attribute nests declarations and silently parses as garbage (no clip
/// bound). Everything after the first colon is the value; bare values
/// carry no colon and pass through untouched.
fn singleline_style_value(raw: &str) -> &str {
    match raw.split_once(':') {
        Some((_declaration, value)) => value.trim(),
        None => raw,
    }
}

/// The header `style` attribute for one column. Columns without
/// `single_line` keep the legacy passthrough (the `width` string as the
/// whole attribute, exactly as before this helper existed); a
/// `singleLine` column composes its clip bound and floor the way Vue's
/// style object does — `width` stays the header's `width` declaration,
/// `min_width` appends `min-width`, and absent members drop out.
fn table_singleline_header_style(column: &TableColumn) -> Option<String> {
    if !column.single_line {
        // The Vue contract spells `width` as a BARE value (`width: "160px"`,
        // rendered as `style={{ width: col.width }}`), so it has to COMPOSE a
        // declaration. Returning the raw string was measured to drop the prop
        // entirely: the vdom's `Style::from` skips an entry with no colon, so a
        // bare value rendered NO style attribute at all while Vue rendered
        // `width:160px`. A full declaration (this crate's legacy
        // `width:12rem`) passes through unchanged, so its bytes never move.
        return non_empty(column.width.as_deref()).map(table_width_declaration);
    }
    let mut declarations: Vec<String> = Vec::new();
    if let Some(width) = non_empty(column.width.as_deref()) {
        declarations.push(format!("width:{}", singleline_style_value(width)));
    }
    if let Some(min_width) = non_empty(column.min_width.as_deref()) {
        declarations.push(format!("min-width:{}", singleline_style_value(min_width)));
    }
    (!declarations.is_empty()).then(|| declarations.join(";"))
}

/// The body-cell `style` attribute for one column (singleLine clip:
/// `max-width` bound + `min-width` floor; `None` keeps the td styleless).
fn table_singleline_cell_style(column: &TableColumn) -> Option<String> {
    if !column.single_line {
        return None;
    }
    let mut declarations: Vec<String> = Vec::new();
    if let Some(width) = non_empty(column.width.as_deref()) {
        declarations.push(format!("max-width:{}", singleline_style_value(width)));
    }
    if let Some(min_width) = non_empty(column.min_width.as_deref()) {
        declarations.push(format!("min-width:{}", singleline_style_value(min_width)));
    }
    (!declarations.is_empty()).then(|| declarations.join(";"))
}

/// The inline style for a column's cell (header or body): the singleLine
/// bounds plus, for a pinned column, its logical inset.
///
/// `offset` is the accumulated width of the preceding columns pinned to
/// the SAME edge (see `table_sticky_offsets`): a pin STACKS, so the second
/// column of a two-column identity block starts where the first ends.
fn table_cell_style(
    column: &TableColumn,
    sticky_offset: Option<f64>,
    header: bool,
    headerless: bool,
) -> Option<String> {
    let mut declarations: Vec<String> = Vec::new();
    // The header keeps the column's `width` declaration (the body carries the
    // singleLine clip bounds instead); the two are NOT interchangeable — see
    // `table_singleline_header_style`. Under `headerless` there is no header
    // row to size an auto-layout column, so the FIRST body cell is what the
    // engine measures: the td then carries the header's sizing itself, or
    // every column collapses to content width (mirrors the Vue td rule).
    // A singleLine BODY cell keeps its `max-width` clip on top of it: a
    // nowrap cell's min-content is its full text width, which `width` alone
    // cannot cap — without the bound the column would grow instead of
    // ellipsizing (the header needs no bound: its label is short and nowrap).
    let mut sizing = if header {
        table_singleline_header_style(column)
    } else if headerless {
        // Vue's headerless body cell carries `width` for every column, plus
        // `maxWidth`/`minWidth` ONLY for a singleLine column (a plain column
        // wraps inside its width; a max-width would be a drift from the Vue
        // td style object). Mirror exactly that shape.
        let mut clip: Vec<String> = Vec::new();
        if let Some(width) = non_empty(column.width.as_deref()) {
            let value = singleline_style_value(width);
            if column.single_line {
                clip.push(format!("max-width:{value};width:{value}"));
            } else {
                clip.push(format!("width:{value}"));
            }
        }
        if column.single_line {
            if let Some(min_width) = non_empty(column.min_width.as_deref()) {
                clip.push(format!("min-width:{}", singleline_style_value(min_width)));
            }
        }
        (!clip.is_empty()).then(|| clip.join(";"))
    } else {
        table_singleline_cell_style(column)
    };
    if let Some(sizing) = sizing.take() {
        declarations.push(sizing);
    }
    if let Some(edge) = column.sticky {
        let property = match edge {
            ColumnSticky::Start => "inset-inline-start",
            ColumnSticky::End => "inset-inline-end",
        };
        // The host's own inset token wins when set, so a table pinned under
        // chrome can lift both edges together; the accumulated offset is the
        // fallback.
        declarations.push(format!(
            "{}:calc(var(--hk-table-sticky-inset-{},0px) + {}px)",
            property,
            edge.as_data(),
            sticky_offset.unwrap_or(0.0)
        ));
    }
    (!declarations.is_empty()).then(|| declarations.join(";"))
}

/// Each column's accumulated offset from its own pinned edge (mirrors the
/// Vue half's `stickyOffsets`: consecutive pins on one edge stack, the two
/// edges keep independent running totals, and `width` is parsed as CSS px).
fn table_sticky_offsets(columns: &[TableColumn]) -> Vec<Option<f64>> {
    let mut start = 0.0_f64;
    let mut end = 0.0_f64;
    columns
        .iter()
        .map(|column| match column.sticky {
            None => None,
            Some(ColumnSticky::Start) => {
                let offset = start;
                start += css_px_width(column.width.as_deref());
                Some(offset)
            }
            Some(ColumnSticky::End) => {
                let offset = end;
                end += css_px_width(column.width.as_deref());
                Some(offset)
            }
        })
        .collect()
}

/// A column `width` parsed to px for the sticky stacking sum. Non-px
/// spellings (`12rem`, `10%`) contribute 0: the sheet still pins them, the
/// neighbour simply does not know their exact width — the same caveat the
/// Vue half carries.
fn css_px_width(raw: Option<&str>) -> f64 {
    raw.and_then(|value| value.trim().strip_suffix("px"))
        .and_then(|number| number.trim().parse::<f64>().ok())
        .unwrap_or(0.0)
}

/// The `style` declaration for a column `width`, whatever spelling it
/// arrived in: the Vue contract's bare value (`160px`) composes a
/// `width:` declaration, and this crate's legacy full declaration
/// (`width:12rem`) passes through so its bytes never move.
fn table_width_declaration(raw: &str) -> String {
    format!("width:{}", singleline_style_value(raw))
}
fn non_empty(value: Option<&str>) -> Option<&str> {
    value.filter(|candidate| !candidate.trim().is_empty())
}

/// Vue's `sortedRows` comparator, cell by cell.
///
/// The `null` arms are deliberately NOT direction-flipped (Vue returns `1` /
/// `-1` before it ever multiplies by `dir`), so a missing cell sinks to the
/// bottom in BOTH directions; `SortDirection::None` is "no arrangement" and
/// compares equal because Vue never calls the comparator then.
pub fn table_compare_cells(
    a: Option<&str>,
    b: Option<&str>,
    direction: SortDirection,
) -> std::cmp::Ordering {
    use std::cmp::Ordering;
    match direction {
        SortDirection::None => Ordering::Equal,
        SortDirection::Ascending | SortDirection::Descending => {
            let descending = direction == SortDirection::Descending;
            match (a, b) {
                (None, None) => Ordering::Equal,
                (None, Some(_)) => Ordering::Greater,
                (Some(_), None) => Ordering::Less,
                (Some(a_value), Some(b_value)) => {
                    // Vue compares the RAW cell values, so two numbers order
                    // numerically ("9" < "30"). Rows are strings here, so a
                    // pair that both parse as numbers compares that way and
                    // everything else falls back to lexicographic order.
                    let ordering =
                        match (a_value.trim().parse::<f64>(), b_value.trim().parse::<f64>()) {
                            (Ok(a_num), Ok(b_num)) => a_num
                                .partial_cmp(&b_num)
                                .unwrap_or(std::cmp::Ordering::Equal),
                            _ => a_value.cmp(b_value),
                        };
                    if descending {
                        ordering.reverse()
                    } else {
                        ordering
                    }
                }
            }
        }
    }
}

/// Vue's `sortedRows`: a stable copy of `rows` ordered by the active column
/// (`sort_column` names a [`TableColumn::key`]). An unknown key or an unsorted
/// direction returns the input order untouched.
pub fn table_sorted_rows(
    rows: &[TableRow],
    columns: &[TableColumn],
    sort_column: &str,
    direction: SortDirection,
) -> Vec<TableRow> {
    let mut sorted = rows.to_vec();
    if direction == SortDirection::None {
        return sorted;
    }
    let Some(index) = columns.iter().position(|column| column.key == sort_column) else {
        return sorted;
    };
    sorted.sort_by(|a, b| {
        table_compare_cells(
            a.cells.get(index).map(String::as_str),
            b.cells.get(index).map(String::as_str),
            direction,
        )
    });
    sorted
}

/// Vue's `toggleSort`: a NEW key starts ascending, the SAME key cycles
/// ascending → descending → unsorted (the third click clears the sort, which
/// is what makes `draggable` reachable again — reordering is inert while an
/// arrangement is derived from a sort).
pub fn table_next_sort(sort_column: &str, direction: SortDirection, clicked: &str) -> SortConfig {
    if clicked != sort_column {
        return SortConfig::new(clicked, SortDirection::Ascending);
    }
    let next = direction.toggle();
    if next == SortDirection::None {
        // Vue sets `sortKey = null`; the mirror's "no key" is the empty string.
        SortConfig::new(String::new(), SortDirection::None)
    } else {
        SortConfig::new(clicked, next)
    }
}

/// The selection state of `all_keys` against `selected`.
pub fn table_selection_state(selected: &[String], all_keys: &[String]) -> TableSelectionState {
    if all_keys.is_empty() {
        return TableSelectionState::None;
    }
    let hits = all_keys
        .iter()
        .filter(|key| selected.iter().any(|chosen| chosen == *key))
        .count();
    if hits == 0 {
        TableSelectionState::None
    } else if hits == all_keys.len() {
        TableSelectionState::All
    } else {
        TableSelectionState::Partial
    }
}

/// Vue's `toggleRow`: flip one key, preserving the Set's insertion order
/// (a re-selected key appends, exactly like `Set.add`).
pub fn table_toggle_row(selected: &[String], key: &str) -> Vec<String> {
    let mut next = selected.to_vec();
    if let Some(position) = next.iter().position(|chosen| chosen == key) {
        next.remove(position);
    } else {
        next.push(key.to_string());
    }
    next
}

/// Vue's `toggleAll`: an all-selected set clears, anything else selects every
/// displayed key.
///
/// Vue compares the set's SIZE against the row count; the mirror asks
/// [`table_selection_state`] instead, so a stale selected key (the controlled
/// prop can hold one) cannot silently invert the toggle.
pub fn table_toggle_all(selected: &[String], all_keys: &[String]) -> Vec<String> {
    if table_selection_state(selected, all_keys).is_all() {
        Vec::new()
    } else {
        all_keys.to_vec()
    }
}

/// Vue's keyboard twin of a drop (`onReorderDrop(index, index ± 1)`): the
/// destination slot, or `None` when the move would leave the strip (Vue's
/// `from === to || from < 0 || to < 0 || from >= len || to >= len` guard).
pub fn table_reorder_target(from: usize, delta: i32, len: usize) -> Option<usize> {
    if from >= len {
        return None;
    }
    let to = from as i64 + i64::from(delta);
    if to < 0 || to >= len as i64 || to as usize == from {
        return None;
    }
    Some(to as usize)
}

/// Vue's `handleName`: the grip's accessible name names the entry (the first
/// column's value) AND the action. The `{label}` placeholder is interpolated by
/// split/join, not `String::replace` — a label carrying `$&` / `$'` must not
/// become a replacement pattern.
pub fn table_drag_handle_label(row: &TableRow, columns: &[TableColumn]) -> String {
    // Vue reads `columns[0].key` out of the row: with positional rows that is
    // the FIRST CELL (and no column means no identity to name).
    let label = if columns.is_empty() {
        String::new()
    } else {
        row.cells
            .first()
            .map(|value| value.trim().to_string())
            .unwrap_or_default()
    };
    if label.is_empty() {
        return t("components.hk.table.dragHandle", "Drag to reorder");
    }
    let template = t("components.hk.table.dragHandleRow", "Reorder {label}");
    match template.split_once("{label}") {
        Some((before, after)) => format!("{before}{label}{after}"),
        None => template,
    }
}

#[define_props]
pub struct TableProps {
    /// Column definitions (Vue: required `columns`).
    pub columns: Vec<TableColumn>,

    /// Row data (Vue: `rows` defaults to `[]` and is unused when `sections`
    /// is set; this mirror has no sections — see the header delta).
    pub rows: Vec<TableRow>,

    /// Accessible caption, rendered as `caption.hk-table-sr-only`.
    pub caption: Option<String>,

    /// Size step (`hk-table-{size}`).
    #[default]
    pub size: TableSize,

    #[default]
    pub bordered: bool,

    #[default]
    pub striped: bool,

    /// Vue's `hover` (the legacy prop was named `hoverable`).
    #[default]
    pub hover: bool,

    /// Every column is click-to-sort (a column's own `sortable` also arms it).
    #[default]
    pub sortable: bool,

    /// Render the leading checkbox column.
    #[default]
    pub selectable: bool,

    /// Render the leading drag grip column (keyboard reorder only — see the
    /// header delta).
    #[default]
    pub draggable: bool,

    /// Vue's copy layer switch; FALSE here because no clipboard runtime is
    /// wired (see the header delta).
    #[default]
    pub copy_cells: bool,

    /// Pin the header row to the top of the scrolling container the HOST
    /// supplies (Vue: `stickyHeader`; 2026-12-19 user ruling — sticky belongs
    /// UPSTREAM). This is a contract, not a guarantee: the component's own
    /// wrapper is an `overflow-x` box whose height always equals the table,
    /// so a `top: 0` pin against it can never travel. With a sticky header
    /// the wrapper hands the scroller role to the ancestor, which then carries
    /// BOTH axes (an `HkScrollContainer axis="both"`, an `overflow: auto`
    /// panel). Without such an ancestor the flag is a no-op.
    #[default]
    pub sticky_header: bool,

    /// Suppress the column-header row entirely (Vue: `headerless`;
    /// 2026-12-24 chest key:value meta tables): the table renders as a plain
    /// label/value list. Still a real `<table>` — the caption (the sr-only
    /// accessible name) and the body cells stay. The header row is the sort
    /// and select-all affordance, so a caller that sets this must not combine
    /// it with `sortable`, `selectable` or `sticky_header`: those controls
    /// would have no surface (the sticky class is dropped). `draggable` still
    /// works: its body handles live in the rows.
    #[default]
    pub headerless: bool,

    /// Render the trailing row-actions column (the per-row verdict rides
    /// [`TableRow::manage`]).
    #[default]
    pub manageable: bool,

    /// Empty-state text; `""` falls back to `hikari::table.noData` ("No
    /// data"), exactly Vue's `emptyText || t(…)`.
    #[default]
    pub empty_text: String,

    /// The empty SLOT: wins over `empty_text` (Vue: `slots.empty`).
    pub empty: Option<Element>,

    /// Controlled sort key (Vue: local `sortKey`); `""` is "unsorted".
    #[default]
    pub sort_column: String,

    /// Controlled sort direction (Vue: local `sortDirection`).
    #[default]
    pub sort_direction: SortDirection,

    /// Controlled selected row keys (Vue: local `selectedRowKeys`).
    #[default]
    pub selected_keys: Vec<String>,

    /// Fires with the next sort state; the host owns `sort_column` /
    /// `sort_direction`.
    pub on_sort_change: Option<EventHandler<SortConfig>>,

    /// Fires with the next selected key set (Vue: `update:selectedRows`).
    pub on_selected_change: Option<EventHandler<Vec<String>>>,

    /// Fires with Vue's `reorder(from, to)` payload.
    pub on_reorder: Option<EventHandler<TableReorder>>,

    /// Fires with the resolved row key when a ⋯ trigger is pressed (Vue:
    /// `manage(row, opener)`).
    pub on_manage: Option<EventHandler<String>>,

    /// Appended to `div.hk-table-host` (Vue merges a consumer class onto the
    /// component root).
    #[default]
    pub class: String,
}

#[component]
pub fn Table(props: TableProps) -> Element {
    let display_rows = table_sorted_rows(
        &props.rows,
        &props.columns,
        &props.sort_column,
        props.sort_direction,
    );
    let all_keys: Vec<String> = display_rows
        .iter()
        .enumerate()
        .map(|(index, row)| table_row_key(row, index))
        .collect();
    let selection = table_selection_state(&props.selected_keys, &all_keys);
    let total_columns = props.columns.len()
        + usize::from(props.selectable)
        + usize::from(props.draggable)
        + usize::from(props.manageable);

    // Vue: a sorted strip refuses to reorder (the emitted index pair could not
    // reproduce the visual move against a derived arrangement).
    let reorder_inert = !props.sort_column.is_empty();

    let on_sort_change = props.on_sort_change.clone();
    let on_selected_change = props.on_selected_change.clone();
    let on_reorder = props.on_reorder.clone();
    let on_manage = props.on_manage.clone();
    let selected_keys = props.selected_keys.clone();
    let copy_cells = props.copy_cells;

    // ── sticky pins (2026-12-19 user ruling) ──────────────────────────────
    // Each pinned column's accumulated offset from its own edge, shared by
    // the header loop and the body loop so the two always agree.
    let sticky_offsets = table_sticky_offsets(&props.columns);

    // ── header ────────────────────────────────────────────────────────────
    let mut header_cells: Vec<Element> = Vec::new();

    if props.draggable {
        header_cells.push(rsx! {
            th {
                class: "hk-table-header-cell hk-table-drag-col",
                style: "width:36px",
                "aria-hidden": "true",
            }
        });
    }

    if props.selectable {
        let header_toggle_selection = on_selected_change.clone();
        let header_selected = selected_keys.clone();
        let header_all_keys = all_keys.clone();
        let all_checked = selection.is_all();
        let mut checkbox_classes = String::from("hk-table-checkbox hk-table-checkbox-md");
        if all_checked {
            checkbox_classes.push_str(" hk-table-checkbox-checked");
        }
        header_cells.push(rsx! {
            th {
                class: "hk-table-header-cell",
                style: "width:40px",
                label {
                    class: "hk-table-checkbox-label",
                    input {
                        "type": "checkbox",
                        class: "hk-table-checkbox-input",
                        checked: boolean_attr(all_checked),
                        "aria-checked": selection.aria_checked(),
                        onchange: move |_event: ChangeEvent| {
                            let next = table_toggle_all(&header_selected, &header_all_keys);
                            if let Some(handler) = header_toggle_selection.as_ref() {
                                handler.call(next);
                            }
                        },
                    }
                    span {
                        class: checkbox_classes,
                        if all_checked {
                            {svg_host(CHECK_SVG)}
                        }
                    }
                }
            }
        });
    }

    for (column_index, column) in props.columns.iter().enumerate() {
        let can_sort = props.sortable || column.sortable;
        let is_sorted = can_sort && props.sort_column == column.key;
        let column_key = column.key.clone();

        let mut header_classes = String::from("hk-table-header-cell");
        if let Some(align) = table_cell_align_class(column.align) {
            header_classes.push(' ');
            header_classes.push_str(align);
        }
        if can_sort {
            header_classes.push_str(" hk-table-header-sortable");
        }
        if is_sorted {
            header_classes.push_str(" hk-table-header-sorted");
        }
        if column.sticky.is_some() {
            header_classes.push_str(" hk-table-cell-pinned");
        }
        // singleLine (2026-12-05 ruling): the header shares the column's
        // minWidth floor. (No nowrap class: `.hk-table-header-cell`
        // already sets white-space: nowrap for every column — the
        // emission would be inert decoration.) A pinned header also carries
        // its logical inset so the stack stays aligned with the body.
        let header_style =
            table_cell_style(column, sticky_offsets[column_index], true, props.headerless);

        // Vue renders the indicator only while this column OWNS the sort.
        let sort_icon = if is_sorted {
            Some(if props.sort_direction == SortDirection::Descending {
                SORT_ICON_DESC_SVG
            } else {
                SORT_ICON_SVG
            })
        } else {
            None
        };

        let title = column.title.clone();
        let sort_handler = on_sort_change.clone();
        let current_column = props.sort_column.clone();
        let current_direction = props.sort_direction;

        header_cells.push(rsx! {
            th {
                class: header_classes,
                style: header_style,
                "data-sticky": column.sticky.map(|edge| edge.as_data()),
                onclick: move |_event: MouseEvent| {
                    if !can_sort {
                        return;
                    }
                    let next = table_next_sort(&current_column, current_direction, &column_key);
                    if let Some(handler) = sort_handler.as_ref() {
                        handler.call(next);
                    }
                },
                span { class: "hk-table-header-label", {title} }
                if let Some(icon) = sort_icon {
                    {svg_host(icon)}
                }
            }
        });
    }

    if props.manageable {
        header_cells.push(rsx! {
            th {
                class: "hk-table-header-cell hk-table-manage-head",
                style: "width:36px",
                span { class: "hk-table-sr-only",
                    {t("components.hk.table.rowActions", "Row actions")}
                }
            }
        });
    }

    // The header row lives in a real `<thead>`. Vue's table has one, this
    // crate's own DOM contract above says `thead`, and a bare `<tr>` directly
    // under `<table>` is not a valid table at all: the HTML parser folds such
    // a row into an implied `<tbody>`, so the two renderers' documents would
    // differ STRUCTURALLY rather than in styling (measured: the surface parity
    // comparator reported Rust `table > tr` against Vue `table > thead > tr`,
    // and compared every header cell against the wrong node).
    // `headerless`: the whole thead is not rendered (Vue: same rule).
    let header_row = (!props.headerless).then(|| {
        VNode::Element(Box::new(
            VElement::new("thead").child(VNode::Element(Box::new(
                VElement::new("tr")
                    .class("hk-table-header-row")
                    .children(header_cells),
            ))),
        ))
    });

    // ── body ──────────────────────────────────────────────────────────────
    let mut body_rows: Vec<Element> = Vec::new();

    if display_rows.is_empty() {
        let empty_content: Element = match props.empty.clone() {
            Some(slot) => slot,
            None => {
                let text = if props.empty_text.is_empty() {
                    t("components.hk.table.noData", "No data")
                } else {
                    props.empty_text.clone()
                };
                VNode::Text(VText::new(&text))
            }
        };
        body_rows.push(rsx! {
            tr {
                td {
                    class: "hk-table-empty",
                    colspan: total_columns,
                    {empty_content}
                }
            }
        });
    } else {
        for (index, row) in display_rows.iter().enumerate() {
            let row_key = table_row_key(row, index);
            let mut cells: Vec<Element> = Vec::new();

            if props.draggable {
                let handle_label = table_drag_handle_label(row, &props.columns);
                let handle_title = handle_label.clone();
                let reorder_handler = on_reorder.clone();
                let from = index;
                let row_count = display_rows.len();
                cells.push(rsx! {
                    td {
                        class: "hk-table-cell hk-table-drag-cell",
                        span {
                            class: "hk-table-drag-handle",
                            "role": "button",
                            tabindex: 0,
                            "aria-label": handle_label,
                            title: handle_title,
                            "aria-keyshortcuts": "ArrowUp ArrowDown",
                            "aria-disabled": reorder_inert.then_some("true"),
                            "data-disabled": reorder_inert.then_some(""),
                            onkeydown: move |event: KeyboardEvent| {
                                if event.key != "ArrowUp" && event.key != "ArrowDown" {
                                    return;
                                }
                                event.prevent_default();
                                if reorder_inert {
                                    return;
                                }
                                let delta = if event.key == "ArrowUp" { -1 } else { 1 };
                                if let Some(to) = table_reorder_target(from, delta, row_count)
                                    && let Some(handler) = reorder_handler.as_ref()
                                {
                                    handler.call(TableReorder { from, to });
                                }
                            },
                            {table_grip_vertical_icon()}
                        }
                    }
                });
            }

            if props.selectable {
                let row_checked = props.selected_keys.iter().any(|key| key == &row_key);
                let toggle_selection = on_selected_change.clone();
                let toggle_selected = selected_keys.clone();
                let toggle_key = row_key.clone();
                let mut checkbox_classes = String::from("hk-table-checkbox hk-table-checkbox-md");
                if row_checked {
                    checkbox_classes.push_str(" hk-table-checkbox-checked");
                }
                cells.push(rsx! {
                    td {
                        class: "hk-table-cell",
                        style: "width:40px",
                        label {
                            class: "hk-table-checkbox-label",
                            input {
                                "type": "checkbox",
                                class: "hk-table-checkbox-input",
                                checked: boolean_attr(row_checked),
                                onchange: move |_event: ChangeEvent| {
                                    let next = table_toggle_row(&toggle_selected, &toggle_key);
                                    if let Some(handler) = toggle_selection.as_ref() {
                                        handler.call(next);
                                    }
                                },
                            }
                            span {
                                class: checkbox_classes,
                                if row_checked {
                                    {svg_host(CHECK_SVG)}
                                }
                            }
                        }
                    }
                });
            }

            for (column_index, column) in props.columns.iter().enumerate() {
                let cell_text = row.cells.get(column_index).cloned().unwrap_or_default();
                let mut cell_classes = String::from("hk-table-cell");
                if let Some(align) = table_cell_align_class(column.align) {
                    cell_classes.push(' ');
                    cell_classes.push_str(align);
                }
                let cell_copies = copy_cells && column.copyable && !cell_text.trim().is_empty();
                let copy_hint = if cell_copies {
                    Some(t("components.hk.clipboard.clickToCopy", "Click to copy"))
                } else {
                    None
                };
                // singleLine (2026-12-05 ruling): the td clips one line via
                // the sheet class; the hover title carries the FULL value so
                // a clipped name stays readable. One title attribute — the
                // copy affordance keeps priority, matching Vue.
                // Vue titles `renderedText()` — the TRIMMED text (the
                // trim() gate settles emptiness; the payload is trimmed
                // to match, so a padded cell never hovertips padding).
                let singleline_title = if column.single_line && !cell_text.trim().is_empty() {
                    Some(cell_text.trim().to_string())
                } else {
                    None
                };
                if column.sticky.is_some() {
                    cell_classes.push_str(" hk-table-cell-pinned");
                }
                cells.push(rsx! {
                    td {
                        class: if column.single_line {
                            format!("{cell_classes} hk-table-cell-singleline")
                        } else {
                            cell_classes
                        },
                        style: table_cell_style(column, sticky_offsets[column_index], false, props.headerless),
                        "data-sticky": column.sticky.map(|edge| edge.as_data()),
                        "data-copy-cell": cell_copies.then_some(""),
                        title: copy_hint.or(singleline_title),
                        {cell_text}
                    }
                });
            }

            if props.manageable {
                let mode = row.manage;
                let trigger = if mode.renders_trigger() {
                    let manage_handler = on_manage.clone();
                    let manage_key = row_key.clone();
                    let label = t("components.hk.table.rowActions", "Row actions");
                    Some(IconButton(IconButtonProps {
                        children: table_row_actions_icon(),
                        variant: IconButtonVariant::Ghost,
                        size: IconButtonSize::S28,
                        disabled: mode.is_disabled(),
                        aria_label: Some(label),
                        onclick: Some(event_handler(move |event: MouseEvent| {
                            event.stop_propagation();
                            if let Some(handler) = manage_handler.as_ref() {
                                handler.call(manage_key.clone());
                            }
                        })),
                        ..Default::default()
                    }))
                } else {
                    None
                };
                cells.push(rsx! {
                    td {
                        class: "hk-table-cell hk-table-manage-cell",
                        if let Some(trigger) = trigger {
                            {trigger}
                        }
                    }
                });
            }

            body_rows.push(VNode::Element(Box::new(
                VElement::new("tr")
                    .class("hk-table-row")
                    .key(row_key.as_str())
                    .children(cells),
            )));
        }
    }

    let body = VNode::Element(Box::new(
        VElement::new("tbody")
            .class("hk-table-body")
            .children(body_rows),
    ));

    // ── shell ─────────────────────────────────────────────────────────────
    let mut table_classes = format!("hk-table {}", props.size.class_name());
    if props.bordered {
        table_classes.push_str(" hk-table-bordered");
    }
    if props.striped {
        table_classes.push_str(" hk-table-striped");
    }
    if props.hover {
        table_classes.push_str(" hk-table-hover");
    }
    if props.draggable {
        table_classes.push_str(" hk-table-draggable");
    }
    // A sticky header needs a header: under `headerless` the class must not
    // land, or the wrapper's `:has(> .hk-table-sticky-header)` rule strips
    // the inner horizontal scroller from a wide table (mirrors the Vue gate).
    if props.sticky_header && !props.headerless {
        table_classes.push_str(" hk-table-sticky-header");
    }

    let mut host_classes = String::from("hk-table-host");
    if !props.class.is_empty() {
        host_classes.push(' ');
        host_classes.push_str(&props.class);
    }

    let caption = props.caption.clone();

    rsx! {
        div {
            class: host_classes,
            div {
                class: "hk-table-wrapper",
                table {
                    class: table_classes,
                    "data-copy-cells": copy_cells.then_some(""),
                    if let Some(caption) = caption {
                        caption { class: "hk-table-sr-only",
                            {caption}
                        }
                    }
                    if let Some(header_row) = header_row {
                        {header_row}
                    }
                    {body}
                }
            }
        }
    }
}

impl StyledComponent for TableComponent {
    fn styles() -> &'static str {
        // The canonical Vue sheet, compiled verbatim (no_hash keeps the
        // `.hk-table*` names literal so this CSS matches the Vue build).
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkTable.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "table"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn columns() -> Vec<TableColumn> {
        vec![
            TableColumn::new("name", "Name"),
            TableColumn::new("age", "Age").sortable(true),
        ]
    }

    fn rows() -> Vec<TableRow> {
        vec![
            TableRow::new(vec!["Ada", "36"]).key("r1"),
            TableRow::new(vec!["Grace", "45"]).key("r2"),
            TableRow::new(vec!["Alan", "31"]).key("r3"),
        ]
    }

    #[test]
    fn table_size_classes_match_the_vue_modifiers() {
        assert_eq!(TableSize::Small.class_name(), "hk-table-sm");
        assert_eq!(TableSize::Medium.class_name(), "hk-table-md");
        assert_eq!(TableSize::Large.class_name(), "hk-table-lg");
    }

    #[test]
    fn table_align_classes_match_the_vue_helpers() {
        // Vue emits the `hk-text-*` helpers (NOT the legacy `hk-align-*`).
        assert_eq!(
            table_cell_align_class(Some(ColumnAlign::Left)),
            Some("hk-text-left")
        );
        assert_eq!(
            table_cell_align_class(Some(ColumnAlign::Center)),
            Some("hk-text-center")
        );
        assert_eq!(
            table_cell_align_class(Some(ColumnAlign::Right)),
            Some("hk-text-right")
        );
        assert_eq!(table_cell_align_class(None), None);
    }

    #[test]
    fn table_props_defaults_match_the_vue_props() {
        let props = TableProps::default();
        assert!(props.columns.is_empty());
        assert!(props.rows.is_empty());
        assert_eq!(props.caption, None);
        assert_eq!(props.size, TableSize::Medium);
        assert!(!props.bordered);
        assert!(!props.striped);
        assert!(!props.hover);
        assert!(!props.sortable);
        assert!(!props.selectable);
        assert!(!props.draggable);
        // Documented delta: Vue defaults `copyCells` to true; the mirror has
        // no clipboard runtime, so the opt-out branch is the default.
        assert!(!props.copy_cells);
        assert!(!props.manageable);
        assert_eq!(props.empty_text, "");
        assert!(props.empty.is_none());
        assert_eq!(props.sort_column, "");
        assert_eq!(props.sort_direction, SortDirection::None);
        assert!(props.selected_keys.is_empty());
        assert_eq!(props.class, "");
        assert!(props.on_sort_change.is_none());
        assert!(props.on_selected_change.is_none());
        assert!(props.on_reorder.is_none());
        assert!(props.on_manage.is_none());
    }

    #[test]
    fn table_column_defaults_match_the_vue_column() {
        let column = TableColumn::default();
        assert_eq!(column.key, "");
        assert_eq!(column.title, "");
        assert_eq!(column.width, None);
        assert!(!column.sortable);
        // Vue's `align` is optional and `copyable` defaults to true.
        assert_eq!(column.align, None);
        assert!(column.copyable);

        let legacy = ColumnDef::new("email", "E-mail")
            .sortable(true)
            .width("12rem");
        let bridged = TableColumn::from(legacy);
        assert_eq!(bridged.key, "email");
        assert_eq!(bridged.title, "E-mail");
        assert_eq!(bridged.width.as_deref(), Some("12rem"));
        assert!(bridged.sortable);
        assert!(bridged.copyable);
    }

    #[test]
    fn table_compare_cells_sort_numbers_numerically_like_vue() {
        use std::cmp::Ordering;
        // Vue compares raw values: 9 < 30, never "9" > "30".
        assert_eq!(
            table_compare_cells(Some("9"), Some("30"), SortDirection::Ascending),
            Ordering::Less
        );
        assert_eq!(
            table_compare_cells(Some("9"), Some("30"), SortDirection::Descending),
            Ordering::Greater
        );
        // Non-numeric pairs keep the lexicographic order.
        assert_eq!(
            table_compare_cells(Some("Ada"), Some("Grace"), SortDirection::Ascending),
            Ordering::Less
        );
    }

    #[test]
    fn table_compare_cells_matches_the_vue_comparator() {
        use std::cmp::Ordering;
        // Ascending / descending flip the value comparison…
        assert_eq!(
            table_compare_cells(Some("Ada"), Some("Grace"), SortDirection::Ascending),
            Ordering::Less
        );
        assert_eq!(
            table_compare_cells(Some("Ada"), Some("Grace"), SortDirection::Descending),
            Ordering::Greater
        );
        // …but a missing cell sinks in BOTH directions (Vue returns the null
        // arm before it multiplies by `dir`).
        assert_eq!(
            table_compare_cells(None, Some("Ada"), SortDirection::Ascending),
            Ordering::Greater
        );
        assert_eq!(
            table_compare_cells(None, Some("Ada"), SortDirection::Descending),
            Ordering::Greater
        );
        assert_eq!(
            table_compare_cells(Some("Ada"), None, SortDirection::Descending),
            Ordering::Less
        );
        assert_eq!(
            table_compare_cells(None, None, SortDirection::Ascending),
            Ordering::Equal
        );
        // Unsorted never compares.
        assert_eq!(
            table_compare_cells(Some("a"), Some("b"), SortDirection::None),
            Ordering::Equal
        );
    }

    #[test]
    fn table_sorted_rows_orders_by_the_active_column() {
        let columns = columns();
        let ascending = table_sorted_rows(&rows(), &columns, "age", SortDirection::Ascending);
        assert_eq!(
            ascending
                .iter()
                .map(|row| row.cells[0].as_str())
                .collect::<Vec<_>>(),
            vec!["Alan", "Ada", "Grace"]
        );
        let descending = table_sorted_rows(&rows(), &columns, "age", SortDirection::Descending);
        assert_eq!(
            descending
                .iter()
                .map(|row| row.cells[0].as_str())
                .collect::<Vec<_>>(),
            vec!["Grace", "Ada", "Alan"]
        );
        // No active sort / unknown column → the consumer's own order.
        assert_eq!(
            table_sorted_rows(&rows(), &columns, "", SortDirection::None),
            rows()
        );
        assert_eq!(
            table_sorted_rows(&rows(), &columns, "missing", SortDirection::Ascending),
            rows()
        );
    }

    #[test]
    fn table_sorted_rows_sinks_short_rows_and_keeps_ties_stable() {
        let columns = columns();
        let short = vec![
            TableRow::new(vec!["b", "2"]),
            TableRow::new(vec!["missing"]),
            TableRow::new(vec!["a"]),
        ];
        let sorted = table_sorted_rows(&short, &columns, "age", SortDirection::Descending);
        // Both short rows carry no age cell: they keep their relative order and
        // land last in a descending sort too.
        assert_eq!(sorted[0].cells[0], "b");
        assert_eq!(sorted[1].cells[0], "missing");
        assert_eq!(sorted[2].cells[0], "a");
    }

    #[test]
    fn table_next_sort_cycles_like_the_vue_tri_state() {
        // A new key starts ascending.
        let first = table_next_sort("", SortDirection::None, "age");
        assert_eq!(first.column, "age");
        assert_eq!(first.direction, SortDirection::Ascending);
        // The same key walks ascending → descending → unsorted.
        let second = table_next_sort("age", SortDirection::Ascending, "age");
        assert_eq!(second.column, "age");
        assert_eq!(second.direction, SortDirection::Descending);
        let third = table_next_sort("age", SortDirection::Descending, "age");
        assert_eq!(third.column, "");
        assert_eq!(third.direction, SortDirection::None);
        // A different key restarts at ascending.
        let other = table_next_sort("age", SortDirection::Descending, "name");
        assert_eq!(other.column, "name");
        assert_eq!(other.direction, SortDirection::Ascending);
    }

    #[test]
    fn table_selection_state_is_three_way() {
        let all = vec!["a".to_string(), "b".to_string()];
        assert_eq!(table_selection_state(&[], &all), TableSelectionState::None);
        assert_eq!(
            table_selection_state(&["a".to_string()], &all),
            TableSelectionState::Partial
        );
        assert_eq!(
            table_selection_state(&["a".to_string(), "b".to_string()], &all),
            TableSelectionState::All
        );
        // No displayed rows is not "all selected".
        assert_eq!(table_selection_state(&[], &[]), TableSelectionState::None);
        // The header input's a11y token for each state.
        assert_eq!(TableSelectionState::None.aria_checked(), None);
        assert_eq!(TableSelectionState::Partial.aria_checked(), Some("mixed"));
        assert_eq!(TableSelectionState::All.aria_checked(), Some("true"));
    }

    #[test]
    fn table_toggles_follow_the_vue_set_semantics() {
        let all = vec!["a".to_string(), "b".to_string()];
        assert_eq!(
            table_toggle_row(&[], "a"),
            vec!["a".to_string()],
            "a fresh key appends"
        );
        assert_eq!(
            table_toggle_row(&["a".to_string(), "b".to_string()], "a"),
            vec!["b".to_string()],
            "a selected key is removed"
        );
        // toggleAll: partial → everything, all → cleared.
        assert_eq!(table_toggle_all(&["a".to_string()], &all), all);
        assert!(table_toggle_all(&all, &all).is_empty());
        // A stale key cannot invert the toggle (see the helper's note).
        assert_eq!(table_toggle_all(&["stale".to_string()], &all), all);
    }

    #[test]
    fn table_reorder_target_is_bounded() {
        assert_eq!(table_reorder_target(0, 1, 3), Some(1));
        assert_eq!(table_reorder_target(2, -1, 3), Some(1));
        // Both ends refuse to move — and the pressed row must exist at all.
        assert_eq!(table_reorder_target(0, -1, 3), None);
        assert_eq!(table_reorder_target(2, 1, 3), None);
        assert_eq!(table_reorder_target(3, -1, 3), None);
        assert_eq!(table_reorder_target(0, 0, 3), None);
        assert_eq!(table_reorder_target(0, 1, 0), None);
    }

    #[test]
    fn table_row_key_and_drag_handle_label_follow_vue() {
        let columns = columns();
        let keyed = TableRow::new(vec!["Ada", "36"]).key("r1");
        assert_eq!(table_row_key(&keyed, 7), "r1");
        let unkeyed = TableRow::new(vec!["Ada", "36"]);
        assert_eq!(table_row_key(&unkeyed, 7), "7");

        // The grip names the row by its first column value.
        assert_eq!(table_drag_handle_label(&keyed, &columns), "Reorder Ada");
        // A blank / missing first cell falls back to the bare action name.
        let blank = TableRow::new(vec!["  ", "1"]);
        assert_eq!(table_drag_handle_label(&blank, &columns), "Drag to reorder");
        assert_eq!(
            table_drag_handle_label(&TableRow::new(Vec::<String>::new()), &columns),
            "Drag to reorder"
        );
    }

    #[test]
    fn table_styles_come_from_the_canonical_vue_sheet() {
        let css = TableComponent::styles();
        assert!(
            css.contains(".hk-table-host")
                && css.contains(".hk-table-wrapper")
                && css.contains(".hk-table-header-cell")
                && css.contains(".hk-table-row")
                && css.contains(".hk-table-empty")
                && css.contains(".hk-text-center"),
            "table css must carry the vue frame, header, row and helper classes"
        );
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored table sheet"
        );
        // The retired legacy sheet's token family must not come back.
        assert!(
            !css.contains("--hi-table-"),
            "legacy --hi-table-* vars are retired"
        );
    }

    #[test]
    fn table_renders_the_header_and_a_data_row() {
        let html = Table(TableProps {
            columns: columns(),
            rows: rows(),
            ..Default::default()
        })
        .render_to_html();

        for needle in [
            "class=\"hk-table-host\"",
            "class=\"hk-table-wrapper\"",
            "class=\"hk-table hk-table-md\"",
            "class=\"hk-table-header-row\"",
            "hk-table-header-cell",
            "hk-table-header-label",
            ">Name<",
            "class=\"hk-table-body\"",
            "class=\"hk-table-row\"",
            "hk-table-cell",
            ">Ada<",
            ">36<",
            ">Grace<",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // No pager and no empty row on a populated default table (its sticky flags are off).
        assert!(!html.contains("hk-table-empty"), "{html}");
        assert!(!html.contains("sticky"), "{html}");
        // The sort indicator only rides the sorted column.
        assert!(!html.contains("hk-table-sort-icon"), "{html}");
    }

    #[test]
    fn table_headerless_renders_no_thead_and_keeps_the_body() {
        // MUT:rust-headerless-render — rendering the thead, or dropping the
        // caption / a body row, reddens this. Mirrors the Vue headerless test.
        let html = Table(TableProps {
            columns: columns(),
            rows: rows(),
            caption: Some("People".to_string()),
            headerless: true,
            ..Default::default()
        })
        .render_to_html();

        assert!(!html.contains("<thead"), "{html}");
        assert!(!html.contains("hk-table-header-cell"), "{html}");
        assert!(!html.contains("hk-table-header-row"), "{html}");
        // Still a real, NAMED table with its body intact.
        assert!(html.contains("<caption"), "{html}");
        assert!(html.contains(">People<"), "{html}");
        assert!(html.contains("class=\"hk-table-body\""), "{html}");
        assert!(html.contains(">Ada<") && html.contains(">Grace<"), "{html}");
    }

    #[test]
    fn table_renders_selection_manage_and_the_empty_state() {
        let html = Table(TableProps {
            columns: columns(),
            rows: rows(),
            selectable: true,
            manageable: true,
            draggable: true,
            selected_keys: vec!["r1".to_string()],
            sort_column: "age".to_string(),
            sort_direction: SortDirection::Descending,
            ..Default::default()
        })
        .render_to_html();

        for needle in [
            "hk-table-drag-col",
            "hk-table-drag-cell",
            "hk-table-drag-handle",
            "aria-keyshortcuts=\"ArrowUp ArrowDown\"",
            "hk-table-checkbox-input",
            " checked=\"\"",
            "hk-table-checkbox-checked",
            // One of three rows selected → the mixed header state.
            "aria-checked=\"mixed\"",
            "hk-table-manage-head",
            "hk-table-manage-cell",
            // The ⋯ trigger is the mirrored IconButton.
            "hk-icon-button hk-icon-button-28 hk-icon-button-ghost",
            "aria-label=\"Row actions\"",
            // The active descending sort rotates the indicator.
            "hk-table-sort-icon hk-table-sort-icon-desc",
            "hk-table-header-sorted",
            // A sorted strip dims the grip (reordering is inert).
            "data-disabled=\"\"",
            "aria-disabled=\"true\"",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }

        // Empty state: the whole column span, i18n fallback text.
        let empty = Table(TableProps {
            columns: columns(),
            selectable: true,
            manageable: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(empty.contains("hk-table-empty"), "{empty}");
        assert!(empty.contains("colspan=\"4\""), "{empty}");
        assert!(empty.contains(">No data<"), "{empty}");
        assert!(!empty.contains("hk-table-row"), "{empty}");
    }

    /// Split the rendered body into per-cell attribute strings so a test can
    /// say WHICH td carries a marker (a whole-document `contains` cannot).
    fn tds(html: &str) -> Vec<&str> {
        html.split("<td")
            .skip(1)
            .map(|cell| cell.split("</td>").next().unwrap_or(""))
            .collect()
    }

    /// Same per-element attribute slicing for HEADER cells: a
    /// whole-document substring assert cannot say WHICH element carries
    /// a marker — the body's `max-width`/`min-width` would satisfy a
    /// header claim for free (the mutation-review masking shape). Header
    /// assertions go through this slice.
    fn ths(html: &str) -> Vec<&str> {
        // Split on the LITERAL open tag, not on the prefix `<th`: the table's
        // header row lives in a `<thead>`, whose own text also starts with
        // `<th`, so a prefix split would yield an `ead>` segment first and
        // silently shift every header index by one.
        html.split("<th>")
            .flat_map(|chunk| chunk.split("<th "))
            .skip(1)
            .map(|cell| cell.split("</th>").next().unwrap_or(""))
            .collect()
    }

    #[test]
    fn table_marks_only_the_cells_whose_background_click_copies() {
        // Three columns so each positive/negative pair isolates ONE clause:
        //   name   copyable + text      → marker (the positive control)
        //   age    copyable + WHITESPACE → no marker (the trim clause: an
        //          `is_empty()`-only gate would advertise a copy of invisible
        //          text, so the cell has to be blank-but-not-empty)
        //   secret opted out + text      → no marker (the copyable clause)
        let mut opt_out = TableColumn::new("secret", "Secret");
        opt_out.copyable = false;
        let html = Table(TableProps {
            columns: vec![
                TableColumn::new("name", "Name"),
                TableColumn::new("age", "Age"),
                opt_out,
            ],
            rows: vec![TableRow::new(vec!["Ada", "   ", "nope"]).key("r1")],
            copy_cells: true,
            draggable: true,
            selectable: true,
            manageable: true,
            ..Default::default()
        })
        .render_to_html();

        let cells = tds(&html);
        // drag grip, checkbox, name, age, secret, row actions.
        assert_eq!(cells.len(), 6, "{html}");
        assert!(cells[0].contains("hk-table-drag-cell"), "{}", cells[0]);
        assert!(
            !cells[0].contains("data-copy-cell"),
            "the drag grip is a control, not a copy surface: {}",
            cells[0]
        );
        assert!(
            !cells[1].contains("data-copy-cell"),
            "the selection track is a control: {}",
            cells[1]
        );
        // The text cell in the copyable column carries marker AND hint.
        assert!(cells[2].ends_with(">Ada"), "{}", cells[2]);
        assert!(cells[2].contains("data-copy-cell=\"\""), "{}", cells[2]);
        assert!(cells[2].contains("title=\"Click to copy\""), "{}", cells[2]);
        // Whitespace-only text: the click copies nothing visible, so no
        // marker and no hint.
        assert!(
            !cells[3].contains("data-copy-cell") && !cells[3].contains("Click to copy"),
            "a whitespace-only cell must not advertise a copy: {}",
            cells[3]
        );
        // Opted-out column WITH text: same, pinned independently of the
        // emptiness clause above.
        assert!(
            !cells[4].contains("data-copy-cell") && !cells[4].contains("Click to copy"),
            "a copyable:false column must not advertise a copy: {}",
            cells[4]
        );
        assert!(
            !cells[5].contains("data-copy-cell"),
            "the row-actions track is a control: {}",
            cells[5]
        );

        // Copy layer off: no marker anywhere, even on the text cell.
        let off = Table(TableProps {
            columns: columns(),
            rows: vec![TableRow::new(vec!["Ada", "36"]).key("r1")],
            ..Default::default()
        })
        .render_to_html();
        assert!(!off.contains("data-copy-cell"), "{off}");
        assert!(!off.contains("Click to copy"), "{off}");
    }

    /// The header row must sit in a real `<thead>`.
    ///
    /// A bare `<tr>` directly under `<table>` is not a valid table: the
    /// HTML parser folds such a row into an implied `<tbody>`, so the
    /// document a browser builds differs from the one this crate emits. Vue
    /// renders a `thead` and this file's own DOM contract says so. Nothing in
    /// the suite pinned it until review round 1 (mutation M5a): reverting to
    /// the bare row left 2232/2232 green, and only the external surface
    /// parity script noticed.
    ///
    /// MUT: moving the header row back out of the `thead` wrapper.
    #[test]
    fn table_header_row_lives_in_a_thead() {
        let html = Table(TableProps {
            columns: columns(),
            rows: rows(),
            ..Default::default()
        })
        .render_to_html();

        assert!(
            html.contains("<thead>"),
            "the header needs a real thead: {html}"
        );
        assert!(
            html.contains("<thead><tr class=\"hk-table-header-row\">")
                || html.contains("<thead>\n<tr class=\"hk-table-header-row\">"),
            "the header row must be the thead's child: {html}"
        );
        // ...and the body keeps its own tbody, so nothing was merged.
        assert!(html.contains("<tbody class=\"hk-table-body\">"), "{html}");
        // A bare row under the table is the shape this pins AGAINST.
        let table_open = html.find("<table").expect("a table renders");
        let thead_at = html.find("<thead>").expect("a thead renders");
        assert!(
            thead_at > table_open,
            "the thead must follow the table's open tag: {html}"
        );
    }
    #[test]
    fn table_singleline_columns_clip_the_cell_and_carry_the_full_value_title() {
        // 2026-12-05 user ruling: identity/label columns render ONE line —
        // the td clips (sheet class + max-width bound + min-width floor)
        // and the hover title keeps the FULL value readable.
        let html = Table(TableProps {
            columns: vec![
                TableColumn::new("name", "Name")
                    .single_line(true)
                    .width("200px")
                    .min_width("96px"),
                TableColumn::new("age", "Age"),
            ],
            rows: vec![TableRow::new(vec!["Ada", "36"]).key("r1")],
            ..Default::default()
        })
        .render_to_html();

        assert!(html.contains("hk-table-cell-singleline"), "{html}");
        let cells = tds(&html);
        assert!(
            cells[0].contains("hk-table-cell-singleline"),
            "{}",
            cells[0]
        );
        assert!(
            cells[0].contains("max-width:200px") && cells[0].contains("min-width:96px"),
            "{}",
            cells[0]
        );
        assert!(cells[0].contains("title=\"Ada\""), "{}", cells[0]);
        // The neighbour column carries none of it — no class, no style, no
        // auto title (the copy layer is off).
        assert!(!cells[1].contains("singleline"), "{}", cells[1]);
        assert!(!cells[1].contains("style="), "{}", cells[1]);
        assert!(!cells[1].contains("title="), "{}", cells[1]);
        // The header carries the composed style — asserted on the TH
        // SLICE (a whole-document substring would be satisfied by the
        // body's own max-width/min-width, the mutation-review masking
        // shape). The nowrap class was dropped: `.hk-table-header-cell`
        // already sets white-space: nowrap for EVERY column.
        let headers = ths(&html);
        assert!(
            headers[0].contains("width:200px") && headers[0].contains("min-width:96px"),
            "{}",
            headers[0]
        );
        assert!(!headers[1].contains("style="), "{}", headers[1]);
    }

    #[test]
    fn table_singleline_members_drop_out_when_absent() {
        let html = Table(TableProps {
            columns: vec![TableColumn::new("name", "Name").single_line(true)],
            rows: vec![TableRow::new(vec!["Ada"]).key("r1")],
            ..Default::default()
        })
        .render_to_html();

        let cells = tds(&html);
        assert!(
            cells[0].contains("hk-table-cell-singleline"),
            "{}",
            cells[0]
        );
        // No width, no min-width → no style attribute at all (no dangling
        // "undefined"/empty declaration list).
        assert!(!cells[0].contains("style="), "{}", cells[0]);
    }

    #[test]
    fn table_singleline_accepts_the_legacy_wrapped_width_form() {
        // The legacy passthrough convention writes `width` as a full
        // declaration ("width:12rem"); a singleLine column must strip it
        // to the bare value — a nested declaration inside max-width would
        // silently parse as garbage and drop the clip bound. The bare
        // (Vue-contract) form stays equally valid, and the attribute
        // text lands IDENTICAL to the legacy passthrough's own spelling.
        let html = Table(TableProps {
            columns: vec![
                TableColumn::new("name", "Name")
                    .single_line(true)
                    .width("width:12rem")
                    .min_width("min-width:96px"),
                TableColumn::new("age", "Age"),
            ],
            rows: vec![TableRow::new(vec!["Ada", "36"]).key("r1")],
            ..Default::default()
        })
        .render_to_html();

        assert!(
            html.contains("style=\"width:12rem;min-width:96px\""),
            "{html}"
        );
        assert!(html.contains("max-width:12rem"), "{html}");
        assert!(
            !html.contains("width:width:12rem") && !html.contains("max-width:width"),
            "{html}"
        );
    }

    #[test]
    fn table_singleline_titles_the_trimmed_text_like_vue() {
        // Vue's renderedText() trims; the Rust title payload trims to
        // match — a padded cell hovertips the VALUE, never the padding.
        let html = Table(TableProps {
            columns: vec![
                TableColumn::new("name", "Name")
                    .single_line(true)
                    .width("200px"),
            ],
            rows: vec![TableRow::new(vec!["  Ada  "]).key("r1")],
            ..Default::default()
        })
        .render_to_html();

        let cells = tds(&html);
        assert!(cells[0].contains("title=\"Ada\""), "{}", cells[0]);
        assert!(!cells[0].contains("title=\"  Ada  \""), "{}", cells[0]);
    }

    #[test]
    fn table_singleline_leaves_wrapping_columns_untouched() {
        // The legacy passthrough must survive byte-for-byte: a column
        // without the flag emits no singleline marker, no composed style,
        // and keeps the verbatim width string on its header. The
        // BARE-width column is the sensitive witness for the header: a
        // single-colon wrapped spelling composes to the SAME bytes as the
        // passthrough, but composed vs passthrough differ byte-for-byte
        // on a bare value (`style="width:12rem"` vs `style="12rem"`) —
        // deleting the passthrough early-return is invisible for the
        // wrapped column and RED here.
        let html = Table(TableProps {
            columns: vec![
                TableColumn::new("name", "Name").width("width:12rem"),
                TableColumn::new("count", "Count").width("12rem"),
            ],
            rows: vec![TableRow::new(vec!["Ada", "12"]).key("r1")],
            ..Default::default()
        })
        .render_to_html();

        // Three SEPARATE mechanisms, three separate pins (a
        // whole-document negation would stay vacuously true the day any
        // singleLine column joins the fixture, and the body's own
        // max-width would satisfy a whole-document style claim):
        // 1. this loop — no non-flag cell carries the singleline class;
        // 2. the td loop — non-flag tds stay STYLELESS (the td path
        //    returns None);
        // 3. the header assert — the non-flag TH's style needle
        //    `style="width:12rem"` is a SUBSTRING assert whose needle
        //    includes the terminating quote, so a composed-style leak
        //    (appended or prepended members) makes it false: that is
        //    what catches a leak onto non-flag columns.
        for slice in ths(&html).into_iter().chain(tds(&html)) {
            assert!(!slice.contains("singleline"), "{slice}");
        }
        for cell in tds(&html) {
            assert!(!cell.contains("style="), "{cell}");
        }
        let headers = ths(&html);
        assert!(
            headers[0].contains("style=\"width:12rem\""),
            "{}",
            headers[0]
        );
        assert!(!headers[0].contains("min-width"), "{}", headers[0]);
        // A BARE width (the Vue contract's own spelling) composes the same
        // declaration. It used to render NOTHING — a colonless style string is
        // skipped by the vdom's `Style::from` — so a `width: "160px"` column
        // lost its bound while Vue honoured it. Measured by the surface parity
        // comparator, which reported Rust `None` against Vue
        // `width:160px;` on the same column.
        assert!(
            headers[1].contains("style=\"width:12rem\""),
            "{}",
            headers[1]
        );
        assert!(!tds(&html)[1].contains("style="), "{}", tds(&html)[1]);
    }

    #[test]
    fn table_singleline_copy_hint_keeps_title_priority() {
        // One title attribute: the affordance that owns the click wins,
        // matching Vue's copyCells behavior.
        let html = Table(TableProps {
            columns: vec![
                TableColumn::new("name", "Name")
                    .single_line(true)
                    .width("200px"),
            ],
            rows: vec![TableRow::new(vec!["Ada"]).key("r1")],
            copy_cells: true,
            ..Default::default()
        })
        .render_to_html();

        let cells = tds(&html);
        assert!(cells[0].contains("data-copy-cell"), "{}", cells[0]);
        assert!(cells[0].contains("Click to copy"), "{}", cells[0]);
        assert!(!cells[0].contains("title=\"Ada\""), "{}", cells[0]);
    }

    /// The drag grip and the row-actions ellipsis are REAL lucide `svgs`, the
    /// exact child shapes Vue renders: no `display:contents` host around the
    /// grip, no `span.hk-icon` box around the ellipsis, the same class pairs
    /// and geometry (which is where the surface parity comparator caught the
    /// old hand-drawn grip 70 differences and the old icon-prop box 45).
    #[test]
    fn table_glyphs_are_bare_lucide_svgs() {
        let html = Table(TableProps {
            columns: columns(),
            rows: rows(),
            draggable: true,
            manageable: true,
            ..Default::default()
        })
        .render_to_html();

        assert!(
            html.contains(r#"class="lucide lucide-grip-vertical-icon lucide-grip-vertical""#),
            "the grip must be the lucide grip-vertical svg: {html}"
        );
        assert!(
            html.contains(r#"class="lucide lucide-ellipsis-icon lucide-ellipsis""#),
            "the row-actions glyph must be lucide ellipsis: {html}"
        );
        // The grip's six 1-unit dots and the ellipsis's three.
        for needle in [
            r#"<circle cx="9" cy="12" r="1"></circle>"#,
            r#"<circle cx="9" cy="5" r="1"></circle>"#,
            r#"<circle cx="9" cy="19" r="1"></circle>"#,
            r#"<circle cx="15" cy="12" r="1"></circle>"#,
            r#"<circle cx="15" cy="5" r="1"></circle>"#,
            r#"<circle cx="15" cy="19" r="1"></circle>"#,
            r#"<circle cx="12" cy="12" r="1"></circle>"#,
            r#"<circle cx="19" cy="12" r="1"></circle>"#,
            r#"<circle cx="5" cy="12" r="1"></circle>"#,
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // The drag grip is NOT wrapped in the old paint-inert host, and the
        // row-actions glyph is NOT wrapped in the IconButton icon-prop box.
        let grip_at = html
            .find("hk-table-drag-handle")
            .expect("the drag handle reaches the page");
        let grip_slice = &html[grip_at..];
        let grip_svg = grip_slice.find("<svg").expect("the grip draws an svg");
        assert!(
            !grip_slice[..grip_svg].contains("display:contents"),
            "the grip svg must sit directly in the handle: {html}"
        );
        let manage_at = html
            .find("hk-table-manage-cell")
            .expect("the manage cell reaches the page");
        let manage_slice = &html[manage_at..];
        let manage_svg = manage_slice
            .find("<svg")
            .expect("the ellipsis draws an svg");
        assert!(
            !manage_slice[..manage_svg].contains("hk-icon\""),
            "the ellipsis must not sit in the icon-prop box: {html}"
        );
        assert!(
            manage_slice[..manage_svg].contains("hk-icon-button-icon"),
            "the ellipsis is the IconButton default slot's direct child: {html}"
        );
    }

    // ── sticky pins (2026-12-19 user ruling) ──────────────────────
    // A mutation round left the whole Rust sticky path unguarded (9 of 9
    // mutations survived): these pin the two pure helpers by value and the
    // rendered markup PER CELL, so a dropped class, a flattened offset or a
    // physical inset cannot hide behind a whole-document `contains`.

    #[test]
    fn table_sticky_offsets_stack_per_edge_and_count_only_px() {
        // MUT:rust-sticky-offsets — flattening the running total, sharing it
        // across edges, or counting a non-px width reddens this — on EITHER
        // edge: the fixture carries two start pins AND two end pins.
        let columns = vec![
            TableColumn::new("a", "A")
                .width("44px")
                .sticky(ColumnSticky::Start),
            TableColumn::new("b", "B")
                .width("12rem")
                .sticky(ColumnSticky::Start),
            TableColumn::new("c", "C")
                .width("16px")
                .sticky(ColumnSticky::Start),
            TableColumn::new("d", "D"),
            TableColumn::new("e", "E")
                .width("30px")
                .sticky(ColumnSticky::End),
            TableColumn::new("f", "F")
                .width("20px")
                .sticky(ColumnSticky::End),
        ];
        // TWO end pins: the end edge keeps its OWN running total (a second
        // end pin starts after the first width), so flattening either edge
        // is a different bug - a single end column left that mutation alive.
        assert_eq!(
            table_sticky_offsets(&columns),
            vec![
                Some(0.0),
                Some(44.0),
                Some(44.0),
                None,
                Some(0.0),
                Some(30.0)
            ]
        );
    }

    #[test]
    fn table_sticky_cell_style_is_a_calc_on_the_logical_edge() {
        // MUT:rust-sticky-inset — dropping `calc()`, writing a physical
        // `left`, or letting a body cell inherit the header's `width`
        // reddens this. Header and body take DIFFERENT sizing declarations
        // and the SAME inset.
        let start = TableColumn::new("a", "A")
            .width("44px")
            .sticky(ColumnSticky::Start);
        assert_eq!(
            table_cell_style(&start, Some(0.0), true, false).as_deref(),
            Some(
                "width:44px;inset-inline-start:calc(var(--hk-table-sticky-inset-start,0px) + 0px)"
            )
        );
        assert_eq!(
            table_cell_style(&start, Some(44.0), false, false).as_deref(),
            Some("inset-inline-start:calc(var(--hk-table-sticky-inset-start,0px) + 44px)")
        );
        let end = TableColumn::new("e", "E")
            .width("30px")
            .sticky(ColumnSticky::End);
        assert!(
            table_cell_style(&end, Some(30.0), false, false)
                .unwrap()
                .starts_with("inset-inline-end:calc(")
        );
        // A plain column writes neither.
        assert_eq!(
            table_cell_style(&TableColumn::new("p", "P"), None, false, false),
            None
        );
    }

    #[test]
    fn table_headerless_moves_the_column_width_onto_the_body_cell() {
        // MUT:rust-headerless-width — a headerless table has no <th> to size
        // an auto-layout column, so the body cell must carry the header's
        // `width` declaration; letting it keep the styleless body sizing
        // (or the singleLine clip bounds) reddens this. Mirrors the Vue td
        // rule added in the same change.
        let label = TableColumn::new("a", "A").width("42%");
        // A plain column wraps inside its width: width only, no max-width.
        assert_eq!(
            table_cell_style(&label, None, false, true).as_deref(),
            Some("width:42%")
        );
        // A headered table leaves the body cell alone: the th owns the width.
        assert_eq!(table_cell_style(&label, None, false, false), None);
        // The header cell itself is unchanged either way.
        assert_eq!(
            table_cell_style(&label, None, true, true).as_deref(),
            Some("width:42%")
        );
        // singleLine keeps its clip bound in a headered body and swaps to the
        // sizing declaration when it is the cell that sizes the column.
        let clip = TableColumn::new("s", "S").width("160px").single_line(true);
        assert_eq!(
            table_cell_style(&clip, None, false, false).as_deref(),
            Some("max-width:160px")
        );
        assert_eq!(
            table_cell_style(&clip, None, false, true).as_deref(),
            // Vue emits {maxWidth, width, minWidth} for the same cell.
            Some("max-width:160px;width:160px")
        );
    }

    #[test]
    fn table_sticky_renders_class_edge_and_inset_on_header_and_body() {
        // MUT:rust-sticky-render — dropping the pinned class or the
        // `data-sticky` edge on EITHER the header or the body cell reddens
        // this; so does retargeting the inset to a physical `left`.
        let html = Table(TableProps {
            columns: vec![
                TableColumn::new("a", "A")
                    .width("44px")
                    .sticky(ColumnSticky::Start),
                TableColumn::new("b", "B")
                    .width("16px")
                    .sticky(ColumnSticky::Start),
                TableColumn::new("c", "C"),
                TableColumn::new("d", "D")
                    .width("30px")
                    .sticky(ColumnSticky::End),
                TableColumn::new("e", "E")
                    .width("20px")
                    .sticky(ColumnSticky::End),
            ],
            rows: vec![TableRow::new(vec!["1", "2", "3", "4", "5"]).key("r1")],
            ..Default::default()
        })
        .render_to_html();

        let th = ths(&html);
        assert!(
            th[0].contains("hk-table-cell-pinned") && th[0].contains("data-sticky=\"start\""),
            "{}",
            th[0]
        );
        assert!(
            th[0].contains("inset-inline-start:calc(var(--hk-table-sticky-inset-start,0px) + 0px)"),
            "{}",
            th[0]
        );
        // The second start pin begins where the first ends.
        assert!(th[1].contains("+ 44px)"), "{}", th[1]);
        // A plain column carries none of it.
        assert!(
            !th[2].contains("hk-table-cell-pinned") && !th[2].contains("data-sticky"),
            "{}",
            th[2]
        );
        assert!(
            th[3].contains("data-sticky=\"end\"") && th[3].contains("inset-inline-end:calc("),
            "{}",
            th[3]
        );

        let td = tds(&html);
        assert_eq!(td.len(), 5, "{html}");
        assert!(
            td[0].contains("hk-table-cell-pinned") && td[0].contains("data-sticky=\"start\""),
            "{}",
            td[0]
        );
        assert!(
            td[0].contains("inset-inline-start:calc(var(--hk-table-sticky-inset-start,0px) + 0px)"),
            "{}",
            td[0]
        );
        assert!(td[1].contains("+ 44px)"), "{}", td[1]);
        assert!(!td[2].contains("hk-table-cell-pinned"), "{}", td[2]);
        assert!(td[3].contains("inset-inline-end:calc("), "{}", td[3]);
        // The SECOND end pin starts after the first width (the end edge stacks
        // in reverse: e sits to the left of d).
        assert!(
            td[4].contains("inset-inline-end:calc(var(--hk-table-sticky-inset-end,0px) + 30px)"),
            "{}",
            td[4]
        );
        assert!(th[4].contains("+ 30px)"), "{}", th[4]);
        // The body never takes the header's width declaration.
        assert!(!td[0].contains("width:"), "{}", td[0]);
    }

    #[test]
    fn table_sticky_header_marks_the_root_only_when_asked() {
        // MUT:rust-sticky-header-root — dropping the root class, or marking
        // the table when the flag is off, reddens this.
        let off = Table(TableProps::default()).render_to_html();
        assert!(!off.contains("hk-table-sticky-header"), "{off}");
        let on = Table(TableProps {
            sticky_header: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(
            on.contains("class=\"hk-table hk-table-md hk-table-sticky-header\""),
            "{on}"
        );
        // A headerless table never takes the class, even when asked: there is
        // no header to pin, and the class would strip the inner scroller.
        let headless = Table(TableProps {
            sticky_header: true,
            headerless: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(!headless.contains("hk-table-sticky-header"), "{headless}");
    }
}
