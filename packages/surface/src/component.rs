//! The closed component catalog: which Hikari components a surface may use and
//! which props each one accepts.
//!
//! Every kind here maps to a real Rust component in `packages/components` and
//! to the Vue component of the same name — the prop names below are the ones
//! those components already take, spelled in camelCase because that is the
//! wire dialect. A surface that asks for a kind outside this list fails to
//! deserialize; there is no generic fallback widget.
//!
//! # Why the node types stand alone in TypeScript
//!
//! serde cannot combine `#[serde(flatten)]` with an internal tag, so each wire
//! node inlines the shared `id` / `children` / `action` tail. TypeScript *can*
//! flatten, so each wire node also has a view twin ([`CardNodeView`] …) that
//! hoists the tail into one `#[ts(flatten)]` field, and the generated binding
//! composes it with `&`.
//!
//! The tail comes in two shapes, and only the second is flattened:
//!
//! * [`NodeFields`] (`id` + `children`) is a bare field bundle with no view
//!   twin. It is exported only so its `NodeFields.ts` reaches
//!   consumers who want the id/children pair by name; nothing flattens it.
//! * [`ActionableNode`] (`id` + `children` + `action`) is what the view twins
//!   actually flatten.

use serde::{Deserialize, Serialize};
use serde_json::Value as JsonValue;
use std::collections::BTreeMap;

use crate::DataRef;

// ---------------------------------------------------------------------------
// Shared vocabulary borrowed verbatim from the components
// ---------------------------------------------------------------------------

/// Stat card tone — the values of `StatTone` (`components/src/data/stat_card.rs`).
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum StatTone {
    /// Positive delta.
    Success,
    /// Watch out.
    Warning,
    /// Bad.
    Error,
    /// Neutral information.
    Info,
    /// The brand colour.
    Primary,
    /// De-emphasised (the component default).
    #[default]
    Muted,
}

/// Button variant — the values of `ButtonVariant` (`components/src/basic/button.rs`).
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum ButtonVariant {
    /// The main action on a screen (the component default).
    #[default]
    Primary,
    /// A secondary action next to the primary one.
    Secondary,
    /// A borderless, low-emphasis action.
    Ghost,
    /// A destructive action.
    Danger,
    /// An outlined action.
    Outline,
}

/// Tag variant — the values of `TagVariant` (`components/src/display/tag.rs`).
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum TagVariant {
    /// Neutral (the component default).
    #[default]
    Default,
    /// The brand colour.
    Primary,
    /// Positive.
    Success,
    /// Watch out.
    Warning,
    /// Bad.
    Danger,
    /// Neutral information.
    Info,
}

/// Layout gap step — the values of `FlexGap` (`components/src/layout/flex.rs`).
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum FlexGap {
    /// No gap (the component default).
    #[default]
    None,
    /// `gap-1` step.
    Gap1,
    /// `gap-2` step.
    Gap2,
    /// `gap-3` step.
    Gap3,
    /// `gap-4` step.
    Gap4,
    /// `gap-5` step.
    Gap5,
    /// `gap-6` step.
    Gap6,
    /// `gap-8` step (the scale skips 7).
    Gap8,
}

/// Line wrapping — the values of `Wrap` (`components/src/layout/flex.rs`).
///
/// A row wraps only when it says so: the component's `Wrap` default is
/// `NoWrap`, and the contract follows it (a `bool` cannot say "reverse", and
/// its `true` default pointed the wrong way).
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum Wrap {
    /// Keep every child on one line (the component default).
    #[default]
    NoWrap,
    /// Let children flow onto new lines.
    Wrap,
    /// Let children flow onto new lines, in reverse order.
    WrapReverse,
}

/// Cross-axis alignment — the values of `Align` (`components/src/layout/flex.rs`).
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum Align {
    /// Pack at the start (the component default).
    #[default]
    Start,
    /// Centre.
    Center,
    /// Pack at the end.
    End,
    /// Fill the cross axis.
    Stretch,
    /// Align baselines.
    Baseline,
}

