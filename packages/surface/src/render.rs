//! The Rust half of the parity pair: a `ComponentNode` tree rendered to HTML
//! through the real components, with no host.
//!
//! # Why this lives in the surface crate
//!
//! It is one module that reaches `hikari-components`, so a crate of its own
//! would buy nothing but a manifest: the dependency edge has to exist either
//! way, and keeping it in `hikari-surface` keeps the wire contract and the
//! renderer that agrees with it in one release train (the parity fixtures are
//! `include_str!`-ed relative to this crate, so they never drift across a
//! version boundary).
//!
//! The cost is that `hikari-surface` now depends on the component tree, which
//! it deliberately did NOT before. So the edge is **optional and off by
//! default** (the `render` feature). A host that only decodes the wire pays
//! exactly what it paid before; the parity lane turns the feature on. The
//! renderer is a TEST INSTRUMENT — the reference half of "the same fixture
//! renders the same page body in both languages" — not part of the contract a
//! consumer imports.
//!
//! `render` COMPOSES the `icons` feature rather than sitting beside it: every
//! `SurfaceIcon` word resolves through `SurfaceIcon::glyph`, the word -> glyph
//! table that feature carries, so `--features render` without `icons` does not
//! type-check. Declaring the composition is what keeps that edge honest
//! instead of leaving a feature combination that can never build.
//!
//! # What "static" means here
//!
//! No signals, no event wiring, no host: every node becomes an `Element`, and
//! the tree is serialized with `VNode::render_to_html`. The component
//! functions are called directly, so their own props mapping runs — the
//! classes, the header/body split, the default glyph, the action slot — and
//! the addition this module makes is the `data-surface-node` seat the
//! comparator aligns on, plus the child flattening the wire keeps as ids.
//!
//! # No events, and what that means for `action`
//!
//! NOTHING here binds a node's `action` — see the `on_load_more: None` and the
//! `..Default::default()` at every callback field. An action is BEHAVIOUR, and
//! page-body equality cannot see behaviour: a node that declares one renders
//! exactly the markup an action-less one does. So a green parity run says
//! nothing about whether an action fires, and must not be read as if it did.
//! The event half is `packages/vue/src/surface/HkSurfaceHost.tsx`; its vitest
//! suite pins the `filterBar` reset verb and the `popover` refusal by name,
//! while the `table` (`onManage` / `onReorder`) and `loadMore` (`onLoadMore`)
//! event wiring is read from the TSX, not pinned — two lanes because they
//! check two different things.
//!
//! # Kinds this build renders
//!
//! `card` / `row` / `column` / `button` / `tag` / `divider` /
//! `emptyState` / `table` / `loadMore`, plus the `inline` shape of
//! `filterBar` (its `popover` shape is refused by name: the panel is
//! teleported, so it is not part of the document an SSR render produces and
//! the two sides would not be comparing the same page).
//! `statCard` and `trendChart` are declared in the catalog but
//! **not** supported here: their Rust forms carry geometry the Vue form draws
//! from different inputs (a gauge ring / a pen polyline over a time window),
//! so rendering them would compare two different drawings and call the
//! difference a defect. They are refused by name
//! ([`RenderError::UnsupportedKind`]) rather than skipped silently.

use hikari_components::basic::{Button, ButtonProps, Card, CardProps};
use hikari_components::display::{
    EmptyState, EmptyStateFit as CompEmptyStateFit, EmptyStateProps, Tag as HkTag, TagProps,
};
use hikari_components::layout::{
    Align as FlexAlign, Direction, Divider, DividerProps, FlexBox, FlexBoxProps,
    FlexGap as CompFlexGap, Wrap as CompWrap,
};
use hikari_components::prelude::*;
use hikari_components::utils::icon::{
    IconSize, icon_body, icon_classes, lucide_svg_attributes, lucide_svg_markup_with_class,
};
use hikari_components::utils::passthrough::onto_root;

use crate::component::{
    Align, ButtonNode, ButtonVariant, CardNode, ColumnAlign, ColumnNode, ColumnSticky,
    ComponentNode, EmptyStateFit, EmptyStateNode, FilterBarMode, FilterBarNode, FlexGap,
    LoadMoreNode, LoadMoreState, PagerNode, PaginationSize as WirePaginationSize, RowNode,
    SurfaceIcon, TableNode, TableRowActions, TableSize, TagNode, TagVariant, Wrap,
};

