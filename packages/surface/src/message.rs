//! The envelope: the four messages a surface round trip is made of.
//!
//! A session opens one surface, patches it, and closes it. Every message is a
//! small JSON object discriminated by `type` (`"openSurface"`,
//! `"patchComponents"`, `"patchData"`, `"closeSurface"`), so a receiver can
//! dispatch on one field before it looks at anything else.
//!
//! # Wire types and their TypeScript views
//!
//! The wire enum carries the full `SurfaceMessage` payload inline, because
//! serde cannot flatten fields next to an internal tag. The generated binding
//! is declared by [`SurfaceMessageView`] — the same tags, each variant naming
//! the payload's own binding instead of repeating it. The two are kept honest
//! by `tests::view_and_wire_shapes_agree`, which decodes the wire form and
//! re-encodes the view form of every message kind and compares them.

use serde::{Deserialize, Serialize};
use serde_json::Value as JsonValue;
use std::collections::BTreeMap;

use crate::view::ComponentNodeView;
use crate::{ComponentNode, DataRef, SurfaceValue};

/// The identity of one surface on one conversation message.
///
/// Opaque to the host: it is whatever the producer minted, echoed back on
/// every patch and on every action the host sends.
#[derive(Clone, PartialEq, Eq, PartialOrd, Ord, Hash, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
pub struct SurfaceId(pub String);

impl SurfaceId {
    /// Wrap a producer-minted id.
    pub fn new(raw: impl Into<String>) -> Self {
        Self(raw.into())
    }

    /// The id as it travels on the wire.
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

impl std::fmt::Display for SurfaceId {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.0)
    }
}

impl From<&str> for SurfaceId {
    fn from(raw: &str) -> Self {
        Self(raw.to_string())
    }
}

/// Replace the component set (upserts, then removals).
///
/// `packages/vue` gets this shape twice: as a whole message variant
/// (`SurfaceMessage.ts`) and as a standalone payload, for a host that applies
/// one patch at a time.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[cfg_attr(feature = "ts", ts(optional_fields))]
#[serde(rename_all = "camelCase")]
pub struct PatchComponents {
    /// Which surface the patch applies to.
    pub surface_id: SurfaceId,
    /// Nodes to insert, or to replace by id.
    #[serde(default)]
    pub upserts: Vec<ComponentNode>,
    /// Node ids to delete. Nothing cascades: a removed parent's children stay
    /// in the table until a patch removes them too.
    #[serde(default)]
    pub removals: Vec<String>,
}

/// Change values inside the data model, addressed by [`DataRef`].
///
/// Like [`PatchComponents`], shipped both as a message variant and standalone.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[cfg_attr(feature = "ts", ts(optional_fields))]
#[serde(rename_all = "camelCase")]
pub struct PatchData {
    /// Which surface the patch applies to.
    pub surface_id: SurfaceId,
    /// Pointer → new value. A map rather than a list of pairs: pointers are
    /// unique by construction, and JSON has no tuple type of its own.
    #[serde(default)]
    #[serde(with = "data_set")]
    #[cfg_attr(feature = "ts", ts(type = "Record<string, unknown>"))]
    pub set: BTreeMap<DataRef, JsonValue>,
    /// Pointers to delete.
    #[serde(default)]
    #[cfg_attr(feature = "ts", ts(as = "Vec<String>"))]
    pub removals: Vec<DataRef>,
}

/// One message in a surface's life.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum SurfaceMessage {
    /// The first message of a surface: the whole component set plus the data
    /// model it reads.
    OpenSurface {
        /// The surface's identity for the rest of its life.
        surface_id: SurfaceId,
        /// The catalog revision the components were authored against; a host
        /// whose [`crate::CATALOG_REVISION`] differs must refuse the surface.
        catalog_revision: String,
        /// The initial nodes. Every id referenced by `children` must appear
        /// here too.
        components: Vec<ComponentNode>,
        /// The initial data model (an object addressed by [`DataRef`]s).
        data: JsonValue,
    },
    /// Insert or replace nodes, then drop nodes by id.
    PatchComponents {
        /// Which surface the patch applies to.
        surface_id: SurfaceId,
        /// Nodes to insert, or to replace by id.
        #[serde(default)]
        upserts: Vec<ComponentNode>,
        /// Node ids to delete.
        #[serde(default)]
        removals: Vec<String>,
    },
    /// Set and remove values in the data model.
    PatchData {
        /// Which surface the patch applies to.
        surface_id: SurfaceId,
        /// Pointer → new value.
        #[serde(default)]
        set: BTreeMap<DataRef, JsonValue>,
        /// Pointers to delete.
        #[serde(default)]
        removals: Vec<DataRef>,
    },
    /// The surface is over; the host may drop its node table and data model.
    CloseSurface {
        /// Which surface is closing.
        surface_id: SurfaceId,
    },
}