/// An event raised by a component, with the data-model pointers whose current
/// values travel back with it.
///
/// `context` is a pointer *map*, not a copy: the host resolves each
/// [`DataRef`] against the surface's data model when the event fires and sends
/// the resolved values back, so the server never needs the client's copy of
/// the model to interpret an action it defined itself.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct TypedAction {
    /// The server-side event name (e.g. `"filter_channel"`).
    pub event: String,
    /// Event field name → pointer into the surface's data model.
    #[serde(default)]
    #[serde(with = "context_pointers")]
    #[cfg_attr(feature = "ts", ts(as = "BTreeMap<String, String>"))]
    pub context: BTreeMap<String, DataRef>,
}

/// The action context travels as `{field: "/pointer"}` — a `DataRef` is a
/// string on the wire, so the JSON shape is a plain string map and the
/// generated binding can say so without naming the newtype.
mod context_pointers {
    use std::collections::BTreeMap;

    use serde::{Deserialize, Deserializer, Serialize, Serializer};

    use crate::DataRef;

    pub(super) fn serialize<S: Serializer>(
        map: &BTreeMap<String, DataRef>,
        serializer: S,
    ) -> Result<S::Ok, S::Error> {
        map.iter()
            .map(|(key, value)| (key.as_str(), value.as_str()))
            .collect::<BTreeMap<_, _>>()
            .serialize(serializer)
    }

    pub(super) fn deserialize<'de, D: Deserializer<'de>>(
        deserializer: D,
    ) -> Result<BTreeMap<String, DataRef>, D::Error> {
        let raw = BTreeMap::<String, String>::deserialize(deserializer)?;
        raw.into_iter()
            .map(|(key, pointer)| DataRef::parse(pointer).map(|value| (key, value)))
            .collect::<Result<_, _>>()
            .map_err(serde::de::Error::custom)
    }
}

// ---------------------------------------------------------------------------
// Series types for `trendChart`
// ---------------------------------------------------------------------------

/// One sample of a trend series (`TrendPoint`).
#[derive(Clone, Copy, PartialEq, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct TrendPoint {
    /// Epoch milliseconds.
    pub time: f64,
    /// The sampled value.
    pub value: f64,
}

/// Per-series alarm limits (`AlarmThresholds`). Every limit is optional: a
/// series may declare only the two that matter to it.
#[derive(Clone, Copy, PartialEq, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase", optional_fields))]
#[serde(rename_all = "camelCase")]
pub struct TrendThresholds {
    /// High-high limit.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub hh: Option<f64>,
    /// High limit.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub h: Option<f64>,
    /// Low limit.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub l: Option<f64>,
    /// Low-low limit.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ll: Option<f64>,
}

/// One labelled series (`TrendPen`).
#[derive(Clone, PartialEq, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase", optional_fields))]
#[serde(rename_all = "camelCase")]
pub struct TrendPen {
    /// Series label.
    pub label: String,
    /// Samples in ascending time order.
    #[serde(default)]
    pub data: Vec<TrendPoint>,
    /// Alarm limits drawn as guides.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub thresholds: Option<TrendThresholds>,
}

// ---------------------------------------------------------------------------
// Node shapes
// ---------------------------------------------------------------------------
//
// Each kind is declared twice: the wire struct (what serde reads and writes,
// with the shared tail inlined because serde cannot flatten next to an
// internal tag) and a view struct with the same fields in the same order but
// the tail flattened, which is what ts-rs turns into the generated binding.
// The two cannot drift: `tests::view_patterns_encode_the_wire_document`
// serializes one of every kind and compares the wire JSON with the view's
// re-encoded JSON key by key.

/// The shared `id` / `children` tail of every node.
#[derive(Clone, PartialEq, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct NodeFields {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order.
    #[serde(default)]
    pub children: Vec<String>,
}

/// A node that may raise an event — the shared tail plus `action`.
#[derive(Clone, PartialEq, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct ActionableNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order.
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
}

/// A `card` node — a titled, padded container (`Card`).
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct CardNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order.
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// Header title; omit for a header-less card.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    /// Body padding (`CardProps::padded`, default `true`).
    #[serde(default = "default_true")]
    pub padded: bool,
}