/// Why a tree could not be rendered.
#[derive(Clone, PartialEq, Debug)]
pub enum RenderError {
    /// A child id that names no node in the tree.
    UnknownChild {
        /// The node whose `children` named it.
        parent: String,
        /// The dangling id.
        child: String,
    },
    /// A node reached twice inside one ancestry — a malformed tree, not a
    /// reason to blow the stack.
    Cycle {
        /// The id that reappeared up its own chain.
        id: String,
    },
    /// A kind this build declares but does not render (see the module docs).
    UnsupportedKind {
        /// The node id.
        id: String,
        /// The wire kind.
        kind: &'static str,
    },
    /// The flat list named no node at all.
    Empty,
}

impl std::fmt::Display for RenderError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::UnknownChild { parent, child } => {
                write!(f, "node `{parent}` names the unknown child `{child}`")
            }
            Self::Cycle { id } => write!(f, "node `{id}` is its own ancestor"),
            Self::UnsupportedKind { id, kind } => write!(
                f,
                "node `{id}` is a `{kind}`, which this renderer does not support"
            ),
            Self::Empty => write!(f, "the component list is empty"),
        }
    }
}

impl std::error::Error for RenderError {}

/// The flat node list a surface ships, addressed the way patches address it.
///
/// Built from the `openSurface` / `patchComponents` shapes so a host and this
/// renderer walk the very same structure.
#[derive(Clone, Debug, Default)]
pub struct NodeTable {
    /// Insertion-ordered, keyed by id. NOT a `BTreeMap`: the entry points are
    /// derived from this list and EMITTED in its order, and the contract
    /// ships the list in wire (producer) order. A `BTreeMap` would sort the
    /// ids instead, so a two-root surface would render its roots in a
    /// different order on each side of the parity comparison — a difference
    /// the comparator would (correctly, but uselessly) report forever.
    nodes: Vec<(String, ComponentNode)>,
    index: std::collections::BTreeMap<String, usize>,
}

impl NodeTable {
    /// Build the table, last write winning for a duplicated id (the rule a
    /// `patchComponents` upsert follows).
    pub fn new(nodes: impl IntoIterator<Item = ComponentNode>) -> Self {
        let mut table = Self::default();
        for node in nodes {
            let id = node.id().to_string();
            match table.index.get(&id) {
                // A duplicate id keeps its ORIGINAL position and takes the
                // new value, the way a `patchComponents` upsert does.
                Some(&offset) => table.nodes[offset].1 = node,
                None => {
                    table.index.insert(id.clone(), table.nodes.len());
                    table.nodes.push((id, node));
                }
            }
        }
        table
    }

    /// Every node, in WIRE order.
    pub fn iter(&self) -> impl Iterator<Item = &ComponentNode> {
        self.nodes.iter().map(|(_, node)| node)
    }

    /// The node an id names.
    pub fn get(&self, id: &str) -> Option<&ComponentNode> {
        self.index.get(id).map(|&offset| &self.nodes[offset].1)
    }

    /// How many nodes the table holds.
    pub fn len(&self) -> usize {
        self.nodes.len()
    }

    /// Whether the table is empty.
    pub fn is_empty(&self) -> bool {
        self.nodes.is_empty()
    }

    /// The nodes no other node claims as a child, in WIRE order.
    ///
    /// The contract ships a FLAT list, so the entry point has to be derived —
    /// the same derivation the TypeScript host performs.
    pub fn roots(&self) -> Vec<&ComponentNode> {
        let mut claimed = std::collections::BTreeSet::new();
        for (_, node) in &self.nodes {
            for child in node.children() {
                claimed.insert(child.as_str());
            }
        }
        self.nodes
            .iter()
            .map(|(_, node)| node)
            .filter(|node| !claimed.contains(node.id()))
            .collect()
    }
}

/// The seat every rendered node carries: the comparator aligns the two
/// renders on this attribute.
pub const NODE_ATTRIBUTE: &str = "data-surface-node";

/// The class the host frame carries; both renderers must agree on it.
pub const SURFACE_FRAME_CLASS: &str = "hk-surface";

/// Render one node (and its descendants) to HTML, without a frame.
pub fn render_node(table: &NodeTable, node: &ComponentNode) -> Result<String, RenderError> {
    Ok(render_element(table, node, &mut Vec::new())?.render_to_html())
}

