//! Wire contract for model-free Hikari surfaces.
//!
//! A surface is a tree of Hikari components plus the data they read. A server
//! that holds no language model can still build one: it sends one
//! [`SurfaceMessage::OpenSurface`], then patches it with
//! [`SurfaceMessage::PatchComponents`] / [`SurfaceMessage::PatchData`] as the
//! user acts on it. The host renders the tree with the very components the
//! [`ComponentKind`] names, so the contract is deliberately small and closed:
//! a kind outside the catalog is a deserialization error, never a fallback
//! widget.
//!
//! # Two languages, one declaration
//!
//! Everything here is declared once, in Rust. The TypeScript side is a
//! *generated* artifact (`cargo test -p hikari-surface --lib --features ts
//! export_bindings` writes `packages/vue/src/generated/*.ts`), never a
//! hand-maintained mirror — see the workspace rule that cross-language
//! contracts flow one way only.
//!
//! # Version handshake
//!
//! [`CATALOG_REVISION`] is a compile-time constant derived from this crate's
//! version, and a host compiles it in as well. [`SurfaceMessage::OpenSurface`]
//! carries the revision the components were authored against; a host whose
//! own constant differs refuses the surface and renders a visible error
//! instead (fail-closed). Any change to the catalog — a new kind, a renamed
//! prop — therefore has to move the crate version, which moves the revision.
//!
//! # The parity renderer
//!
//! The crate also carries a static renderer ([`render`], behind the `render`
//! feature): it walks a `ComponentNode` tree through the real components in
//! `hikari-components` and serializes the result with `render_to_html`, so
//! the Rust half of "the same fixture renders the same page body" is
//! executable rather than asserted. It is OFF by default on purpose — the
//! contract must stay cheap to depend on, and only the parity lane needs the
//! component tree.
//!
//! # What is *not* enforced here
//!
//! Per §1 of the spec, a same-kind unknown *field* is tolerated (serde's
//! default): the props whitelist is enforced by the revision handshake rather
//! than by `deny_unknown_fields`, which an internally tagged enum cannot
//! combine with its own tag decoding. Unknown `kind` / `type` values *are*
//! rejected, because the tag itself is part of the closed vocabulary.

mod component;
mod data_ref;
mod message;
#[cfg(feature = "render")]
pub mod render;

#[cfg(all(test, feature = "render"))]
mod render_tests;

pub use component::{
    Align, ButtonNode, ButtonVariant, COMPONENT_KINDS, CardNode, ColumnAlign, ColumnNode,
    ColumnSticky, ComponentNode, DividerNode, EmptyStateFit, EmptyStateNode, FilterBarMode,
    FilterBarNode, FlexGap, LoadMoreNode, LoadMoreState, PagerNode, PaginationSize, RowNode,
    SortDirection, StatCardNode, StatTone, SurfaceData, SurfaceIcon, TableColumn, TableNode,
    TableRow, TableRowActions, TableSize, TagNode, TagVariant, TrendChartNode, TrendPen,
    TrendPoint, TrendThresholds, TypedAction, Wrap,
};
pub use data_ref::{DataPointer, DataRef, DataRefError, PointerMismatch, Segment};
pub use message::{PatchComponents, PatchData, SURFACE_MESSAGE_TYPES, SurfaceId, SurfaceMessage};

/// The generated-binding views. These are not part of the wire vocabulary —
/// they exist so ts-rs can name the shared node tail once per node instead of
/// inlining it eight times — but a host may import them for that reason.
pub mod view {
    pub use crate::component::{
        ActionableNode, ButtonNodeView, CardNodeView, ColumnNodeView, ComponentNodeView,
        DividerNodeView, EmptyStateNodeView, FilterBarNodeView, LoadMoreNodeView, NodeFields,
        PagerNodeView, RowNodeView, StatCardNodeView, TableNodeView, TagNodeView,
        TrendChartNodeView,
    };
    pub use crate::message::SurfaceMessageView;
}

/// The catalog revision a surface was authored against, and the one a host
/// must agree on to render it.
///
/// Derived from the crate version, so it moves by exactly the same amount as
/// the contract: `hikari-surface@<CARGO_PKG_VERSION>`. Hosts compile this in
/// (rather than trusting the wire) and reject any [`SurfaceMessage::OpenSurface`]
/// whose `catalogRevision` differs.
pub const CATALOG_REVISION: &str = concat!("hikari-surface@", env!("CARGO_PKG_VERSION"));

/// Re-exported so a consumer that only wants the value type does not have to
/// name `serde_json` itself.
pub use serde_json::Value as SurfaceValue;

#[cfg(test)]
mod tests;
