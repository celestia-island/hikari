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
// List-page vocabulary: `table` / `filterBar` / `loadMore`
// ---------------------------------------------------------------------------

/// Sort direction — the values of `SortDirection` (`components/src/data/sort.rs`).
///
/// # Why the table's sort state is NOT on the wire
///
/// The two halves of this component disagree about who owns the arrangement:
/// the Rust mirror takes it as CONTROLLED props (`TableProps::sort_column` /
/// `sort_direction`, `selected_keys`) because it has no local state
/// runtime, while Vue's `HkTable` keeps the same three values in its own
/// local `ref`s and accepts no such props at all.
///
/// Putting them on the wire would therefore be a prop ONE renderer honours and
/// the other silently drops: the Rust half would draw a sorted, selected table
/// and the Vue half an unsorted, unselected one, from the same document. So the
/// wire carries only what both render identically — `sortable` / `selectable`
/// (the AFFORDANCES) — and the arrangement itself stays host-local presentation
/// state, which is what this kind needs today.
///
/// This enum is declared because `SortDirection` is part of the component's
/// vocabulary and a producer-side sort action will need it the moment the two
/// state contracts are reconciled. Nothing on the wire consumes it yet.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum SortDirection {
    /// No column owns the sort (the component default).
    #[default]
    None,
    /// Ascending.
    Ascending,
    /// Descending.
    Descending,
}

/// Which edge a pinned column sticks to (`ColumnSticky` in the components
/// crate). LOGICAL, so an RTL host mirrors it for free.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum ColumnSticky {
    /// Pin to the inline-start edge (left in LTR, right in RTL).
    Start,
    /// Pin to the inline-end edge (right in LTR, left in RTL).
    End,
}

/// Cell/header alignment — the values of `ColumnAlign`
/// (`components/src/data/column.rs`), emitted as the sheet's `hk-text-*` helper.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum ColumnAlign {
    /// Left-aligned (the component default when no align is given).
    #[default]
    Left,
    /// Centred.
    Center,
    /// Right-aligned.
    Right,
}

/// Size step shared by the table (`TableSize`).
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum TableSize {
    /// Compact rows.
    Small,
    /// The component default.
    #[default]
    Medium,
    /// Roomy rows.
    Large,
}

/// The per-row row-actions verdict (Vue: the `manageable` gate's return,
/// mirrored as `TableManageMode`).
///
/// The gate itself cannot travel on a wire — it is a function of the row, and
/// the producer already knows each row's verdict. So the VERDICT is a prop and
/// the function stays where it can be evaluated: in Rust.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum TableRowActions {
    /// Render the ⋯ trigger and let it activate (the default).
    #[default]
    On,
    /// Render the trigger but refuse activation (a read-only row keeps the
    /// affordance where the actions would live).
    Disabled,
    /// No trigger at all — an empty cell, never a dead button.
    Off,
}

/// One column definition (`TableColumn` in the components crate; Vue's
/// `Column` interface).
///
/// Every field is the component's own: this type is the wire spelling of a
/// declaration that already exists, not a second opinion about it.
#[derive(Clone, PartialEq, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase", optional_fields))]
#[serde(rename_all = "camelCase")]
pub struct TableColumn {
    /// The cell key, index-aligned with `TableRow::cells`.
    pub key: String,
    /// The header label.
    pub title: String,
    /// `width` on the header cell, verbatim (`"200px"`).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub width: Option<String>,
    /// Click-to-sort eligibility, OR'd with the table-level `sortable`.
    #[serde(default)]
    pub sortable: bool,
    /// Cell/header alignment; absent means the sheet's default.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub align: Option<ColumnAlign>,
    /// Whether a text cell participates in the copy layer (Vue default true).
    /// `Option` on purpose: absent keeps the component's own default instead of
    /// flattening it to `false` here.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub copyable: Option<bool>,
    /// One line, clipped to `width`, with the full value on the hover title.
    #[serde(default)]
    pub single_line: bool,
    /// Floor for a `single_line` column (read only together with it).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub min_width: Option<String>,
    /// Pin this column to the start or end edge of the horizontal scrollport
    /// while the table pans (Vue: `Column.sticky`). The edge is LOGICAL, so
    /// an RTL host mirrors it without a call-site change; consecutive pins on
    /// one edge stack. Absent leaves the column in the flow.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sticky: Option<ColumnSticky>,
}