/// The host's reading of a surface message: it is generated as
/// `SurfaceMessage.ts` with the same four tags, field names and payload
/// shapes. The golden test encodes a decoded message through this distinct
/// type, so the two shapes cannot drift apart. The golden test encodes a decoded message again
/// through this distinct type, so the two shapes cannot drift apart.
#[derive(Serialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename = "SurfaceMessage"))]
pub enum SurfaceMessageView {
    /// The whole surface, first.
    OpenSurface {
        /// The surface's identity for the rest of its life.
        surface_id: SurfaceId,
        /// The catalog revision the components were authored against.
        catalog_revision: String,
        /// The initial nodes.
        components: Vec<ComponentNodeView>,
        /// The initial data model.
        #[cfg_attr(feature = "ts", ts(type = "unknown"))]
        data: JsonValue,
    },
    /// Insert or replace nodes, then drop nodes by id.
    PatchComponents {
        /// Which surface the patch applies to.
        surface_id: SurfaceId,
        /// Nodes to insert, or to replace by id.
        upserts: Vec<ComponentNodeView>,
        /// Node ids to delete.
        removals: Vec<String>,
    },
    /// Set and remove values in the data model.
    PatchData {
        /// Which surface the patch applies to.
        surface_id: SurfaceId,
        /// Pointer → new value.
        #[cfg_attr(feature = "ts", ts(type = "Record<string, unknown>"))]
        set: BTreeMap<DataRef, SurfaceValue>,
        /// Pointers to delete.
        #[cfg_attr(feature = "ts", ts(type = "Array<string>"))]
        removals: Vec<DataRef>,
    },
    /// The surface is over.
    CloseSurface {
        /// Which surface is closing.
        surface_id: SurfaceId,
    },
}

impl SurfaceMessage {
    /// The surface this message addresses.
    pub fn surface_id(&self) -> &SurfaceId {
        match self {
            Self::OpenSurface { surface_id, .. }
            | Self::PatchComponents { surface_id, .. }
            | Self::PatchData { surface_id, .. }
            | Self::CloseSurface { surface_id } => surface_id,
        }
    }

    /// The discriminant as it travels on the wire (`"openSurface"` …).
    pub fn type_name(&self) -> &'static str {
        match self {
            Self::OpenSurface { .. } => "openSurface",
            Self::PatchComponents { .. } => "patchComponents",
            Self::PatchData { .. } => "patchData",
            Self::CloseSurface { .. } => "closeSurface",
        }
    }

    /// Borrow this message as its generated-binding view.
    ///
    /// The view carries the wire payloads (not their view twins): both
    /// sides decode and encode through serde by the same field names, so
    /// serializing a view reproduces the wire object byte for byte.
    /// Borrow this message as its generated-binding view.
    ///
    /// The view is owned and is built by *mapping* the payload — node types
    /// through [`ComponentNodeView::of`], the borrowed action payload through
    /// the values they serialize to — so the golden test encodes a distinct
    /// type and a divergence in field names or tags shows up as a diff.
    pub fn view(&self) -> SurfaceMessageView {
        match self {
            Self::OpenSurface {
                surface_id,
                catalog_revision,
                components,
                data,
            } => SurfaceMessageView::OpenSurface {
                surface_id: surface_id.clone(),
                catalog_revision: catalog_revision.clone(),
                components: components.iter().map(ComponentNodeView::of).collect(),
                data: data.clone(),
            },
            Self::PatchComponents {
                surface_id,
                upserts,
                removals,
            } => SurfaceMessageView::PatchComponents {
                surface_id: surface_id.clone(),
                upserts: upserts.iter().map(ComponentNodeView::of).collect(),
                removals: removals.clone(),
            },
            Self::PatchData {
                surface_id,
                set,
                removals,
            } => SurfaceMessageView::PatchData {
                surface_id: surface_id.clone(),
                set: set.clone(),
                removals: removals.clone(),
            },
            Self::CloseSurface { surface_id } => SurfaceMessageView::CloseSurface {
                surface_id: surface_id.clone(),
            },
        }
    }
}

/// The four wire discriminants, in the spec's order.
///
/// Used by the tests and by hosts that dispatch on the tag; it is not
/// serialized anywhere.
pub const SURFACE_MESSAGE_TYPES: &[&str] = &[
    "openSurface",
    "patchComponents",
    "patchData",
    "closeSurface",
];

/// A patch's `set` map travels as `{pointer: value}` — `DataRef` is a string
/// on the wire, so this is the plain-object shape the generated binding
/// declares (`Record<string, unknown>`).
mod data_set {
    use std::collections::BTreeMap;

    use serde::{Deserialize, Deserializer, Serialize, Serializer};
    use serde_json::Value;

    use crate::DataRef;

    pub(super) fn serialize<S: Serializer>(
        map: &BTreeMap<DataRef, Value>,
        serializer: S,
    ) -> Result<S::Ok, S::Error> {
        map.iter()
            .map(|(pointer, value)| (pointer.as_str(), value))
            .collect::<BTreeMap<_, _>>()
            .serialize(serializer)
    }

    pub(super) fn deserialize<'de, D: Deserializer<'de>>(
        deserializer: D,
    ) -> Result<BTreeMap<DataRef, Value>, D::Error> {
        let raw = BTreeMap::<String, Value>::deserialize(deserializer)?;
        raw.into_iter()
            .map(|(pointer, value)| DataRef::parse(pointer).map(|key| (key, value)))
            .collect::<Result<_, _>>()
            .map_err(serde::de::Error::custom)
    }
}