/// [`CardNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct CardNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// Header title; omit for a header-less card.
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    /// Body padding (`CardProps::padded`, default `true`).
    #[serde(default = "default_true")]
    pub padded: bool,
}

/// A `row` node — a horizontal layout container.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct RowNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order.
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// Spacing between children.
    #[serde(default)]
    pub gap: FlexGap,
    /// Line wrapping.
    #[serde(default)]
    pub wrap: Wrap,
    /// Cross-axis alignment.
    #[serde(default)]
    pub align: Align,
}

/// [`RowNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct RowNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// Spacing between children.
    pub gap: FlexGap,
    /// Line wrapping.
    pub wrap: Wrap,
    /// Cross-axis alignment.
    pub align: Align,
}

/// A `column` node — a vertical layout container.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct ColumnNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order.
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// Spacing between children.
    #[serde(default)]
    pub gap: FlexGap,
    /// Cross-axis alignment.
    #[serde(default)]
    pub align: Align,
}

/// [`ColumnNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct ColumnNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// Spacing between children.
    pub gap: FlexGap,
    /// Cross-axis alignment.
    pub align: Align,
}

/// A `statCard` node — one KPI (`StatCard`).
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct StatCardNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order.
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// The metric name.
    #[serde(default)]
    pub label: String,
    /// The headline value, pre-formatted by the producer.
    #[serde(default)]
    pub value: String,
    /// Colour tone.
    #[serde(default)]
    pub tone: StatTone,
    /// Secondary line under the value.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub hint: Option<String>,
    /// Unit rendered inside the ring under the value.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub unit: Option<String>,
    /// Gauge percentage (clamped to 0–100 by the component).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pct: Option<f64>,
}

/// [`StatCardNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct StatCardNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// The metric name.
    pub label: String,
    /// The headline value, pre-formatted by the producer.
    pub value: String,
    /// Colour tone.
    pub tone: StatTone,
    /// Secondary line under the value.
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub hint: Option<String>,
    /// Unit rendered inside the ring under the value.
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub unit: Option<String>,
    /// Gauge percentage (clamped to 0–100 by the component).
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pct: Option<f64>,
}

/// A `trendChart` node — a multi-series line chart (`TrendChart`).
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct TrendChartNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order (a chart is a leaf in practice).
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// The labelled series.
    #[serde(default)]
    pub pens: Vec<TrendPen>,
    /// CSS height of the chart (`TrendChartProps::height`).
    #[serde(default = "default_trend_height")]
    pub height: String,
    /// Rolling window length in milliseconds.
    #[serde(default = "default_trend_window_ms")]
    pub time_window_ms: f64,
    /// Draw the alarm threshold guides.
    #[serde(default = "default_true")]
    pub show_thresholds: bool,
}

/// [`TrendChartNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct TrendChartNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// The labelled series.
    pub pens: Vec<TrendPen>,
    /// CSS height of the chart (`TrendChartProps::height`).
    pub height: String,
    /// Rolling window length in milliseconds.
    pub time_window_ms: f64,
    /// Draw the alarm threshold guides.
    pub show_thresholds: bool,
}

/// A `button` node — a labelled action (`Button`).
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct ButtonNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order (a button's text is `label`).
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// The visible label (also the accessible name unless overridden).
    #[serde(default)]
    pub label: String,
    /// Semantic variant.
    #[serde(default)]
    pub variant: ButtonVariant,
    /// Native disabled state.
    #[serde(default)]
    pub disabled: bool,
}

/// [`ButtonNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct ButtonNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// The visible label (also the accessible name unless overridden).
    pub label: String,
    /// Semantic variant.
    pub variant: ButtonVariant,
    /// Native disabled state.
    pub disabled: bool,
}

/// A `tag` node — a small status chip (`Tag`).
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct TagNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order (a tag's text is `label`).
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// The chip text (the Vue component's default slot).
    #[serde(default)]
    pub label: String,
    /// Semantic variant.
    #[serde(default)]
    pub variant: TagVariant,
}