/// One data row (`TableRow` in the components crate).
///
/// `cells` stays POSITIONAL and index-aligned with `columns`, which is the
/// shape the component already consumes.
#[derive(Clone, PartialEq, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase", optional_fields))]
#[serde(rename_all = "camelCase")]
pub struct TableRow {
    /// The row identity; absent falls back to the DISPLAY index.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub key: Option<String>,
    /// Cell text, index-aligned with `columns` (a short row leaves the
    /// trailing cells empty).
    #[serde(default)]
    pub cells: Vec<String>,
    /// This row's row-actions verdict.
    #[serde(default)]
    pub actions: TableRowActions,
}

/// A `table` node — the list page's main face (`Table`).
///
/// # What is a prop and what is an action
///
/// The node reports a table-level event through its single `action`, and the
/// host wires it to the component's OWN emits — never to a root click. On this
/// kind that is `manage` (the ⋯ row-actions trigger was pressed) and `reorder`
/// (the drag or keyboard move asked for one). The component has no row-CLICK
/// emit, so a bare click on a cell raises nothing; saying otherwise was wrong
/// in the first draft and is corrected here.
///
/// This precision is load-bearing: the first version spread the action onto
/// the node's root element, so EVERY click inside it fired (header cell,
/// select-all box, drag grip, empty row) while the ⋯ trigger stayed silent —
/// it stops propagation. Measured on the shipped fixture: 5 of 6 targets
/// fired, the one the docs named did not.
///
/// `context` points at the surface's data model — the contract's own
/// mechanism — so the producer sees the values it defined without the host
/// having to copy them. Note that a row-identity field is NOT injected: the
/// host passes the producer's own pointer map through unchanged, so a producer
/// that needs to know WHICH row was managed must put that pointer in the
/// action's `context` itself (e.g. `{"key": "/roster/pressedKey"}`).
///
/// # Three things deliberately NOT on the wire
///
/// * the sort key / direction and the selected keys. `HkTable` keeps them
///   in local `ref`s while the Rust mirror takes them as controlled props,
///   so a wire field for them would be honoured by one renderer and dropped by
///   the other. `SortDirection` is declared for the reconciliation that will
///   need it; nothing consumes it yet.
/// * `empty` (Vue's empty slot). The whole point of a surface is that the
///   producer decides what an empty list looks like, and it has a first-class
///   `emptyState` kind for it. `emptyText` stays for the one-line case.
/// * `sections` (Vue's grouped mode): a second row container with its own
///   band cells, and no first-batch list page needs it. Adding it later is a
///   wire addition, not a redesign.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct TableNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order (a table is a leaf in practice).
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// Column definitions, in display order.
    #[serde(default)]
    pub columns: Vec<TableColumn>,
    /// Row data, index-aligned with `columns`.
    #[serde(default)]
    pub rows: Vec<TableRow>,
    /// Accessible caption, rendered screen-reader-only.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub caption: Option<String>,
    /// Size step.
    #[serde(default)]
    pub size: TableSize,
    /// Draw the cell borders.
    #[serde(default)]
    pub bordered: bool,
    /// Zebra-stripe the body.
    #[serde(default)]
    pub striped: bool,
    /// Highlight the row under the pointer.
    #[serde(default)]
    pub hover: bool,
    /// Every column is click-to-sort (a column's own `sortable` also arms it).
    #[serde(default)]
    pub sortable: bool,
    /// Pin the header row to the top of the table's scrolling ancestor
    /// (Vue: `stickyHeader`). Absent leaves the header in the flow.
    #[serde(default)]
    pub sticky_header: bool,
    /// Render the leading checkbox column.
    #[serde(default)]
    pub selectable: bool,
    /// Render the leading drag-grip column.
    ///
    /// Covered by the page-body parity fixture (which sets this flag): Vue
    /// renders `GripVertical` (lucide's own six-dot geometry at 14px) as a
    /// real `<svg>` child of `span.hk-table-drag-handle`, and the Rust mirror
    /// draws the same glyph from its packed archive through
    /// `MdiIcon::GripVertical` — no wrapper, same class pair, same circles.
    #[serde(default)]
    pub draggable: bool,
    /// The copy layer's switch.
    ///
    /// # Why absent means `true`, stated by the CONTRACT
    ///
    /// The two component halves disagree about the default: Vue's `HkTable`
    /// ships `copyCells: true` because it owns the clipboard-with-toast
    /// runtime, while the Rust mirror defaults to `false` because it has
    /// no clipboard handle (its own header records that delta). Delegating an
    /// absent value to "the component's default" therefore renders two
    /// different pages from one document — measured: the parity comparator
    /// reported `data-copy-cell` and the cell `title` present on one side only.
    ///
    /// So absent resolves to `true` HERE, and each renderer passes that
    /// resolved value down explicitly instead of falling back to its own
    /// component's default. Both halves therefore read one rule.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub copy_cells: Option<bool>,
    /// Render the trailing row-actions column.
    ///
    /// Covered by the page-body parity fixture (which sets this flag): Vue
    /// draws the trigger glyph as a bare lucide `<svg>` inside
    /// `span.hk-icon-button-icon`, and the Rust mirror passes that same bare
    /// svg as the `IconButton` default slot instead of going through its
    /// `icon` prop's `span.hk-icon` box — same picture, same wrapper.
    #[serde(default)]
    pub manageable: bool,
    /// One-line empty text; absent keeps the component's own "No data".
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub empty_text: Option<String>,
}