/// Render every root of the surface, concatenated in WIRE order (the order the
/// producer listed them), which is what the Vue host emits too.
pub fn render_surface(table: &NodeTable) -> Result<String, RenderError> {
    if table.is_empty() {
        return Err(RenderError::Empty);
    }
    let mut roots = table.roots();
    if roots.is_empty() {
        // A PURE cycle claims every node, leaving no root. Render the first
        // one anyway so the cycle guard reports it instead of the tree
        // vanishing behind "empty surface" — the TypeScript host's rule.
        roots = table.iter().take(1).collect();
    }
    let mut html = String::new();
    for node in roots {
        html.push_str(&render_element(table, node, &mut Vec::new())?.render_to_html());
    }
    Ok(html)
}

/// Render the surface inside the frame both renderers emit — the string the
/// comparator compares, so both sides must produce this exact wrapper.
pub fn render_surface_frame(
    table: &NodeTable,
    surface_id: &str,
    catalog_revision: &str,
) -> Result<String, RenderError> {
    let body = render_surface(table)?;
    Ok(format!(
        "<div class=\"{}\" data-surface-id=\"{}\" data-surface-revision=\"{}\">{}</div>",
        SURFACE_FRAME_CLASS,
        escape_attribute(surface_id),
        escape_attribute(catalog_revision),
        body,
    ))
}

fn render_element(
    table: &NodeTable,
    node: &ComponentNode,
    path: &mut Vec<String>,
) -> Result<Element, RenderError> {
    if path.iter().any(|seen| seen == node.id()) {
        return Err(RenderError::Cycle {
            id: node.id().to_string(),
        });
    }
    path.push(node.id().to_string());

    let children = render_children(table, node, path)?;
    let element = match node {
        ComponentNode::Card(n) => render_card(n, children),
        ComponentNode::Row(n) => render_layout(n, children, true),
        ComponentNode::Column(n) => render_layout(n, children, false),
        ComponentNode::Button(n) => render_button(n),
        ComponentNode::Tag(n) => render_tag(n),
        ComponentNode::Divider(n) => render_divider(&n.id),
        ComponentNode::EmptyState(n) => render_empty_state(n, children),
        ComponentNode::Table(n) => render_table(n),
        ComponentNode::FilterBar(n) => render_filter_bar(n, children)?,
        ComponentNode::LoadMore(n) => render_load_more(n),
        ComponentNode::Pager(n) => render_pager(n),
        ComponentNode::StatCard(n) => {
            return Err(RenderError::UnsupportedKind {
                id: n.id.clone(),
                kind: "statCard",
            });
        }
        ComponentNode::TrendChart(n) => {
            return Err(RenderError::UnsupportedKind {
                id: n.id.clone(),
                kind: "trendChart",
            });
        }
    };

    path.pop();
    Ok(element)
}

fn render_children(
    table: &NodeTable,
    node: &ComponentNode,
    path: &mut Vec<String>,
) -> Result<Vec<Element>, RenderError> {
    let mut rendered = Vec::new();
    for child_id in node.children() {
        let Some(child) = table.get(child_id) else {
            return Err(RenderError::UnknownChild {
                parent: node.id().to_string(),
                child: child_id.clone(),
            });
        };
        rendered.push(render_element(table, child, path)?);
    }
    Ok(rendered)
}

/// Flatten rendered children into one slot value, the way Vue's default slot
/// collects them.
fn slot(children: Vec<Element>) -> Element {
    match children.len() {
        0 => empty_vnode(),
        1 => children.into_iter().next().expect("length checked"),
        _ => VNode::Fragment(children),
    }
}

/// Put the `data-surface-node` seat on a component's root element.
///
/// Every mapped component renders its root through `rsx!`, so the seat is
/// applied after the fact by the crate's own passthrough helper — the very
/// mechanism a host uses, which is why the seat lands where a host's would
/// and the classes stay the component's own.
fn seat(node: Element, id: &str) -> Element {
    onto_root(node, &[(NODE_ATTRIBUTE.to_string(), id.to_string())])
}

fn render_card(node: &CardNode, children: Vec<Element>) -> Element {
    let card = Card(CardProps {
        title: node.title.clone(),
        padded: node.padded,
        children: slot(children),
        ..Default::default()
    });
    seat(card, &node.id)
}