/// [`TagNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct TagNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// The chip text (the Vue component's default slot).
    pub label: String,
    /// Semantic variant.
    pub variant: TagVariant,
}

/// A `divider` node — a divider rule (`Divider`); the catalog whitelists no
/// props beyond the shared tail.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct DividerNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order (a rule never has any).
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
}

/// [`DividerNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct DividerNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
}

// ---------------------------------------------------------------------------
// The icon vocabulary
// ---------------------------------------------------------------------------

/// Declares the icon vocabulary ONCE and derives everything else from it.
///
/// Writing the enum, its `ALL` array and its word -> glyph table as three
/// hand-maintained lists let them disagree: a variant added to the enum with
/// its arms filled in -- exactly what the compiler hints tell you to do --
/// left every test green with 23 variants against 22 rows, and `COUNT`
/// (which derives from `ALL`) moved with the wrong side. Generating all of
/// them from ONE list makes the disagreement unrepresentable.
///
/// # Why the word -> glyph table lives here and not in a renderer
///
/// "Which lucide glyph does the word `bell` draw" is part of what the word
/// MEANS, not part of how it is drawn, so it is declared beside the enum and
/// generated from the same list.
///
/// Be exact about what that buys. Generating from ONE list guarantees that
/// **every word has an arm and none falls back** -- the `_ => MdiIcon::Alert`
/// shortcut is a compile error, and an arm naming a glyph that does not exist
/// is a compile error too. It does NOT guarantee that a given arm is *right*:
/// `Bell => MdiIcon::BellOutline`, or `Bell => MdiIcon::Alert`, compiles and
/// passes every test in this crate. Nothing here compares the drawn picture
/// against Vue's; that is the icon-body parity lane's job, not the contract's.
/// The drift this DOES prevent is structural: a word added to the enum
/// without an arm, an arm added for a word that does not exist, and a
/// fallback that would turn an unknown word into a confident wrong glyph.
macro_rules! surface_icon_catalog {
    ($( $(#[$meta:meta])* $variant:ident => $glyph:ident ),* $(,)?) => {
        /// The icon names a surface may carry on an `emptyState` -- a CLOSED,
        /// cross-language vocabulary.
        ///
        /// # Why a closed list, and why this one
        ///
        /// The two sides resolve an icon name through wholly different
        /// machinery and agree only on an INTERSECTION:
        ///
        /// * Rust (`hikari-icons`) has `MdiIcon`, a closed enum of 95 variants
        ///   that collapses to 93 unique `Display` strings, keyed by
        ///   Material-style kebab names. Its `From<&str>` FALLS BACK to
        ///   `MdiIcon::Alert` for anything unknown -- the silent-wrong-glyph
        ///   behaviour this contract must never inherit.
        /// * Vue (`iconRegistry.ts`) has a hand-picked lucide `REGISTRY`
        ///   keyed by PascalCase export name, and `iconByName` TOLERATES kebab
        ///   input by PascalCasing it. Its unknown fallback is `Info`.
        ///
        /// A word qualifies only if BOTH sides, AND the wire word itself, name
        /// the same lucide module. Rust's `MdiIcon` `Display` string is looked
        /// up in `scripts/icons/lucide_map.py` before it reaches lucide, and
        /// that table REDIRECTS some names. `arrow-up` is the measured case:
        /// it maps to `circle-arrow-up`, so Rust drew a circled arrow under
        /// the class `lucide-arrow-up` while Vue drew lucide's plain arrow --
        /// the class matched and the PICTURE did not. That is why a word both
        /// sides nominally "have" can still be excluded here.
        ///
        /// The wire spelling is the kebab form (because `iconByName`
        /// transforms kebab -> Pascal and the Rust side is already kebab), and
        /// an unknown name is a DESERIALIZATION ERROR -- never a silent
        /// `Alert` / `Info`.
        ///
        /// Every variant documents both resolutions, so the two halves are one
        /// row rather than two lists that happen to overlap.
        ///
        /// # Adding or removing a word moves the REVISION
        ///
        /// The word list is part of the catalog in exactly the sense `lib.rs`
        /// means: a host compiled against a different list cannot render a
        /// surface that uses a word it does not know. An unknown word is a
        /// deserialization error (the enum is closed), so the failure is
        /// fail-closed and never a silently wrong glyph -- but it is still a
        /// wire break, and the revision handshake is what turns it into one
        /// visible, deliberate refusal instead of a decode error at whatever
        /// later moment a surface happens to use the word.
        ///
        /// So: changing this variant set REQUIRES the same crate-version bump
        /// that adding a `ComponentNode` kind does. The catalogue rule in
        /// `lib.rs` is the authority; this is the reminder where the list
        /// lives.
        ///
        /// `Default` is derived because every vocabulary enum in this file derives it
        /// (the structural `ComponentNode` enums excepted);
        /// **no field consumes it**. `icon` is `Option<SurfaceIcon>` so that an
        /// absent icon and an explicit one stay distinct on the wire, and the two
        /// render differently. Do not reach for `unwrap_or_default()`: it would
        /// collapse that distinction into the default word, `package`.
        #[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
        #[cfg_attr(
            feature = "ts",
            derive(ts_rs::TS),
            ts(export, export_to = "packages/vue/src/generated/")
        )]
        #[cfg_attr(feature = "ts", ts(rename_all = "kebab-case"))]
        #[serde(rename_all = "kebab-case")]
        pub enum SurfaceIcon {
            $(
                $(#[$meta])*
                $variant,
            )*
        }

        impl SurfaceIcon {
            /// Every variant, in declaration order -- DERIVED from the same
            /// list that declares the enum, never written beside it.
            pub const ALL: &'static [Self] = &[$(Self::$variant),*];

            /// How many variants the vocabulary has.
            pub const COUNT: usize = Self::ALL.len();
        }

        #[cfg(feature = "icons")]
        impl SurfaceIcon {
            /// The Rust glyph this word draws.
            ///
            /// Generated from the SAME list that declares the enum, so the
            /// word -> glyph mapping has exactly one place it can be written.
            ///
            /// # Why the `deny` and not just the missing `_` arm
            ///
            /// A missing `_` arm makes the match total only while nothing else
            /// changes: appending `_ => MdiIcon::Alert` after the last arm
            /// compiles with nothing worse than an `unreachable_patterns`
            /// WARNING, and this workspace runs no `-D warnings` on the normal
            /// build, so it would stay green. The attribute turns that warning
            /// into the compile error it should be, which is what actually
            /// keeps the fallback out.
            ///
            /// The attribute was LOST once already, when this table moved and
            /// the old function carrying it was deleted -- a fixed defect
            /// reintroduced by the next rewrite. It sits next to the match it
            /// guards.
            ///
            /// Public because the mapping IS the contract: a host that draws
            /// these words has to resolve them the same way. The return type
            /// is the same type `hikari-components::prelude::MdiIcon` names --
            /// it is a re-export of `hikari_icons::MdiIcon`, and nothing more:
            /// `packages/components` neither depends on this crate nor
            /// references `SurfaceIcon`, so no other coupling is implied.
            /// Reachable only with the non-default `icons` feature on.
            #[deny(unreachable_patterns)]
            pub fn glyph(self) -> ::hikari_icons::MdiIcon {
                match self {
                    $(Self::$variant => ::hikari_icons::MdiIcon::$glyph,)*
                }
            }
        }
    };
}

surface_icon_catalog! {
    #[doc = " `arrow-right` -- `MdiIcon::ArrowRight` in Rust, `ArrowRight` in the Vue registry."]
    ArrowRight => ArrowRight,
    #[doc = " `bell` -- `MdiIcon::Bell` in Rust, `Bell` in the Vue registry."]
    Bell => Bell,
    #[doc = " `calendar` -- `MdiIcon::Calendar` in Rust, `Calendar` in the Vue registry."]
    Calendar => Calendar,
    #[doc = " `check` -- `MdiIcon::Check` in Rust, `Check` in the Vue registry."]
    Check => Check,
    #[doc = " `chevron-down` -- `MdiIcon::ChevronDown` in Rust, `ChevronDown` in the Vue registry."]
    ChevronDown => ChevronDown,
    #[doc = " `chevron-left` -- `MdiIcon::ChevronLeft` in Rust, `ChevronLeft` in the Vue registry."]
    ChevronLeft => ChevronLeft,
    #[doc = " `chevron-right` -- `MdiIcon::ChevronRight` in Rust, `ChevronRight` in the Vue registry."]
    ChevronRight => ChevronRight,
    #[doc = " `chevron-up` -- `MdiIcon::ChevronUp` in Rust, `ChevronUp` in the Vue registry."]
    ChevronUp => ChevronUp,
    #[doc = " `circle` -- `MdiIcon::Circle` in Rust, `Circle` in the Vue registry."]
    Circle => Circle,
    #[doc = " `image` -- `MdiIcon::Image` in Rust, `Image` in the Vue registry."]
    Image => Image,
    #[doc = " `layers` -- `MdiIcon::Layers` in Rust, `Layers` in the Vue registry."]
    Layers => Layers,
    #[doc = " `minus` -- `MdiIcon::Minus` in Rust, `Minus` in the Vue registry."]
    Minus => Minus,
    #[doc = " `package` -- `MdiIcon::Package` in Rust, `Package` in the Vue registry."]
    #[default]
    Package => Package,
    #[doc = " `pause` -- `MdiIcon::Pause` in Rust, `Pause` in the Vue registry."]
    Pause => Pause,
    #[doc = " `pencil` -- `MdiIcon::Pencil` in Rust, `Pencil` in the Vue registry."]
    Pencil => Pencil,
    #[doc = " `play` -- `MdiIcon::Play` in Rust, `Play` in the Vue registry."]
    Play => Play,
    #[doc = " `plus` -- `MdiIcon::Plus` in Rust, `Plus` in the Vue registry."]
    Plus => Plus,
    #[doc = " `star` -- `MdiIcon::Star` in Rust, `Star` in the Vue registry."]
    Star => Star,
    #[doc = " `table` -- `MdiIcon::Table` in Rust, `Table` in the Vue registry."]
    Table => Table,
    #[doc = " `tag` -- `MdiIcon::Tag` in Rust, `Tag` in the Vue registry."]
    Tag => Tag,
    #[doc = " `upload` -- `MdiIcon::Upload` in Rust, `Upload` in the Vue registry."]
    Upload => Upload,
}

/// An `emptyState` node -- the shared "nothing here yet" panel
/// (`HkEmptyState`).
///
/// # Two degradations, on purpose
///
/// Vue's `HkEmptyState` takes an icon *component* (`props.icon`) plus an
/// `icon` slot that wins over it, and an `action` slot. A surface wire is
/// data, not code, so neither can travel as a component:
///
/// * `icon` degrades to a name from the CLOSED cross-language vocabulary
///   ([`SurfaceIcon`]) -- not an arbitrary `HkIcon` key. A name outside that
///   set is a deserialization error, because the other side could not resolve
///   it to the same glyph. `None` and `Some(..)` are different renders: `None`
///   means the component's own default glyph, while a supplied name selects a
///   specific one.
/// * `action` degrades to `children`: the action slot renders the child nodes
///   (a `button` node, typically) instead of arbitrary elements.
///
/// Both are registered in the change that introduced the kind; the Rust
/// mirror (`components/src/display/empty_state.rs`) takes `Option<Element>`
/// for them and is therefore the lower half of the same mapping, not a second
/// source of truth.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct EmptyStateNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order -- the `action` slot's contents.
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// Heading text; absent (or empty) omits `p.hk-empty-title`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    /// Supporting copy; same truthiness rule as `title`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    /// The glyph, from the closed cross-language vocabulary ([`SurfaceIcon`]).
    /// Absent draws the component's own default; a supplied word selects one.
    /// Degraded from Vue's icon *component* -- see the type docs.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon: Option<SurfaceIcon>,
    /// Loading variant: only the centered spinner plus the screen-reader text.
    #[serde(default)]
    pub loading: bool,
    /// `page` (default) or `fill` -- Vue's `fit` prop.
    #[serde(default)]
    pub fit: EmptyStateFit,
    /// Draw the component's own surface (Vue default false).
    #[serde(default)]
    pub boxed: bool,
}