/// [`TableNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct TableNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// Column definitions, in display order.
    pub columns: Vec<TableColumn>,
    /// Row data, index-aligned with `columns`.
    pub rows: Vec<TableRow>,
    /// Accessible caption, rendered screen-reader-only.
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub caption: Option<String>,
    /// Size step.
    pub size: TableSize,
    /// Draw the cell borders.
    pub bordered: bool,
    /// Zebra-stripe the body.
    pub striped: bool,
    /// Highlight the row under the pointer.
    pub hover: bool,
    /// Every column is click-to-sort (a column's own `sortable` also arms it).
    pub sortable: bool,
    /// Pin the header row to the top of the table's scrolling ancestor.
    pub sticky_header: bool,
    /// Render the leading checkbox column.
    pub selectable: bool,
    /// Render the leading drag-grip column.
    ///
    /// NOT parity-covered — see [`TableNode::draggable`]. Repeated here
    /// because THIS is the type a TypeScript producer reads: the generated
    /// `SurfaceMessage.components` is `ComponentNodeView`, so a warning that
    /// lives only on the wire twin would never reach the consumer.
    pub draggable: bool,
    /// The copy layer's switch; absent means `true` (see `TableNode`).
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub copy_cells: Option<bool>,
    /// Render the trailing row-actions column.
    ///
    /// NOT parity-covered — see [`TableNode::manageable`], and the note on
    /// [`TableNodeView::draggable`] for why the warning is repeated here.
    pub manageable: bool,
    /// One-line empty text; absent keeps the component's own "No data".
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub empty_text: Option<String>,
}

/// Which standardized filter shape renders — the values of `FilterBarMode`
/// (`components/src/data/filter_bar.rs`).
///
/// Only `inline` is renderable by the parity lane today: the `popover` shape
/// puts its panel in a `<Teleport>`, and a teleported subtree is not part of the
/// document an SSR render produces, so "the same fixture renders the same page
/// body" cannot be executed for it. The value is DECLARED (the enum is the
/// component's) and both renderers refuse it BY NAME rather than drawing
/// something the other side does not.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum FilterBarMode {
    /// The bare row: fields plus a trailing count/reset column (the default).
    #[default]
    Inline,
    /// The collapsed trigger plus a teleported panel. DECLARED, not rendered
    /// — see the type docs.
    Popover,
}

/// A `filterBar` node — the list page's filter strip (`FilterBar`).
///
/// # The slot degrades to children
///
/// Vue's `HkFilterBar` owns only the chrome (the row, the active-count chip, the
/// reset verb); the FIELDS are the consumer's own controls in the default slot.
/// A wire carries data, not elements, so the fields travel as child nodes — the
/// surface's own `row`, `button`, … — and the bar renders them where the slot
/// would have gone.
///
/// # When the filter "applies" is the producer's business
///
/// `action` is the reset verb's event. The component fires `reset`, and in the
/// popover shape also `apply`; the inline shape has no apply verb at all (its
/// fields commit on their own), so one event name is the whole story.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct FilterBarNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order — the field controls (the slot).
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any — the reset verb.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// Which shape renders.
    #[serde(default)]
    pub mode: FilterBarMode,
    /// How many filters are active (drives the count chip).
    ///
    /// At `0` — the DEFAULT, so a producer that omits the field hits it — the
    /// reset verb renders disabled. Both sides now spell that boolean in
    /// Vue's presence form (`#1987` unified the Button family), so the value
    /// is parity-covered: it measured one attribute-value difference before
    /// that fix and zero after it.
    #[serde(default)]
    pub active_count: u32,
    /// Accessible name. Absent keeps the component's localized "Filters".
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    /// Whether the reset verb refuses activation.
    #[serde(default)]
    pub disabled: bool,
}