fn render_button(node: &ButtonNode) -> Element {
    use hikari_components::basic::ButtonVariant as CompButtonVariant;

    let button = Button(ButtonProps {
        label: Some(node.label.clone()),
        variant: match node.variant {
            ButtonVariant::Primary => CompButtonVariant::Primary,
            ButtonVariant::Secondary => CompButtonVariant::Secondary,
            ButtonVariant::Ghost => CompButtonVariant::Ghost,
            ButtonVariant::Danger => CompButtonVariant::Danger,
            ButtonVariant::Outline => CompButtonVariant::Outline,
        },
        disabled: node.disabled,
        ..Default::default()
    });
    seat(button, &node.id)
}

fn render_tag(node: &TagNode) -> Element {
    use hikari_components::display::TagVariant as CompTagVariant;

    let tag = HkTag(TagProps {
        variant: match node.variant {
            TagVariant::Default => CompTagVariant::Default,
            TagVariant::Primary => CompTagVariant::Primary,
            TagVariant::Success => CompTagVariant::Success,
            TagVariant::Warning => CompTagVariant::Warning,
            TagVariant::Danger => CompTagVariant::Danger,
            TagVariant::Info => CompTagVariant::Info,
        },
        children: VNode::Text(VText::new(&node.label)),
        ..Default::default()
    });
    seat(tag, &node.id)
}

/// A rule never has children. Its `data-surface-node` seat rides a wrapper,
/// exactly as the TSX host wraps `HkDivider` in its own div.
fn render_divider(id: &str) -> Element {
    let wrapper = rsx! {
        div {
            { Divider(DividerProps::default()) }
        }
    };
    seat(wrapper, id)
}

fn render_empty_state(node: &EmptyStateNode, children: Vec<Element>) -> Element {
    let empty = EmptyState(EmptyStateProps {
        title: node.title.clone(),
        description: node.description.clone(),
        // The name resolves through the contract's own closed vocabulary
        // (`SurfaceIcon`), NOT through the `From<&str>` impl on `MdiIcon` —
        // that conversion silently falls back to `Alert` on an unknown word.
        //
        // An ABSENT icon is a legal wire value (`Option` + `serde(default)`), so
        // it must render too — and render the SAME THING as Vue. Vue's
        // `HkEmptyState` draws `<Package size={48} stroke-width={1.5}/>`; the
        // Rust mirror's own default is a DIFFERENT glyph (the inbox geometry in
        // `EMPTY_STATE_ICON_SVG`, with no class and no `aria-hidden`), so
        // leaning on it put 32 node differences into a kind that declares
        // `icon` at all. `render_default_icon` builds Vue's markup instead.
        icon: Some(
            node.icon
                .map(render_icon)
                .unwrap_or_else(render_default_icon),
        ),
        loading: node.loading,
        fit: match node.fit {
            EmptyStateFit::Page => CompEmptyStateFit::Page,
            EmptyStateFit::Fill => CompEmptyStateFit::Fill,
        },
        boxed: node.boxed,
        action: if children.is_empty() {
            None
        } else {
            Some(slot(children))
        },
    });
    seat(empty, &node.id)
}