/// `fit` -- the values of `HkEmptyState`'s `fit` prop: `page` = a bounded card
/// on desktop, `fill` = stretch to the host container.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum EmptyStateFit {
    /// Bounded, centered card on desktop (the component default).
    #[default]
    Page,
    /// Stretch to the host container.
    Fill,
}

/// [`EmptyStateNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct EmptyStateNodeView {
    /// `id` / `children` / `action` -- the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// Heading text; absent (or empty) omits `p.hk-empty-title`.
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    /// Supporting copy; same truthiness rule as `title`.
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    /// The glyph, from the closed cross-language vocabulary ([`SurfaceIcon`]).
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub icon: Option<SurfaceIcon>,
    /// Loading variant: only the centered spinner plus the screen-reader text.
    pub loading: bool,
    /// `page` (default) or `fill` -- Vue's `fit` prop.
    pub fit: EmptyStateFit,
    /// Draw the component's own surface (Vue default false).
    pub boxed: bool,
}

// ---------------------------------------------------------------------------
// The catalog itself
// ---------------------------------------------------------------------------

/// Every component a surface may use. Closed on purpose: the tag is part of
/// the vocabulary, so an unknown `kind` is a deserialization error.
///
/// Each variant inlines its props (the spec's shape) — serde cannot combine
/// `flatten` with an internal tag, and inlining keeps the whitelist readable
/// next to the shared `id` / `children` / `action` tail.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum ComponentNode {
    /// A titled, padded container.
    Card(CardNode),
    /// A horizontal layout container.
    Row(RowNode),
    /// A vertical layout container.
    Column(ColumnNode),
    /// One KPI.
    StatCard(StatCardNode),
    /// A multi-series line chart.
    TrendChart(TrendChartNode),
    /// A labelled action.
    Button(ButtonNode),
    /// A small status chip.
    Tag(TagNode),
    /// A divider rule.
    Divider(DividerNode),
    /// The shared "nothing here yet" panel.
    EmptyState(EmptyStateNode),
}