/// [`FilterBarNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct FilterBarNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// Which shape renders.
    pub mode: FilterBarMode,
    /// How many filters are active (drives the count chip).
    pub active_count: u32,
    /// Accessible name. Absent keeps the component's localized "Filters".
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    /// Whether the reset verb refuses activation.
    pub disabled: bool,
}

/// The three list-tail states — the values of `LoadMoreState`
/// (`components/src/display/load_more.rs`).
///
/// # Why this is the list-tail kind, and where a pager would go
///
/// A paginated list has two documented shapes: a page-number pager and a
/// "load more" tail. Only the tail has a component on BOTH sides — the pager
/// was retired with the caller-free mirrors and never had a Vue form — so the
/// surface catalog declares the tail. That is a slicing decision, not a verdict
/// about pagers: a pager kind would be a NEW component on both sides plus its
/// own stylesheet, which is a slice of its own.
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum LoadMoreState {
    /// A ghost load-more button (the component default).
    #[default]
    Idle,
    /// The SAME button carrying its own spinner — the affordance morphs in
    /// place instead of swapping in a second indicator.
    ///
    /// Covered by the page-body parity fixture (which sets this state): Vue's
    /// `HButton` emits the loading ring's `svg.hk-btn-ring` as a DIRECT child
    /// of the button, and the Rust `Button` now does the same — no wrapping
    /// `<span>`, same two circles, same SMIL rotation.
    Loading,
    /// The muted end note replacing the button.
    End,
}

/// A `pager` node — the numbered page bar under a windowed list (`Pagination`).
///
/// The surface has no local state runtime, so the bar is CONTROLLED like the
/// component itself: the host owns `page`, a page button raises the node's
/// `action` with the TARGET page as the payload, and the host re-derives
/// everything a `pageCount` change implies. `total` / `pageSize` are optional
/// as a pair of conveniences for the read-out; the wire never carries a
/// division the producer did not already do.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct PagerNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order (the bar is a leaf).
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any — a page was asked for. The host
    /// resolves it with the TARGET page added under `page`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// The current page (1-based). The host owns it; the bar stores nothing.
    #[serde(default)]
    pub page: u32,
    /// How many pages exist (the host's own division; never derived here).
    #[serde(default)]
    pub page_count: u32,
    /// Full item count behind the windowed list (with `page_size` + the
    /// read-out on, renders "start–end of total").
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub total: Option<u32>,
    /// Items per page (sizes the read-out and the sizer options).
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub page_size: Option<u32>,
    /// Refuses every control on the bar.
    #[serde(default)]
    pub disabled: bool,
    /// Size rung (`hk-pagination-{size}`); the component default is `md`.
    #[serde(default)]
    pub size: PaginationSize,
    /// Render the "start–end of total" read-out. Defaults OFF.
    #[serde(default)]
    pub show_total: bool,
    /// Render the size selector. Defaults OFF.
    #[serde(default)]
    pub show_sizer: bool,
    /// Unlisted pages kept visible on each side of the current one.
    #[serde(default = "default_pagination_siblings")]
    pub siblings: u32,
}

/// The `pager` contract's default window — the component's own default.
const fn default_pagination_siblings() -> u32 {
    1
}

/// [`PagerNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct PagerNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// The current page (1-based). The host owns it; the bar stores nothing.
    #[serde(default)]
    pub page: u32,
    /// How many pages exist (the host's own division; never derived here).
    #[serde(default)]
    pub page_count: u32,
    /// Full item count behind the windowed list.
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub total: Option<u32>,
    /// Items per page.
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub page_size: Option<u32>,
    /// Refuses every control on the bar.
    #[serde(default)]
    pub disabled: bool,
    /// Size rung (`hk-pagination-{size}`).
    #[serde(default)]
    pub size: PaginationSize,
    /// Render the "start–end of total" read-out.
    #[serde(default)]
    pub show_total: bool,
    /// Render the size selector.
    #[serde(default)]
    pub show_sizer: bool,
    /// Unlisted pages kept visible on each side of the current one.
    #[serde(default = "default_pagination_siblings")]
    pub siblings: u32,
}

/// The bar's size rung (Vue: `"sm" | "md" | "lg"`, default `"md"`).
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub enum PaginationSize {
    /// Compact squares.
    Small,
    /// The component default.
    #[default]
    Medium,
    /// Roomy squares.
    Large,
}