fn render_table(node: &TableNode) -> Element {
    use hikari_components::data::{
        ColumnAlign as CompColumnAlign, ColumnSticky as CompColumnSticky, Table, TableColumn,
        TableManageMode, TableProps, TableRow, TableSize as CompTableSize,
    };

    let columns: Vec<TableColumn> = node
        .columns
        .iter()
        .map(|column| TableColumn {
            key: column.key.clone(),
            title: column.title.clone(),
            width: column.width.clone(),
            sortable: column.sortable,
            align: column.align.map(|align| match align {
                ColumnAlign::Left => CompColumnAlign::Left,
                ColumnAlign::Center => CompColumnAlign::Center,
                ColumnAlign::Right => CompColumnAlign::Right,
            }),
            // An ABSENT wire value keeps the component default (true); the
            // component spells that default itself, and `TableColumn::default()`
            // is where it lives — so an absent field takes the default rather
            // than this renderer inventing `false`.
            copyable: column.copyable.unwrap_or(TableColumn::default().copyable),
            single_line: column.single_line,
            min_width: column.min_width.clone(),
            sticky: column.sticky.map(|edge| match edge {
                ColumnSticky::Start => CompColumnSticky::Start,
                ColumnSticky::End => CompColumnSticky::End,
            }),
        })
        .collect();

    let rows: Vec<TableRow> = node
        .rows
        .iter()
        .map(|row| TableRow {
            key: row.key.clone(),
            cells: row.cells.clone(),
            manage: match row.actions {
                TableRowActions::On => TableManageMode::On,
                TableRowActions::Disabled => TableManageMode::Disabled,
                TableRowActions::Off => TableManageMode::Off,
            },
        })
        .collect();

    let table = Table(TableProps {
        columns,
        rows,
        caption: node.caption.clone(),
        size: match node.size {
            TableSize::Small => CompTableSize::Small,
            TableSize::Medium => CompTableSize::Medium,
            TableSize::Large => CompTableSize::Large,
        },
        bordered: node.bordered,
        striped: node.striped,
        hover: node.hover,
        sortable: node.sortable,
        sticky_header: node.sticky_header,
        selectable: node.selectable,
        draggable: node.draggable,
        // The CONTRACT's default (true) — not this component's own, which
        // differs; see `TableNode::copy_cells`.
        copy_cells: node.copy_cells.unwrap_or(true),
        manageable: node.manageable,
        empty_text: node.empty_text.clone().unwrap_or_default(),
        // Sort and selection are the COMPONENT's local presentation state, not
        // wire props (see `TableNode`'s docs): the two renderers disagree
        // about who owns them, so the wire carries only the affordances and this
        // half leaves the component on its unsorted, unselected defaults.
        ..Default::default()
    });
    seat(table, &node.id)
}

fn render_filter_bar(node: &FilterBarNode, children: Vec<Element>) -> Result<Element, RenderError> {
    use hikari_components::data::{FilterBar, FilterBarMode as CompFilterBarMode, FilterBarProps};

    if node.mode == FilterBarMode::Popover {
        // The panel is teleported, so it is not part of the document an SSR
        // render produces — the two sides would not be comparing the same
        // page. Refuse by NAME instead of drawing half of it.
        return Err(RenderError::UnsupportedKind {
            id: node.id.clone(),
            kind: "filterBar/popover",
        });
    }

    let bar = FilterBar(FilterBarProps {
        mode: CompFilterBarMode::Inline,
        active_count: node.active_count,
        label: node.label.clone(),
        disabled: node.disabled,
        children: slot(children),
        ..Default::default()
    });
    Ok(seat(bar, &node.id))
}

fn render_load_more(node: &LoadMoreNode) -> Element {
    use hikari_components::display::{LoadMore, LoadMoreProps, LoadMoreState as CompLoadMoreState};

    let tail = LoadMore(LoadMoreProps {
        state: match node.state {
            LoadMoreState::Idle => CompLoadMoreState::Idle,
            LoadMoreState::Loading => CompLoadMoreState::Loading,
            LoadMoreState::End => CompLoadMoreState::End,
        },
        shown: node.shown,
        total: node.total,
        on_load_more: None,
    });
    seat(tail, &node.id)
}

fn render_pager(node: &PagerNode) -> Element {
    use hikari_components::data::{
        Pagination, PaginationProps, PaginationSize as CompPaginationSize,
    };

    let bar = Pagination(PaginationProps {
        page: node.page,
        page_count: node.page_count,
        total: node.total,
        page_size: node.page_size,
        disabled: node.disabled,
        size: match node.size {
            WirePaginationSize::Small => CompPaginationSize::Small,
            WirePaginationSize::Medium => CompPaginationSize::Medium,
            WirePaginationSize::Large => CompPaginationSize::Large,
        },
        show_total: node.show_total,
        show_sizer: node.show_sizer,
        siblings: node.siblings,
        // NOTHING here binds a node's `action` — page-body equality cannot see
        // behaviour (the module docs). The event half is the TSX host, which
        // fires the action with the target page from the button's own handler.
        on_page_change: None,
        on_size_change: None,
    });
    seat(bar, &node.id)
}
/// The layout props `row` and `column` share.
trait LayoutNode {
    fn node_id(&self) -> &str;
    fn node_align(&self) -> Align;
    fn node_gap(&self) -> FlexGap;
    fn node_wrap(&self) -> Wrap;
}