/// The component node as the host reads it: the same tags as
/// [`ComponentNode`], each variant composed from its [`ActionableNode`] tail
/// and its own props.
///
/// `ComponentNode.ts` is generated from this type: the node the host
/// switches on `kind` and narrows to one props set.
#[derive(Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(
    feature = "ts",
    ts(rename_all = "camelCase", rename_all_fields = "camelCase")
)]
#[serde(tag = "kind", rename_all = "camelCase")]
#[serde(rename_all_fields = "camelCase")]
pub enum ComponentNodeView {
    /// A titled, padded container.
    Card(CardNodeView),
    /// A horizontal layout container.
    Row(RowNodeView),
    /// A vertical layout container.
    Column(ColumnNodeView),
    /// One KPI.
    StatCard(StatCardNodeView),
    /// A multi-series line chart.
    TrendChart(TrendChartNodeView),
    /// A labelled action.
    Button(ButtonNodeView),
    /// A small status chip.
    Tag(TagNodeView),
    /// A divider rule.
    Divider(DividerNodeView),
    /// The shared "nothing here yet" panel.
    EmptyState(EmptyStateNodeView),
}

impl ComponentNodeView {
    /// Build the view twin of `node` — the same JSON, with the shared tail
    /// factored out into [`ActionableNode`].
    pub fn of(node: &ComponentNode) -> Self {
        match node {
            ComponentNode::Card(n) => Self::Card(CardNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                title: n.title.clone(),
                padded: n.padded,
            }),
            ComponentNode::Row(n) => Self::Row(RowNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                gap: n.gap,
                wrap: n.wrap,
                align: n.align,
            }),
            ComponentNode::Column(n) => Self::Column(ColumnNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                gap: n.gap,
                align: n.align,
            }),
            ComponentNode::StatCard(n) => Self::StatCard(StatCardNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                label: n.label.clone(),
                value: n.value.clone(),
                tone: n.tone,
                hint: n.hint.clone(),
                unit: n.unit.clone(),
                pct: n.pct,
            }),
            ComponentNode::TrendChart(n) => Self::TrendChart(TrendChartNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                pens: n.pens.clone(),
                height: n.height.clone(),
                time_window_ms: n.time_window_ms,
                show_thresholds: n.show_thresholds,
            }),
            ComponentNode::Button(n) => Self::Button(ButtonNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                label: n.label.clone(),
                variant: n.variant,
                disabled: n.disabled,
            }),
            ComponentNode::Tag(n) => Self::Tag(TagNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                label: n.label.clone(),
                variant: n.variant,
            }),
            ComponentNode::Divider(n) => Self::Divider(DividerNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
            }),
            ComponentNode::EmptyState(n) => Self::EmptyState(EmptyStateNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                title: n.title.clone(),
                description: n.description.clone(),
                icon: n.icon,
                loading: n.loading,
                fit: n.fit,
                boxed: n.boxed,
            }),
        }
    }
}