/// A `loadMore` node — the bottom of a dynamically loaded list (`LoadMore`).
///
/// `shown` / `total` are optional as a PAIR: the counter renders only when both
/// are present (the component's own rule), and the end note prefers `total` over
/// `shown`.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct LoadMoreNode {
    /// Node id, unique within one surface. Patches address nodes by this id.
    pub id: String,
    /// Child node ids, in render order (the tail is a leaf).
    #[serde(default)]
    pub children: Vec<String>,
    /// The event this node raises, if any — "give me the next page".
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub action: Option<TypedAction>,
    /// Which state the tail is in.
    #[serde(default)]
    pub state: LoadMoreState,
    /// Delivered item count.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub shown: Option<u32>,
    /// Full item count behind the windowed list.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub total: Option<u32>,
}

/// [`LoadMoreNode`] as the generated binding sees it.
#[derive(Default, Serialize, Deserialize)]
#[cfg_attr(
    feature = "ts",
    derive(ts_rs::TS),
    ts(export, export_to = "packages/vue/src/generated/")
)]
#[cfg_attr(feature = "ts", ts(rename_all = "camelCase"))]
#[serde(rename_all = "camelCase")]
pub struct LoadMoreNodeView {
    /// `id` / `children` / `action` — the shared tail.
    #[serde(flatten)]
    #[cfg_attr(feature = "ts", ts(flatten))]
    pub node: ActionableNode,
    /// Which state the tail is in.
    pub state: LoadMoreState,
    /// Delivered item count.
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub shown: Option<u32>,
    /// Full item count behind the windowed list.
    #[cfg_attr(feature = "ts", ts(optional))]
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub total: Option<u32>,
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
        /// * Rust (`hikari-icons`) has `MdiIcon`, a closed enum of 96 variants
        ///   that collapses to 94 unique `Display` strings, keyed by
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
    /// A list page's main face.
    Table(TableNode),
    /// The list page's filter strip (inline shape).
    FilterBar(FilterBarNode),
    /// The bottom of a dynamically loaded list.
    LoadMore(LoadMoreNode),
    /// The numbered page bar under a windowed list.
    Pager(PagerNode),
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
    /// A list page's main face.
    Table(TableNodeView),
    /// The list page's filter strip (inline shape).
    FilterBar(FilterBarNodeView),
    /// The bottom of a dynamically loaded list.
    LoadMore(LoadMoreNodeView),
    /// The numbered page bar under a windowed list.
    Pager(PagerNodeView),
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
            ComponentNode::Table(n) => Self::Table(TableNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                columns: n.columns.clone(),
                rows: n.rows.clone(),
                caption: n.caption.clone(),
                size: n.size,
                bordered: n.bordered,
                striped: n.striped,
                hover: n.hover,
                sortable: n.sortable,
                sticky_header: n.sticky_header,
                selectable: n.selectable,
                draggable: n.draggable,
                copy_cells: n.copy_cells,
                manageable: n.manageable,
                empty_text: n.empty_text.clone(),
            }),
            ComponentNode::FilterBar(n) => Self::FilterBar(FilterBarNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                mode: n.mode,
                active_count: n.active_count,
                label: n.label.clone(),
                disabled: n.disabled,
            }),
            ComponentNode::LoadMore(n) => Self::LoadMore(LoadMoreNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                state: n.state,
                shown: n.shown,
                total: n.total,
            }),
            ComponentNode::Pager(n) => Self::Pager(PagerNodeView {
                node: ActionableNode {
                    id: n.id.clone(),
                    children: n.children.clone(),
                    action: n.action.clone(),
                },
                page: n.page,
                page_count: n.page_count,
                total: n.total,
                page_size: n.page_size,
                disabled: n.disabled,
                size: n.size,
                show_total: n.show_total,
                show_sizer: n.show_sizer,
                siblings: n.siblings,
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
            Self::Table(node) => &node.id,
            Self::FilterBar(node) => &node.id,
            Self::LoadMore(node) => &node.id,
            Self::Pager(node) => &node.id,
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
            Self::Table(node) => &node.children,
            Self::FilterBar(node) => &node.children,
            Self::LoadMore(node) => &node.children,
            Self::Pager(node) => &node.children,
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
            Self::Table(node) => node.action.as_ref(),
            Self::FilterBar(node) => node.action.as_ref(),
            Self::LoadMore(node) => node.action.as_ref(),
            Self::Pager(node) => node.action.as_ref(),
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
            Self::Table(_) => "table",
            Self::FilterBar(_) => "filterBar",
            Self::LoadMore(_) => "loadMore",
            Self::Pager(_) => "pager",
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
    "table",
    "filterBar",
    "loadMore",
    "pager",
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