impl LayoutNode for RowNode {
    fn node_id(&self) -> &str {
        &self.id
    }
    fn node_align(&self) -> Align {
        self.align
    }
    fn node_gap(&self) -> FlexGap {
        self.gap
    }
    fn node_wrap(&self) -> Wrap {
        self.wrap
    }
}

impl LayoutNode for ColumnNode {
    fn node_id(&self) -> &str {
        &self.id
    }
    fn node_align(&self) -> Align {
        self.align
    }
    fn node_gap(&self) -> FlexGap {
        self.gap
    }
    fn node_wrap(&self) -> Wrap {
        Wrap::NoWrap
    }
}

fn render_layout(node: &dyn LayoutNode, children: Vec<Element>, is_row: bool) -> Element {
    let box_props = FlexBoxProps {
        direction: if is_row {
            Direction::Row
        } else {
            Direction::Column
        },
        align: match node.node_align() {
            Align::Start => FlexAlign::Start,
            Align::Center => FlexAlign::Center,
            Align::End => FlexAlign::End,
            Align::Stretch => FlexAlign::Stretch,
            Align::Baseline => FlexAlign::Baseline,
        },
        wrap: if is_row {
            match node.node_wrap() {
                Wrap::NoWrap => CompWrap::NoWrap,
                Wrap::Wrap => CompWrap::Wrap,
                Wrap::WrapReverse => CompWrap::WrapReverse,
            }
        } else {
            CompWrap::NoWrap
        },
        gap: match node.node_gap() {
            FlexGap::None => CompFlexGap::None,
            FlexGap::Gap1 => CompFlexGap::Gap1,
            FlexGap::Gap2 => CompFlexGap::Gap2,
            FlexGap::Gap3 => CompFlexGap::Gap3,
            FlexGap::Gap4 => CompFlexGap::Gap4,
            FlexGap::Gap5 => CompFlexGap::Gap5,
            FlexGap::Gap6 => CompFlexGap::Gap6,
            FlexGap::Gap8 => CompFlexGap::Gap8,
        },
        // A surface layout box is a true flex container, not a `flex: 1`
        // child: the TSX host writes a bare `hk-flex` div, and the Rust
        // component's default `flex: true` would add `hk-flex-1`, which the
        // Vue side never emits.
        flex: false,
        children: slot(children),
        ..Default::default()
    };
    seat(FlexBox(box_props), node.node_id())
}

/// Escape a value the way `render_to_html` escapes an attribute, so a seat
/// this module writes by hand is byte-identical to one the vdom writes.
fn escape_attribute(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for ch in value.chars() {
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#x27;"),
            _ => out.push(ch),
        }
    }
    out
}
/// The Rust glyph a word draws -- now DELEGATED, not re-listed.
///
/// This used to be a second hand-written 22-arm table beside the catalog, so
/// a wrong arm was undetectable: `Bell => MdiIcon::BellOutline` compiled,
/// passed every test, and rendered a different glyph than Vue (measured in
/// review round 6). The mapping now lives in the list the macro expands
/// from, and `glyph()` is generated there.
fn mdi_icon(icon: SurfaceIcon) -> MdiIcon {
    icon.glyph()
}