impl ComponentNode {
    /// The node's id — the address patches use.
    pub fn id(&self) -> &str {
        match self {
            Self::Card(node) => &node.id,
            Self::Row(node) => &node.id,
            Self::Column(node) => &node.id,
            Self::StatCard(node) => &node.id,
            Self::TrendChart(node) => &node.id,
            Self::Button(node) => &node.id,
            Self::Tag(node) => &node.id,
            Self::Divider(node) => &node.id,
            Self::EmptyState(node) => &node.id,
        }
    }

    /// The node's children ids.
    pub fn children(&self) -> &[String] {
        match self {
            Self::Card(node) => &node.children,
            Self::Row(node) => &node.children,
            Self::Column(node) => &node.children,
            Self::StatCard(node) => &node.children,
            Self::TrendChart(node) => &node.children,
            Self::Button(node) => &node.children,
            Self::Tag(node) => &node.children,
            Self::Divider(node) => &node.children,
            Self::EmptyState(node) => &node.children,
        }
    }

    /// The node's action, if it raises one.
    pub fn action(&self) -> Option<&TypedAction> {
        match self {
            Self::Card(node) => node.action.as_ref(),
            Self::Row(node) => node.action.as_ref(),
            Self::Column(node) => node.action.as_ref(),
            Self::StatCard(node) => node.action.as_ref(),
            Self::TrendChart(node) => node.action.as_ref(),
            Self::Button(node) => node.action.as_ref(),
            Self::Tag(node) => node.action.as_ref(),
            Self::Divider(node) => node.action.as_ref(),
            Self::EmptyState(node) => node.action.as_ref(),
        }
    }

    /// The catalog kind as it travels on the wire (`"statCard"`, `"row"` …).
    pub fn kind(&self) -> &'static str {
        match self {
            Self::Card(_) => "card",
            Self::Row(_) => "row",
            Self::Column(_) => "column",
            Self::StatCard(_) => "statCard",
            Self::TrendChart(_) => "trendChart",
            Self::Button(_) => "button",
            Self::Tag(_) => "tag",
            Self::Divider(_) => "divider",
            Self::EmptyState(_) => "emptyState",
        }
    }
}

/// The catalog's kinds, in the order the spec lists them.
///
/// Used by the tests and by hosts that want to check their mapping table
/// covers everything; it is not serialized anywhere.
pub const COMPONENT_KINDS: &[&str] = &[
    "card",
    "row",
    "column",
    "statCard",
    "trendChart",
    "button",
    "tag",
    "divider",
    "emptyState",
];

/// The data model of a surface: an arbitrary JSON object addressed by
/// [`DataRef`]s.
pub type SurfaceData = JsonValue;

const fn default_true() -> bool {
    true
}

fn default_trend_height() -> String {
    // Same default as `TrendChartProps::height` in the components crate.
    "240px".to_string()
}

const fn default_trend_window_ms() -> f64 {
    // Same default as `TrendChartProps::time_window_ms`.
    300_000.0
}