/// Render one NAMED vocabulary glyph, in the shape Vue's `HkIcon` produces for
/// `{ name, size: 32 }`: `span.hk-icon.hk-icon-32` whose child is the `<svg>`.
///
/// Public so a test can walk EVERY word in the catalog instead of only the one
/// the fixture happens to use.
///
/// This does NOT go through `HkIcon()`. The primitive has to mount its markup
/// through `dangerous_inner_html` (tairitsu builds elements with `createElement`
/// and no SVG namespace — ledger L49), and BOTH of its `svg_attr_host` modes add
/// a host `span` around the `<svg>`. Vue has no such element, so using the
/// primitive would put one extra node above the glyph and shift every descendant
/// path. The markup and the class list therefore come from the primitive's own
/// public helpers (`lucide_svg_markup_with_class`, `icon_classes`), which is what
/// keeps the geometry and the rung the component's rather than this crate's.
///
/// The size handed to the markup builder is 24 — lucide's viewBox size, and
/// therefore what Vue's svg carries in `width`/`height`. The visible box is 32px
/// on both sides because `.hk-icon-32` sets `width: 2rem` and `.hk-icon svg`
/// fills it; the attribute is not the size.
pub fn render_icon(icon: SurfaceIcon) -> Element {
    // Byte-for-byte the tree Vue renders for `HkIcon({ name, size: 32 })`:
    // `span.hk-icon.hk-icon-32` whose child is the `<svg>` itself.
    //
    // Going through `HkIcon()` cannot produce that. The primitive has to
    // mount the glyph through `dangerous_inner_html` (tairitsu creates
    // elements with `createElement` and no SVG namespace — ledger L49), and
    // BOTH of its `svg_attr_host` modes wrap the <svg> in a host span, so a
    // surface would carry one element Vue does not have and every child path
    // below it would shift.
    //
    // This is not a hand-rolled glyph drawing, though: the markup and the
    // class list both come from the primitive's OWN public helpers
    // (`lucide_svg_markup_with_class`, `icon_classes`), so the lucide
    // geometry, the class triple, the `aria-hidden` and the 32 rung are the
    // component's, not this crate's.
    //
    // The `size` handed to the markup builder is 24 — lucide's viewBox size
    // and therefore what Vue's svg carries in its width/height ATTRIBUTES.
    // The visible box is 32px on both sides: it comes from `.hk-icon-32`
    // (`HkIcon.scss:63-66`, `width: 2rem`) plus `.hk-icon svg { width:100%;
    // height:100% }`, not from the attribute.
    let body = icon_body(mdi_icon(icon)).unwrap_or_default();
    let markup = lucide_svg_markup_with_class(&mdi_icon(icon).to_string(), 24, "", &body);
    rsx! {
        span {
            class: icon_classes(IconSize::S32, None),
            dangerous_inner_html: markup,
        }
    }
}

/// The glyph Vue draws when no icon is supplied: `HkEmptyState`'s own
/// `<Package size={48} stroke-width={1.5}/>`.
///
/// Built as a real `<svg>` element rather than mounted through
/// `dangerous_inner_html` on a host span, because this renderer only ever
/// SERIALIZES (`render_to_html`) and never creates DOM: the namespace
/// problem ledger L49 records applies to live mounting, so the wrapper the
/// primitive needs there would be a node Vue does not have.
///
/// The geometry, the class triple AND the frame come from the icon primitive's
/// own public helpers, so none of them is re-typed here: `icon_body` supplies
/// the paths, `lucide_svg_markup_with_class` the class string the named branch
/// also gets, and `lucide_svg_attributes` the attribute NAMES.
///
/// # Why the attribute list is imported and not written out
///
/// This branch used to spell all nine frame attributes by hand while its class
/// came from a helper, so the two halves had different owners: a lucide-side
/// change to the frame set would have moved the named branch (which reads the
/// helper's markup) and left this one behind, and the parity comparator could
/// only notice on a glyph the fixture happens to draw. This branch's frame now
/// comes from the shared list
/// (`hikari_components::utils::icon::LUCIDE_SVG_ATTRIBUTES`), and this function
/// supplies the two values that are its own: the 48px box and the 1.5 stroke
/// Vue's `HkEmptyState` default passes. (The crate writes that frame by hand in
/// other places too; the list's own doc comment says what it does and does not
/// cover.)
fn render_default_icon() -> Element {
    // The word AND the glyph both come from the catalogue's default variant, so
    // they cannot disagree about which word the default stands for.
    let glyph = SurfaceIcon::default();
    let body = icon_body(glyph.glyph()).unwrap_or_default();
    let mut svg = VElement::new("svg");
    for (name, value) in lucide_svg_attributes(Some(48), "1.5", &class_pair_for(glyph)) {
        svg = svg.attr(name, value);
    }
    VNode::Element(Box::new(svg.dangerous_inner_html(body)))
}

/// The class triple a lucide glyph carries, taken from the SAME format the
/// named branch uses so the template is written once.
fn class_pair_for(icon: SurfaceIcon) -> String {
    let name = icon.glyph().to_string();
    let markup = lucide_svg_markup_with_class(&name, 48, "", "");
    // `class="<the triple>"` — take what sits between the quotes.
    let after = markup
        .split("class=\"")
        .nth(1)
        .expect("the helper always writes a class");
    after
        .split('"')
        .next()
        .expect("the class value is quoted")
        .to_string()
}
