//! Class ↔ sheet correspondence guards.
//!
//! Keeps the class names a legacy component emits (palette `*Class`
//! enums rendered through `UtilityClass::as_class()`, `hk-` prefixed) in
//! bidirectional correspondence with the atoms its stylesheet styles.
//!
//! Why this exists: the `Sort` family shipped fully unstyled from
//! genesis (2026-05, commit `0879fec1`) until 2026-11 — the sheet was
//! written against one name set (`hk-sort-trigger/-icon/-clear-btn`,
//! modeled after the filter family) while the component emitted another
//! (`hk-sort-button/-title/-indicator/-clear…`). Both sides compiled,
//! all existing tests stayed green, and no rule ever matched a real DOM
//! node; the component rendered as bare UA buttons the whole time. This
//! guard makes that drift fail CI the day any of the three legs is
//! touched: sheet↔hand-written emission list, emission list↔palette
//! enum, and component render→DOM classes.
//!
//! The render→DOM leg covers `menu`, `arrow`, `cascader`, `transfer`,
//! `tabs` and `container`. A directory-level leg
//! (`every_component_sheet_is_paired_or_recorded`) enumerates
//! `src/styles/components/` itself: a sheet with no row and no recorded
//! reason is dead weight, and before that leg nothing watched the directory at
//! all -- deleting a whole unpaired sheet (twelve atoms, no emitter) left every
//! gate green.
//! `glow` (later) and `sidebar` (later, a stateful tree) have the two
//! source-level legs only -- the ledger records that they have no DOM leg.
//! The four filter rows have no DOM leg here either; their components carry
//! inline `#[cfg(test)]` render assertions of their own.
//!
//! The `emitted` lists carry the family-prefix names the bidirectional
//! legs enforce PLUS every recorded cross-family emission: literals,
//! enum-slot tokens, and embedded-component contract outputs (the
//! shared Button renders `hk-btn hk-btn-{variant} hk-btn-{size}`,
//! IconButton renders `hk-icon-button hk-icon-button-{size}
//! hk-icon-button-{variant}` plus its inner icon span), each excused by
//! its whitelist entry. The scanner
//! mints `&-suffix` atoms so parent nesting cannot hide compiled
//! selectors.
//!
//! Adding a pair: fix any drift first, then append to `pairs()`. A name
//! that is deliberately on only one side (emitted-but-unstyled, or
//! styled-but-never-emitted state/layout classes) goes into that pair's
//! `whitelist` **with a reason** — the whitelist is how known-dead API
//! surfaces stay recorded next to the guard that watches them.
//!
//! 2026-11 guard-promotion wave: the live filter family (four mirrored
//! sheets, hand-written emission) joined as pairs. That wave also pinned
//! the `FilterClass` palette enum as a recorded dormant API; the enum was
//! retired once its only reader turned out to be that contract test. The 2026-12
//! no-caller sweep retired the `Sort` and `Pagination` components together
//! with their sheets, so their pairs left with them; their palette enums
//! (`SortClass` / `PaginationClass`) went in the follow-up to the 2026-12
//! dead-enum sweep, which left nothing here to pin (the `sort.rs` that remains keeps the
//! `SortDirection`/`SortConfig` types `table.rs` uses). Four live
//! emitted-but-unstyled names are whitelisted with reasons — the styling
//! direction call is registered in the ledger, not smuggled in here.

// `#[path]` because this file is compiled two ways: as its own integration
// test (crate root, `tests/` is the search dir) and as a child module of
// `tests/mod.rs` (where a bare `mod scss_lex;` would look under
// `tests/<this file>/`). Anchoring the path makes both resolve the same file.
#[path = "scss_lex.rs"]
mod scss_lex;
use tairitsu_macros::include_scss;

use hikari_components::basic::{Arrow, ArrowDirection, ArrowProps};
use hikari_components::entry::{
    Cascader, CascaderOption, CascaderProps, CascaderSize, Transfer, TransferItem, TransferProps,
};
use hikari_components::layout::{Container, ContainerProps, ContainerSize};
use hikari_components::navigation::{
    Menu, MenuItem, MenuItemProps, MenuMode, MenuProps, SubMenu, SubMenuProps,
};
use hikari_components::navigation::{TabPane, TabPaneProps, TabPosition, Tabs, TabsProps};
use hikari_components::prelude::*;
use hikari_components::rsx;
use std::collections::BTreeSet;

const FILTER_BAR_SHEET: &str = include_str!("../src/styles/vue-mirror/components/HkFilterBar.scss");
const FILTER_CHIP_SHEET: &str =
    include_str!("../src/styles/vue-mirror/components/HkFilterChip.scss");
const FILTER_PANEL_SHEET: &str =
    include_str!("../src/styles/vue-mirror/components/HkFilterPanel.scss");
const FILTER_TRIGGER_SHEET: &str =
    include_str!("../src/styles/vue-mirror/components/HkFilterTrigger.scss");
// The menu sheet is NOT a vue-mirror: `SubMenu` is Rust-only (the Vue package
// has no submenu), so its sheet lives in `styles/components/`.
const MENU_SHEET: &str = include_str!("../src/styles/components/menu.scss");
// Three more legacy sheets: the component builds every class from a palette
// enum that agrees with the sheet exactly. Their rows sit at the end of
// `pairs()`; each whitelists only `hk-icon`, the Icon child the render
// leg sees.
// MUT: legacy-row-drift -- renaming one class on either side of either row
// reds the two-directional leg naming that row; deleting the row reds
// `pilot family ... vanished`.
const ARROW_SHEET: &str = include_str!("../src/styles/components/arrow.scss");
const CASCADER_SHEET: &str = include_str!("../src/styles/components/cascader.scss");
const TRANSFER_SHEET: &str = include_str!("../src/styles/components/transfer.scss");
// The tabs sheet: a different shape -- 33 atoms against an 18-arm enum, with
// its own row and nineteen exemptions below.
const TABS_SHEET: &str = include_str!("../src/styles/components/tabs.scss");
// The container sheet: five atoms against a seven-arm enum. The component
// emits six arms, and the two arms this sheet does NOT style are painted by
// the element's own inline `style` attribute, not by any selector. There is
// no second source: the component's dead `StyledComponent::styles()` string
// (and the `ContainerComponent` marker it hung off) retired in this wave.
const CONTAINER_SHEET: &str = include_str!("../src/styles/components/container.scss");
// ── Evidence for whitelisted names ──────────────────────────────────────────
//
// A whitelist row excuses a name from one of the two directions. Until now
// the excuse was prose: nothing checked that "styled by the shared HkButton
// sheet" was true, so "delete the emitter and whitelist it" and "delete the
// rule and whitelist it" both went green (rv-a K8b, rv-b T5c/T5d).
//
// These two tables make every row account for itself: a name must appear in
// exactly one of them, and each table is machine-checked against the source
// it names.
// MUT: whitelist-evidence -- `whitelist_evidence_is_real` pins every rule
// these tables are held to; the mutations are listed on that test.

/// Sheets a cross-family exemption points at. Each is checked below: the
/// class must really appear in this source.
const HKBUTTON_SHEET: &str = include_str!("../src/styles/vue-mirror/components/HkButton.scss");
const HKBADGE_SHEET: &str = include_str!("../src/styles/vue-mirror/components/HkBadge.scss");
const HKPILLTOGGLEGROUP_SHEET: &str =
    include_str!("../src/styles/vue-mirror/components/HkPillToggleGroup.scss");
const HKICONBUTTON_SHEET: &str =
    include_str!("../src/styles/vue-mirror/components/HkIconButton.scss");
const HKICONBUTTONVARS_SHEET: &str =
    include_str!("../src/styles/vue-mirror/components/HkIconButtonVars.scss");
const HKCORNERBADGE_SHEET: &str =
    include_str!("../src/styles/vue-mirror/components/HkCornerBadge.scss");
const HKICON_SHEET: &str = include_str!("../src/styles/vue-mirror/components/HkIcon.scss");
const HKPOPUPSELECT_SHEET: &str =
    include_str!("../src/styles/vue-mirror/components/HkPopupSelect.scss");
const HKPOPOVER_SHEET: &str = include_str!("../src/styles/vue-mirror/components/HkPopover.scss");
const GLOW_SHEET: &str = include_str!("../src/styles/components/glow.scss");
const SIDEBAR_SHEET: &str = include_str!("../src/styles/components/sidebar.scss");

/// A whitelisted name whose paint lives in another ROW's sheet: (`class`, that
/// sheet's source). `whitelist_evidence_is_real` asserts the class really is in
/// that source, and that it is not the asking row's own sheet -- a row may lean
/// on a sibling row (the `menu` row's arrow classes are painted by the `arrow`
/// row) but not on itself.
/// MUT: whitelist-evidence -- pointing an entry at a sheet that does not
/// carry the class reds `is claimed to be styled outside ... but the sheet
/// named does not carry it`.
const STYLED_ELSEWHERE: &[(&str, &str)] = &[
    ("hk-btn", HKBUTTON_SHEET),
    ("hk-btn-primary", HKBUTTON_SHEET),
    ("hk-btn-secondary", HKBUTTON_SHEET),
    ("hk-btn-ghost", HKBUTTON_SHEET),
    ("hk-btn-sm", HKBUTTON_SHEET),
    ("hk-badge", HKBADGE_SHEET),
    ("hk-badge-primary", HKBADGE_SHEET),
    ("hk-pill-group", HKPILLTOGGLEGROUP_SHEET),
    ("hk-pill-group-pill", HKPILLTOGGLEGROUP_SHEET),
    ("hk-pill-group-icon", HKPILLTOGGLEGROUP_SHEET),
    ("hk-icon-button", HKICONBUTTON_SHEET),
    ("hk-icon-button-icon", HKICONBUTTON_SHEET),
    ("hk-icon-button-28", HKICONBUTTONVARS_SHEET),
    ("hk-icon-button-32", HKICONBUTTONVARS_SHEET),
    ("hk-icon-button-ghost", HKICONBUTTONVARS_SHEET),
    ("hk-corner-badge", HKCORNERBADGE_SHEET),
    ("hk-corner-badge-success", HKCORNERBADGE_SHEET),
    ("hk-corner-badge-anchor", HKCORNERBADGE_SHEET),
    ("hk-corner-badge--dot", HKCORNERBADGE_SHEET),
    ("hk-scroll-container-viewport", HKPOPUPSELECT_SHEET),
    // `hk-is-sheet` rides on HkPopover.scss, not on the sheet whose row lists it.
    ("hk-is-sheet", HKPOPOVER_SHEET),
    ("hk-icon", HKICON_SHEET),
    // comment-only atom: `sheet_atoms` reads comments, and the Icon Alignment
    // note in `sidebar.scss` names this rung.
    ("hk-icon-16", HKICON_SHEET),
    ("hk-arrow", ARROW_SHEET),
    ("hk-arrow-14", ARROW_SHEET),
    ("hk-arrow-right", ARROW_SHEET),
    ("hk-arrow-down", ARROW_SHEET),
    ("hk-glow-wrapper", GLOW_SHEET),
    ("hk-glow-wrapper-block", GLOW_SHEET),
    ("hk-glow-dim", GLOW_SHEET),
    ("hk-glow-soft", GLOW_SHEET),
];

/// Names the row's OWN sheet names while the Rust component does not emit
/// them -- the Vue twin emits them, a caller can through the `class` prop, or
/// a downstream host borrows the sheet directly (`hk-tabs-header` is emitted
/// by tsdm-x5-pokemon-plugin/rust/admin/src/hk.rs, which `@use`s tabs.scss).
/// `hk-filter-add-viewport` appears only as an
/// ANCESTOR in a descendant rule (`HkFilterPanel.scss:220`), so it carries no
/// properties of its own.
/// MUT: whitelist-evidence -- the (2b) loop below asserts both halves of this
/// table for every pair.
const OWN_SHEET_NOT_EMITTED: &[&str] = &[
    "hk-filter-add-viewport",
    "hk-tab-close",
    "hk-tab-icon",
    "hk-tabs-add-button",
    "hk-tabs-fade",
    "hk-tabs-header",
    "hk-tabs-indicator",
    "hk-tabs-lg",
    "hk-tabs-md",
    "hk-tabs-nav-button",
    "hk-tabs-scrollable",
    "hk-tabs-scroll-left",
    "hk-tabs-scroll-right",
    "hk-tabs-sm",
    "hk-tabs-type-border-card",
    "hk-tabs-type-card",
    "hk-tabs-type-segment",
    "hk-tabs-zoom",
    "hk-sidebar-compact",
    "hk-sidebar-minimal",
    "hk-container-xxl",
    "hk-filter-chip-glyph",
    "hk-filter-chip-icon",
    "hk-filter-chip-icon--on",
];

/// Names another component emits and NO sheet paints. Each is checked
/// against the source that emits it, so the claim "the component really emits
/// this" is not prose: the emitter's file has to name the class.
/// (`hk-glow-blur-*`: `Glow` builds them, but nothing paints them -- the
/// spotlight spread is a variable the intensity classes set, and no rule
/// mentions the blur names at all.)
const EMITTED_ELSEWHERE_UNPAINTED: &[(&str, &str, &str)] = &[
    (
        "hk-glow-blur-heavy",
        "GlowBlurHeavy",
        include_str!("../src/feedback/glow.rs"),
    ),
    (
        "hk-glow-blur-light",
        "GlowBlurLight",
        include_str!("../src/feedback/glow.rs"),
    ),
    (
        "hk-glow-blur-none",
        "GlowBlurNone",
        include_str!("../src/feedback/glow.rs"),
    ),
    (
        "hk-glow-blur-medium",
        "GlowBlurMedium",
        include_str!("../src/feedback/glow.rs"),
    ),
];

/// Names a component emits as a RAW LITERAL (`ClassesBuilder::add_raw`) that
/// no palette enum arm spells and no sheet -- the row's own included -- paints.
/// The glow table above cannot carry one of these: it demands a palette arm and
/// a `GlowBlur::X => GlowClass::Y` shape. The evidence here is the class
/// STRING sitting on a live `add_raw` line of the emitter, which is exactly as
/// checkable and does not fit an enum-shaped table.
/// The needle is the whole call (`add_raw("<class>")`), matched against text
/// with comments BLANKED BY BLOCK STATE: moving the call into a `//` or a
/// `/* ... */` comment (body lines without a leading `*` included) or renaming
/// the class reds the emitter half. It is one short line, so rustfmt cannot
/// wrap it away (a wrapped call would be a false red -- the limit of this
/// shape, and the reason entries stay one line long).
///
/// EMPTY on purpose, and it is the table's happy outcome: the sole entry was
/// `hk-container-rtl`, and this wave retired the EMISSION rather than
/// whitelisting it again (a class no sheet paints and no component emits is
/// dead API, not recorded debt -- the `hk-divider-rtl` precedent). The two
/// legs below still run over the (now empty) table, so a future raw literal
/// re-enters through the same door: add a row and both the "the emitter really
/// carries `add_raw("<class>")`" half and the "no reachable sheet paints it"
/// half apply.
/// MUT: emitted-literal-unpainted -- restoring the emission (`container.rs`
/// appending `hk-container-rtl`) WITHOUT a row reds the row's `check()`
/// unlisted-class arm; adding the row back WITHOUT the emission reds
/// `whitelist_evidence_is_real` (both measured).
const EMITTED_LITERAL_UNPAINTED: &[(&str, &str)] = &[];

/// The names no other sheet explains. Each carries the reason it is excused
/// and none of them may also be claimed by `STYLED_ELSEWHERE`. This list is
/// the honest floor: a name here is a declarative exemption, so keep it small
/// and keep the reason checkable by a human.
const DECLARED_NOT_PAINTED: &[(&str, &str)] = &[
    (
        "hk-menu-compact",
        "`MenuClass` arm; the sheet paints density through the explicit `hk-menu-height-*` scale",
    ),
    ("hk-menu-inline", "`MenuClass` arm; no rule of its own"),
    (
        "hk-menu-vertical",
        "`MenuClass` arm for the default mode; `menu.scss` carries only `.hk-menu-horizontal`, so the base `.hk-menu` rules lay vertical out",
    ),
    (
        "hk-sidebar-item-secondary",
        "`SidebarClass` arm the row emits; no rule -- no rule anywhere -- an item secondary_label inherits the header `--hi-color-text-primary`; only the leaf `.hk-sidebar-leaf-content` is muted (pre-existing drift)",
    ),
    (
        "hk-sidebar-item-arrow-rotated",
        "`SidebarClass` arm the row emits; no rule -- the sheet rotates `.hk-sidebar-item-arrow.rotated`, a literal `rotated` class the component never emits (pre-existing drift)",
    ),
    (
        "hk-sidebar-section-arrow-rotated",
        "`SidebarClass` arm the row emits; no rule -- the sheet rotates `.hk-sidebar-section-arrow.rotated`, same spelling drift as the item arrow (pre-existing drift)",
    ),
    (
        "hk-tab-panel-inactive",
        "TabsClass arm the row emits; no rule -- tabs.scss carries only .hk-tab-panel-active",
    ),
    (
        "hk-tabs-nav-list",
        "TabsClass arm the row emits; no rule -- the list is laid out by .hk-tabs-nav around it",
    ),
    (
        "hk-menu-submenu-list-open",
        "no rule; the open state is painted by an inline style on the sibling `ul`",
    ),
    (
        "hk-container-md",
        "`ContainerClass::Md` arm the row emits for `ContainerSize::Medium`; `container.scss` has no `md` rule and no other sheet in the tree names the class -- the paint is the inline `max-width` (960px) `Container` sets on the element (its dead `StyledComponent::styles()` string, the only other place the name appeared, retired in this wave)",
    ),
    (
        "hk-container-centered",
        "`ContainerClass::Centered` arm the row emits for `center: true`; `container.scss` has no rule -- the paint is the `margin-inline` inline style `Container` sets on the element itself",
    ),
];

// MUT: include-scss-compilation -- mutating any sheet selector, dropping a
// variant, or reversing ALL reds the pilot leg below (upstream rv203
// campaigns M1-M4 + hikari M1-M7).
//
// B3 pilot (upstream tairitsu#203/#204): the GENERATED enum for each
// filter-family sheet, extracted from the COMPILED CSS by
// `tairitsu_macros::include_scss!` (0.6.5, needs tairitsu-macros >= 0.6.5:
// 0.6.4 already compiles but SILENTLY DROPS folding-collided classes, and
// only tracks the entry file in dep-info -- both would quietly weaken this
// leg).
// comment-gate-ok: superset wording below was falsified and re-proven by
// three lanes' probe sheets (rv-b3b-a three-way discriminator, rv-b3b-b
// PC1 control, rv-b3b-c zebra/apple probe) -- measured, not style.
// The pilot leg below walks `ALL` and cross-checks it against the
// MUT: pilot-superset-contract -- the enum is a documented superset; the
// leg below is one-directional (rv-b3b-a M9; rv-b3b-b PC1; rv-b3b-c probe).
// hand-written emitted lists: the generated side is a SUPERSET of what
// actually ships (loud `/* */` blocks, custom-property mentions and
// `@use`-included partial classes may add variants), so this leg asserts
// the emitted side is covered by that superset -- it does NOT claim the
// enum is exact. Unrendered branches and stripped comments still cannot
// enter the enum (upstream M2/M4 mutation evidence).
include_scss!(
    "src/styles/vue-mirror/components/HkFilterBar.scss",
    enum_name: FilterBarSheet,
);
include_scss!(
    "src/styles/vue-mirror/components/HkFilterChip.scss",
    enum_name: FilterChipSheet,
);
include_scss!(
    "src/styles/vue-mirror/components/HkFilterPanel.scss",
    enum_name: FilterPanelSheet,
);
include_scss!(
    "src/styles/vue-mirror/components/HkFilterTrigger.scss",
    enum_name: FilterTriggerSheet,
);

/// One component family: the classes it emits vs the sheet it ships.
struct Pair {
    component: &'static str,
    sheet: &'static str,
    /// Hand-written `as_class()` literals — deliberately NOT derived from
    /// the enum here, so the sync test below has a side to compare against.
    emitted: Vec<&'static str>,
    /// (`name`, reason) for names deliberately on only one side.
    whitelist: &'static [(&'static str, &'static str)],
}

fn pairs() -> Vec<Pair> {
    vec![
        Pair {
            component: "filter_bar",
            sheet: FILTER_BAR_SHEET,
            emitted: vec![
                "hk-filter-bar",
                "hk-filter-bar-actions",
                "hk-filter-bar-count",
                "hk-filter-bar-fields",
                "hk-filter-bar-panel",
                "hk-filter-bar-footer",
                "hk-filter-bar-popover",
                // Cross-family render emissions (trigger button + count
                // badge), styled by the shared button/badge sheets.
                "hk-btn",
                "hk-btn-secondary",
                "hk-btn-sm",
                "hk-btn-primary",
                "hk-btn-ghost",
                "hk-badge",
                "hk-badge-primary",
            ],
            whitelist: &[
                (
                    "hk-btn",
                    "cross-family emission, styled by the shared HkButton sheet",
                ),
                (
                    "hk-btn-secondary",
                    "cross-family emission, styled by the shared HkButton sheet",
                ),
                (
                    "hk-btn-sm",
                    "cross-family emission, styled by the shared HkButton sheet",
                ),
                (
                    "hk-btn-primary",
                    "cross-family emission, styled by the shared HkButton sheet",
                ),
                (
                    "hk-btn-ghost",
                    "runtime emission via the shared Button contract (ButtonVariant::Ghost on the reset verb); styled by the shared HkButton sheet",
                ),
                (
                    "hk-badge",
                    "cross-family emission, styled by the shared HkBadge sheet",
                ),
                (
                    "hk-badge-primary",
                    "cross-family emission, styled by the shared HkBadge sheet",
                ),
            ],
        },
        Pair {
            component: "filter_chip",
            sheet: FILTER_CHIP_SHEET,
            emitted: vec![
                "hk-filter-chip",
                "hk-filter-chip-text",
                "hk-filter-chip-anchor",
                "hk-filter-chip-body",
                "hk-filter-chip-hint",
                "hk-filter-chip--on",
                // Cross-family render emissions (the chip rows are built
                // on the pill toggle group), styled by its shared sheet.
                "hk-pill-group",
                "hk-pill-group-pill",
                "hk-pill-group-icon",
            ],
            whitelist: &[
                (
                    "hk-pill-group",
                    "cross-family emission, styled by the shared HkPillToggleGroup sheet",
                ),
                (
                    "hk-pill-group-pill",
                    "cross-family emission, styled by the shared HkPillToggleGroup sheet",
                ),
                (
                    "hk-pill-group-icon",
                    "cross-family emission, styled by the shared HkPillToggleGroup sheet",
                ),
                // #1920 gave the Vue sheet an icon-anchor mode; the vendored
                // mirror now carries those three selectors and the Rust chip
                // does not build them (own sheet, no emitter).
                (
                    "hk-filter-chip-glyph",
                    "icon-anchor mode from the Vue sheet (#1920) -- own sheet only, the Rust chip does not render a glyph",
                ),
                (
                    "hk-filter-chip-icon",
                    "icon-anchor mode from the Vue sheet (#1920) -- own sheet only, the Rust chip does not render a glyph",
                ),
                (
                    "hk-filter-chip-icon--on",
                    "icon-anchor mode from the Vue sheet (#1920) -- own sheet only, the Rust chip does not render a glyph",
                ),
            ],
        },
        Pair {
            component: "filter_panel",
            sheet: FILTER_PANEL_SHEET,
            emitted: vec![
                "hk-filter-panel",
                "hk-filter-panel-row",
                "hk-filter-panel-ops",
                "hk-filter-panel-op",
                "hk-filter-panel-value",
                "hk-filter-panel-control",
                "hk-filter-panel-remove",
                "hk-filter-panel-addrow",
                "hk-filter-panel-add",
                "hk-filter-panel-field",
                "hk-filter-add-list",
                "hk-filter-add-item",
                "hk-filter-add-item-label",
                "hk-filter-add-content",
            ],
            whitelist: &[
                (
                    "hk-filter-add-viewport",
                    "styled; emitted only by the vue twin HkFilterPanel.tsx (HkScrollContainer wrapper), not by the rust component",
                ),
                (
                    "hk-is-sheet",
                    "named only inside a HkFilterPanel.scss comment (the scanner reads comments); emitted by feedback::popover, not by the panel -- pinned below",
                ),
                (
                    "hk-scroll-container-viewport",
                    "descendant styling of the shared HkScrollContainer viewport inside the panel",
                ),
            ],
        },
        Pair {
            component: "filter_trigger",
            sheet: FILTER_TRIGGER_SHEET,
            emitted: vec![
                "hk-filter-trigger",
                "hk-filter-trigger-body",
                "hk-filter-trigger-footer",
                // Cross-family render emissions (chrome button + corner
                // mark), styled by the shared icon-button/corner-badge
                // sheets (sizes via the HkIconButtonVars partial).
                "hk-icon-button",
                "hk-icon-button-28",
                "hk-icon-button-32",
                "hk-icon-button-ghost",
                "hk-icon-button-icon",
                "hk-corner-badge",
                "hk-corner-badge-success",
                "hk-corner-badge-anchor",
                "hk-corner-badge--dot",
                // The footer Apply rides the shared Button contract
                // (ButtonVariant::Primary, ButtonSize::Sm).
                "hk-btn",
                "hk-btn-primary",
                "hk-btn-sm",
            ],
            whitelist: &[
                (
                    "hk-icon-button",
                    "cross-family emission, styled by the shared HkIconButton sheet",
                ),
                (
                    "hk-icon-button-28",
                    "cross-family emission, styled by the HkIconButtonVars partial",
                ),
                (
                    "hk-icon-button-32",
                    "cross-family emission, styled by the HkIconButtonVars partial",
                ),
                (
                    "hk-icon-button-ghost",
                    "cross-family emission, styled by the HkIconButtonVars partial",
                ),
                (
                    "hk-icon-button-icon",
                    "cross-family emission, styled by the shared HkIconButton sheet",
                ),
                (
                    "hk-corner-badge",
                    "cross-family emission, styled by the shared HkCornerBadge sheet",
                ),
                (
                    "hk-corner-badge-success",
                    "cross-family emission, styled by the shared HkCornerBadge sheet",
                ),
                (
                    "hk-corner-badge-anchor",
                    "cross-family emission, styled by the shared HkCornerBadge sheet",
                ),
                (
                    "hk-corner-badge--dot",
                    "cross-family emission, styled by the shared HkCornerBadge sheet",
                ),
                (
                    "hk-btn",
                    "runtime emission via the shared Button contract (ButtonVariant::Primary + ButtonSize::Sm on the footer Apply); styled by the shared HkButton sheet",
                ),
                (
                    "hk-btn-primary",
                    "runtime emission via the shared Button contract; styled by the shared HkButton sheet",
                ),
                (
                    "hk-btn-sm",
                    "runtime emission via the shared Button contract; styled by the shared HkButton sheet",
                ),
            ],
        },
        Pair {
            component: "menu",
            sheet: MENU_SHEET,
            emitted: vec![
                "hk-menu",
                "hk-menu-animate-in",
                "hk-menu-collapsed",
                "hk-menu-compact",
                "hk-menu-divider",
                "hk-menu-fade-in",
                "hk-menu-group",
                "hk-menu-group-title",
                "hk-menu-header",
                "hk-menu-height-compact",
                "hk-menu-height-default",
                "hk-menu-height-extra-compact",
                "hk-menu-horizontal",
                "hk-menu-icon-only",
                "hk-menu-inline",
                "hk-menu-item",
                "hk-menu-item-active",
                "hk-menu-item-arrow",
                "hk-menu-item-content",
                "hk-menu-item-danger",
                "hk-menu-item-disabled",
                "hk-menu-item-icon",
                "hk-menu-item-inner",
                "hk-menu-item-label",
                "hk-menu-item-pulse",
                "hk-menu-item-ripple",
                "hk-menu-item-shortcut",
                "hk-menu-item-wrapper",
                "hk-menu-lg",
                "hk-menu-list",
                "hk-menu-md",
                "hk-menu-popover",
                "hk-menu-sm",
                "hk-menu-submenu",
                "hk-menu-submenu-arrow-open",
                "hk-menu-submenu-list",
                "hk-menu-submenu-list-open",
                "hk-menu-submenu-title",
                "hk-menu-submenu-title-inner",
                "hk-menu-vertical",
            ],
            whitelist: &[
                (
                    "hk-glow-wrapper-block",
                    "cross-family emission, styled by the shared Glow sheet (`Glow { block: true }` on the sibling `MenuItem`; the submenu's own Glow does not set block)",
                ),
                (
                    "hk-menu-compact",
                    "enum arm kept for the density contract; the sheet styles the explicit `hk-menu-height-*` scale instead",
                ),
                (
                    "hk-menu-inline",
                    "enum arm kept for the mode contract; no sheet rule carries it",
                ),
                (
                    "hk-menu-vertical",
                    "enum arm for the default mode; `menu.scss` has only `.hk-menu-horizontal`, so vertical is laid out by the base `.hk-menu` rules and has no rule of its own",
                ),
                // Cross-family emissions the render leg sees on the SubMenu
                // tree (the Arrow, Glow and Icon children). Each is styled by
                // its own sheet, not by menu.scss.
                (
                    "hk-arrow",
                    "cross-family emission, styled by the shared Arrow sheet",
                ),
                (
                    "hk-arrow-14",
                    "cross-family emission (Arrow size), styled by the shared Arrow sheet",
                ),
                (
                    "hk-arrow-right",
                    "cross-family emission (Arrow direction), styled by the shared Arrow sheet",
                ),
                (
                    "hk-arrow-down",
                    "cross-family emission (Arrow direction when expanded), styled by the shared Arrow sheet",
                ),
                (
                    "hk-glow-wrapper",
                    "cross-family emission, styled by the shared Glow sheet",
                ),
                (
                    "hk-glow-blur-medium",
                    "emitted by the Glow child, but no sheet styles it -- see EMITTED_ELSEWHERE_UNPAINTED",
                ),
                (
                    "hk-glow-dim",
                    "cross-family emission (Glow intensity), styled by the shared Glow sheet",
                ),
                (
                    "hk-glow-blur-light",
                    "emitted by the glow branch, but no sheet styles it -- see EMITTED_ELSEWHERE_UNPAINTED",
                ),
                (
                    "hk-glow-soft",
                    "cross-family emission (the glow branch's `GlowIntensity::Soft`), styled by the shared Glow sheet",
                ),
                (
                    "hk-icon",
                    "cross-family emission from the Arrow subtree's inner Icon, styled by the shared Icon sheet",
                ),
                (
                    "hk-menu-submenu-list-open",
                    "no sheet rule; the open state is painted by an inline style (`display/opacity/transform`) on the sibling `ul.hk-menu-submenu-list`, not on the `li` that carries this class",
                ),
            ],
        },
        Pair {
            component: "cascader",
            sheet: CASCADER_SHEET,
            emitted: vec![
                "hk-cascader",
                "hk-cascader-arrow",
                "hk-cascader-clear",
                "hk-cascader-disabled",
                "hk-cascader-display",
                "hk-cascader-dropdown",
                "hk-cascader-lg",
                "hk-cascader-md",
                "hk-cascader-menu",
                "hk-cascader-menu-item",
                "hk-cascader-menu-item-arrow",
                "hk-cascader-menu-item-disabled",
                "hk-cascader-menu-item-selected",
                "hk-cascader-menu-list",
                "hk-cascader-open",
                "hk-cascader-sm",
                "hk-cascader-text",
                "hk-cascader-wrapper",
            ],
            whitelist: &[(
                "hk-icon",
                "cross-family emission from the Cascader children Icons, styled by the shared Icon sheet",
            )],
        },
        Pair {
            component: "transfer",
            sheet: TRANSFER_SHEET,
            emitted: vec![
                "hk-transfer",
                "hk-transfer-item-checkbox",
                "hk-transfer-item-label",
                "hk-transfer-operation",
                "hk-transfer-operations",
                "hk-transfer-panel",
                "hk-transfer-panel-checkbox",
                "hk-transfer-panel-count",
                "hk-transfer-panel-empty",
                "hk-transfer-panel-header",
                "hk-transfer-panel-input",
                "hk-transfer-panel-item",
                "hk-transfer-panel-item-disabled",
                "hk-transfer-panel-item-selected",
                "hk-transfer-panel-list",
                "hk-transfer-panel-search",
                "hk-transfer-panel-title",
            ],
            whitelist: &[(
                "hk-icon",
                "cross-family emission from the Transfer panel Icons, styled by the shared Icon sheet",
            )],
        },
        Pair {
            component: "arrow",
            sheet: ARROW_SHEET,
            emitted: vec![
                "hk-arrow",
                "hk-arrow-14",
                "hk-arrow-16",
                "hk-arrow-20",
                "hk-arrow-down",
                "hk-arrow-left",
                "hk-arrow-right",
                "hk-arrow-up",
            ],
            whitelist: &[(
                "hk-icon",
                "cross-family emission from the Arrow child Icon, styled by the shared Icon sheet",
            )],
        },
        // The glow and sidebar rows. glow: the four blur arms are emitted by
        // the Glow block but no sheet paints them (EMITTED_ELSEWHERE_UNPAINTED,
        // which is why its whitelist points at that table and not at a reason
        // string). sidebar: three arms are emitted with no rule
        // (DECLARED_NOT_PAINTED), two names are painted by the Icon sheet
        // (STYLED_ELSEWHERE) and two selectors are reachable only through the
        // class prop (OWN_SHEET_NOT_EMITTED).
        // MUT: legacy-rows -- deleting either row reds `pilot family ...
        // vanished` and drops its two-directional leg.
        Pair {
            component: "glow",
            sheet: GLOW_SHEET,
            emitted: vec![
                "hk-glow-bright",
                "hk-glow-blur-heavy",
                "hk-glow-blur-light",
                "hk-glow-blur-medium",
                "hk-glow-blur-none",
                "hk-glow-dim",
                "hk-glow-soft",
                "hk-glow-wrapper",
                "hk-glow-wrapper-block",
            ],
            whitelist: &[
                (
                    "hk-glow-blur-heavy",
                    "emitted by the Glow block, but no sheet styles it -- see EMITTED_ELSEWHERE_UNPAINTED",
                ),
                (
                    "hk-glow-blur-light",
                    "emitted by the Glow block, but no sheet styles it -- see EMITTED_ELSEWHERE_UNPAINTED",
                ),
                (
                    "hk-glow-blur-medium",
                    "emitted by the Glow block, but no sheet styles it -- see EMITTED_ELSEWHERE_UNPAINTED",
                ),
                (
                    "hk-glow-blur-none",
                    "emitted by the Glow block, but no sheet styles it -- see EMITTED_ELSEWHERE_UNPAINTED",
                ),
            ],
        },
        Pair {
            component: "sidebar",
            sheet: SIDEBAR_SHEET,
            emitted: vec![
                "hk-sidebar",
                "hk-sidebar-item",
                "hk-sidebar-item-arrow",
                "hk-sidebar-item-arrow-rotated",
                "hk-sidebar-item-children",
                "hk-sidebar-item-content",
                "hk-sidebar-item-header",
                "hk-sidebar-item-secondary",
                "hk-sidebar-leaf",
                "hk-sidebar-leaf-content",
                "hk-sidebar-section",
                "hk-sidebar-section-arrow",
                "hk-sidebar-section-arrow-rotated",
                "hk-sidebar-section-children",
                "hk-sidebar-section-header",
                "hk-sidebar-section-title-group",
                "hk-sidebar-section-title-primary",
                "hk-sidebar-section-title-secondary",
            ],
            whitelist: &[
                (
                    "hk-sidebar-item-secondary",
                    "`SidebarClass` arm the row emits; no rule -- no rule anywhere -- an item secondary_label inherits the header `--hi-color-text-primary`; only the leaf `.hk-sidebar-leaf-content` is muted (pre-existing drift)",
                ),
                (
                    "hk-sidebar-item-arrow-rotated",
                    "`SidebarClass` arm the row emits; no rule -- the sheet rotates `.hk-sidebar-item-arrow.rotated`, a literal `rotated` class the component never emits (pre-existing drift)",
                ),
                (
                    "hk-sidebar-section-arrow-rotated",
                    "`SidebarClass` arm the row emits; no rule -- the sheet rotates `.hk-sidebar-section-arrow.rotated`, same spelling drift as the item arrow (pre-existing drift)",
                ),
                (
                    "hk-icon",
                    "cross-family emission from the Icon inside sidebar items, styled by the shared Icon sheet",
                ),
                (
                    "hk-icon-16",
                    "comment-only atom: sheet_atoms reads comments, and the Icon Alignment note in sidebar.scss names this rung; sidebar emits hk-icon with no rung",
                ),
                (
                    "hk-sidebar-compact",
                    "sheet selector with no emitter of its own -- reachable through the `class` prop of Sidebar/SidebarSection/SidebarItem/SidebarLeaf, which pass it raw",
                ),
                (
                    "hk-sidebar-minimal",
                    "sheet selector with no emitter of its own -- reachable through the `class` prop of Sidebar/SidebarSection/SidebarItem/SidebarLeaf, which pass it raw",
                ),
            ],
        },
        // The tabs row. `TabsClass` grew twelve arms for the container and
        // chrome classes `tabs.rs` used to spell out as literals; the sheet's
        // other names are recorded as sheet-only (OWN_SHEET_NOT_EMITTED) or
        // unpainted arms (DECLARED_NOT_PAINTED).
        // MUT: tabs-row -- deleting the row reds `pilot family tabs vanished`;
        // dropping an arm from `emitted` reds the sheet drift (for a class the
        // sheet carries) or `declared not-painted but the row does not emit it`
        // (for the two whitelisted ones).
        //
        // The render leg lives in `tabs_rows_render_the_classes_the_row_lists`
        // and has two surfaces: `Tabs` with an empty child (the container half)
        // and a `TabPane` against a context of its own (the pane half). A
        // `TabPane` built outside a provider panics at construction, which is
        // why the two are not nested here.
        Pair {
            component: "tabs",
            sheet: TABS_SHEET,
            emitted: vec![
                "hk-tab",
                "hk-tab-active",
                "hk-tab-disabled",
                "hk-tab-panel",
                "hk-tab-panel-active",
                "hk-tab-panel-inactive",
                "hk-tabs",
                "hk-tabs-animated",
                "hk-tabs-bottom",
                "hk-tabs-content",
                "hk-tabs-ink-bar",
                "hk-tabs-left",
                "hk-tabs-nav",
                "hk-tabs-nav-list",
                "hk-tabs-right",
                "hk-tabs-tab-icon",
                "hk-tabs-tab-label",
                "hk-tabs-top",
            ],
            whitelist: &[
                (
                    "hk-tab-close",
                    "sheet selector with no emitter anywhere: Tabs never renders a tab close button",
                ),
                (
                    "hk-tab-icon",
                    "sheet selector with no emitter anywhere: Tabs renders hk-tabs-tab-icon, not this legacy name",
                ),
                (
                    "hk-tabs-add-button",
                    "sheet selector with no emitter anywhere",
                ),
                ("hk-tabs-fade", "sheet selector with no emitter anywhere"),
                (
                    "hk-tabs-header",
                    "sheet selector with no emitter in this repo: a downstream host emits it (tsdm-x5-pokemon-plugin/rust/admin/src/hk.rs; its styles/hikari.scss @use-s tabs.scss)",
                ),
                (
                    "hk-tabs-indicator",
                    "comment-only atom: `sheet_atoms` reads comments, and the tabs.scss naming note names it; the live class is `hk-tabs-ink-bar`, and this name is emitted by solar_location_setting, segmented_tabs, color_scheme_editor and theme_panel_content",
                ),
                ("hk-tabs-lg", "sheet selector with no emitter anywhere"),
                ("hk-tabs-md", "sheet selector with no emitter anywhere"),
                (
                    "hk-tabs-nav-button",
                    "sheet selector with no emitter anywhere",
                ),
                (
                    "hk-tabs-scrollable",
                    "sheet selector with no emitter anywhere",
                ),
                (
                    "hk-tabs-scroll-left",
                    "sheet selector with no emitter anywhere",
                ),
                (
                    "hk-tabs-scroll-right",
                    "sheet selector with no emitter anywhere",
                ),
                ("hk-tabs-sm", "sheet selector with no emitter anywhere"),
                (
                    "hk-tabs-type-border-card",
                    "sheet selector with no emitter anywhere",
                ),
                (
                    "hk-tabs-type-card",
                    "sheet selector with no emitter anywhere",
                ),
                (
                    "hk-tabs-type-segment",
                    "sheet selector with no emitter anywhere",
                ),
                ("hk-tabs-zoom", "sheet selector with no emitter anywhere"),
                (
                    "hk-tab-panel-inactive",
                    "TabsClass arm the row emits; no rule -- tabs.scss carries only .hk-tab-panel-active",
                ),
                (
                    "hk-tabs-nav-list",
                    "TabsClass arm the row emits; no rule -- the list is laid out by .hk-tabs-nav around it",
                ),
            ],
        },
        // The container row. `ContainerClass` has seven arms against this
        // sheet's five atoms, and the component emits six of them. `md` (the
        // default `Medium` size) and `centered` have no rule here: the
        // element's own inline `style` carries both (`max-width` /
        // `margin-inline`). `xxl` is the arm no `ContainerSize` value reaches.
        // The retired `hk-container-rtl` literal used to be the seventh
        // emission; it is gone (no sheet ever painted it) and the render leg
        // below now pins its ABSENCE.
        // MUT: container-row -- deleting the row reds `pilot family container
        // vanished`; dropping an arm from `emitted` reds the sheet drift (for a
        // class this sheet carries) or the declared-not-painted assert (for
        // `md` / `centered`); a new `ContainerClass` arm reds
        // `enum arms the row neither emits nor whitelists`.
        Pair {
            component: "container",
            sheet: CONTAINER_SHEET,
            emitted: vec![
                "hk-container",
                "hk-container-centered",
                "hk-container-lg",
                "hk-container-md",
                "hk-container-sm",
                "hk-container-xl",
            ],
            whitelist: &[
                (
                    "hk-container-md",
                    "`ContainerClass::Md` arm the row emits; no rule -- the size lands as the inline `max-width` style on the element (see DECLARED_NOT_PAINTED)",
                ),
                (
                    "hk-container-centered",
                    "`ContainerClass::Centered` arm the row emits; no rule -- the centring is the inline `margin-inline` style on the element (see DECLARED_NOT_PAINTED)",
                ),
                (
                    "hk-container-xxl",
                    "sheet selector with no emitter of its own: `ContainerClass::Xxl` exists but no `ContainerSize` value maps to it, and `ContainerProps.class` is the only way in (see OWN_SHEET_NOT_EMITTED)",
                ),
            ],
        },
    ]
}

/// Why a sheet under `src/styles/components/` carries no `pairs()` row.
///
/// The guard walks the WHOLE directory, so a retired sheet that comes back --
/// with or without its `@import` -- cannot re-enter unseen: it reds until
/// someone pairs it or records a reason here. That hole was real: deleting
/// `markdown_renderer.scss` (twelve atoms, no emitter) left nothing watching the
/// directory, so restoring the file and its import kept four gates green
/// (rv-c S1-1).
enum Unpaired {
    /// A component compiles it through its own `scss!` site, so the sheet's
    /// class set belongs to that component's guards. Checked: some
    /// `src/**/*.rs` names the path on a live `scss!` call.
    CompiledByScss,
    /// The sheet publishes no `hk-` selector at all (tombstone or non-`hk-`
    /// chrome). Checked with comments STRIPPED, so retired prose cannot fake
    /// a selector.
    NoHkSelector,
    /// Pinned by `PALETTE_SHEET_PAIRS` instead, whose exact enum<->sheet
    /// equality stops a rename or an added arm from drifting silently.
    PinnedByPalette,
    /// Nothing in this crate guards it: a bundle-only chrome sheet, a scoping
    /// sheet painting other rows' atoms, or a one-atom sheet whose emitter has
    /// no row here. The reason is prose; the kind's own asserts (no `scss!`
    /// site, non-empty atom set) keep the entry honest.
    Recorded,
}

/// (`file name`, how it is covered, why it has no `pairs()` row).
const UNPAIRED_COMPONENT_SHEETS: &[(&str, Unpaired, &str)] = &[
    (
        "breadcrumb.scss",
        Unpaired::PinnedByPalette,
        "BreadcrumbClass <-> sheet equality is pinned by PALETTE_SHEET_PAIRS",
    ),
    (
        "flex.scss",
        Unpaired::CompiledByScss,
        "layout/flex.rs compiles it and registers FlexBoxComponent (sheet_channel_coverage_tests pins the channel)",
    ),
    (
        "icon.scss",
        Unpaired::NoHkSelector,
        "tombstone: the vocabulary moved to the HkIcon mirror; the file publishes no `hk-` selector",
    ),
    (
        "image.scss",
        Unpaired::Recorded,
        "basic::image::Logo emits the one atom (`hk-logo`); the sheet has no `logo` row in this guard",
    ),
    (
        "layout.scss",
        Unpaired::NoHkSelector,
        "portal dropdown chrome: the classes are `dropdown*` (outside the `hk-` vocabulary), emitted by portal/render.rs",
    ),
    (
        "number_input.scss",
        Unpaired::Recorded,
        "legacy NumberInput sheet: `hk-number-input-wrapper` has no emitter left, and the nested `hk-input-wrapper` rule cross-paints the Input family",
    ),
    (
        "scrollbar_container.scss",
        Unpaired::Recorded,
        "scoping sheet: it emits nothing. hk-sidebar / hk-tabs-nav are painted here and owned by other rows; hk-table-container / hk-tree-virtual are painted ONLY here and have no emitter (their family sheets retired in caf3b19b)",
    ),
    (
        "section.scss",
        Unpaired::PinnedByPalette,
        "SectionClass <-> sheet equality is pinned by PALETTE_SHEET_PAIRS",
    ),
];

/// Every `src/styles/components/*.scss` is either carried by a `pairs()` row or
/// named in `UNPAIRED_COMPONENT_SHEETS` with the reason it is not.
///
/// MUT: unpaired-sheet -- restoring `markdown_renderer.scss` (or adding any new
/// sheet) reds `has no pairs() row and no UNPAIRED_COMPONENT_SHEETS entry`;
/// dropping a row from `pairs()` reds `is a pairs() sheet, drop the entry`; a
/// `NoHkSelector` entry that gains a selector reds; a `CompiledByScss` entry
/// whose `scss!` site disappears reds; a `PinnedByPalette` entry that leaves
/// `PALETTE_SHEET_PAIRS` reds; a `Recorded` entry that gains a `scss!` site
/// reds (it would then be `CompiledByScss`).
#[test]
fn every_component_sheet_is_paired_or_recorded() {
    let crate_root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let dir = crate_root.join("src/styles/components");
    let mut files = walk_files(&dir, "scss");
    files.sort();
    assert!(!files.is_empty(), "no sheets found under {}", dir.display());

    // Keyed by FILE, not by content: `Pair.sheet` is an `include_str!` body, so
    // a byte-identical copy of a paired sheet would otherwise read as paired
    // and slip past this walk (a copy + its `@import` measured green before).
    // Two files may never carry the same paired body.
    let paired_bodies: BTreeSet<&str> = pairs().iter().map(|p| p.sheet).collect();
    let mut paired: BTreeSet<String> = BTreeSet::new();
    let mut body_owner: std::collections::BTreeMap<String, String> =
        std::collections::BTreeMap::new();
    for file in &files {
        let name = file
            .file_name()
            .expect("sheet file name")
            .to_string_lossy()
            .to_string();
        let source = std::fs::read_to_string(file).unwrap_or_else(|e| panic!("read {name}: {e}"));
        if !paired_bodies.contains(source.as_str()) {
            continue;
        }
        assert!(
            body_owner.insert(source, name.clone()).is_none(),
            "{name}: a second file carries a paired sheet's body byte for byte -- a copy would escape this walk"
        );
        paired.insert(name);
    }
    let recorded: BTreeSet<&str> = UNPAIRED_COMPONENT_SHEETS
        .iter()
        .map(|(n, _, _)| *n)
        .collect();
    let mut seen: BTreeSet<String> = BTreeSet::new();
    for file in &files {
        let name = file
            .file_name()
            .expect("sheet file name")
            .to_string_lossy()
            .to_string();
        if paired.contains(name.as_str()) {
            assert!(
                !recorded.contains(name.as_str()),
                "{name}: is a pairs() sheet, drop the UNPAIRED_COMPONENT_SHEETS entry"
            );
            continue;
        }
        assert!(
            recorded.contains(name.as_str()),
            "{name}: has no pairs() row and no UNPAIRED_COMPONENT_SHEETS entry -- pair it or record why not"
        );
        seen.insert(name);
    }
    let stale: Vec<&&str> = recorded.iter().filter(|n| !seen.contains(**n)).collect();
    assert!(
        stale.is_empty(),
        "UNPAIRED_COMPONENT_SHEETS names sheets that are gone (deleted or now paired): {stale:?}"
    );

    // The `scss!` half: every live `file:` reference across `src/**/*.rs`,
    // comment-stripped so a commented-out call site does not count.
    let mut src_text = String::new();
    for file in walk_rs(&crate_root.join("src")) {
        let raw = std::fs::read_to_string(&file)
            .unwrap_or_else(|e| panic!("read {}: {e}", file.display()));
        src_text.push_str(&strip_rust_comments(&raw));
        src_text.push('\n');
    }

    for (name, kind, reason) in UNPAIRED_COMPONENT_SHEETS {
        assert!(
            !reason.is_empty(),
            "{name}: an unpaired sheet needs a reason"
        );
        let source =
            std::fs::read_to_string(dir.join(name)).unwrap_or_else(|e| panic!("read {name}: {e}"));
        let site = format!("file: \"src/styles/components/{name}\"");
        match kind {
            Unpaired::CompiledByScss => assert!(
                src_text.contains(&site),
                "{name}: recorded as compiled by a `scss!` site, but no live call names `{site}`"
            ),
            Unpaired::NoHkSelector => assert!(
                sheet_atoms_without_comments(&source).is_empty(),
                "{name}: recorded as publishing no `hk-` selector, but one is there"
            ),
            Unpaired::PinnedByPalette => {
                let path = format!("components/{name}");
                assert!(
                    PALETTE_SHEET_PAIRS.iter().any(|(_, p)| *p == path),
                    "{name}: recorded as pinned by PALETTE_SHEET_PAIRS, but no row names `{path}`"
                );
            }
            Unpaired::Recorded => {
                assert!(
                    !sheet_atoms_without_comments(&source).is_empty(),
                    "{name}: recorded as unpaired, yet it publishes no `hk-` selector -- that is `NoHkSelector`"
                );
                assert!(
                    !src_text.contains(&site),
                    "{name}: a live `scss!` site compiles it, so it is not unpaired -- mark it `CompiledByScss`"
                );
            }
        }
    }
}

/// Extract every `.hk-<name>` atom from a stylesheet source.
///
/// Nested SCSS (`&:hover` inside `.hk-sort-clear`) and descendant
/// selectors both contribute their atoms. Comments are SCANNED, not
/// stripped (`scan_comments`): keep `.hk-…` literals out of sheet comments
/// (or whitelist them) -- a commented-out class is a finding here, where
/// every other guard strips them. That is this guard's policy, and it is
/// the reason the vocabulary is not shared by inheritance.
///
/// Known limits (unchanged by the shared walker): SCSS interpolation /
/// `@each` selectors are not read.
///
/// MUT: correspondence-scan-comments -- dropping `scan_comments` reds the
/// `/* hk-y */` assertion at the bottom of this file.
fn sheet_atoms(sheet: &str) -> BTreeSet<String> {
    let mut atoms = BTreeSet::new();
    scss_lex::walk_classes(
        sheet,
        scss_lex::LexPolicy::new(scss_lex::ClassVocab::HkOnly).scan_comments(),
        |name, _| {
            atoms.insert(name);
        },
    );
    atoms
}

/// `sheet_atoms` with COMMENTS STRIPPED.
///
/// The main scanner reads comments on purpose (a commented-out class is a
/// finding); the inventory below needs the opposite policy: a tombstone sheet's
/// prose about the classes it RETIRED (`icon.scss` names `.hk-icon-transition`)
/// must not look like a selector.
fn sheet_atoms_without_comments(sheet: &str) -> BTreeSet<String> {
    let mut atoms = BTreeSet::new();
    scss_lex::walk_classes(
        sheet,
        scss_lex::LexPolicy::new(scss_lex::ClassVocab::HkOnly),
        |name, _| {
            atoms.insert(name);
        },
    );
    atoms
}

/// Every stylesheet the compiled bundle can carry: the whole `src/styles` tree
/// (the builder entry `src/styles/index.scss` pulls the mirrors in, and the
/// crate-root theme partials) plus the sibling theme's sheets, which `index.scss`
/// `@import`s.
///
/// Read from DISK, not from the `pairs()` rows: those only hand over the sheets
/// a family owns, which is exactly how a rule in an unpaired sheet
/// (`theme/styles/base.scss`, a mirror -- and `code_block.scss` before this
/// wave retired it) stayed invisible to the "nothing paints it" claims
/// (rv-c S1-2).
///
/// The theme directory is read whole instead of following `base.scss`'s `@use`
/// closure: answering "is it painted" over-inclusively errs toward a visible
/// red, never toward a silently excused class.
fn every_reachable_sheet() -> Vec<String> {
    let crate_root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let mut paths = walk_files(&crate_root.join("src/styles"), "scss");
    // In a packaged crate (`cargo package` / registry build) the sibling
    // `theme/` directory is not there; same convention as
    // `theme_stylesheets_compile_without_a_sibling.rs`: absent means skip, not red.
    let theme = crate_root.join("../theme/styles");
    if theme.is_dir() {
        paths.extend(walk_files(&theme, "scss"));
    }
    paths.sort();
    assert!(
        paths.len() > 150,
        "expected the whole styles tree, read {} sheets",
        paths.len()
    );
    paths
        .iter()
        .map(|path| {
            std::fs::read_to_string(path).unwrap_or_else(|e| panic!("read {}: {e}", path.display()))
        })
        .collect()
}

/// Every whitelist row has to account for itself against a source the test
/// can read. Nine rule groups:
///
/// 0. one name, one owner: `STYLED_ELSEWHERE` lists each class once;
/// 1. every whitelisted name is claimed by exactly one evidence table;
/// 2. each table's claim is true against the source it names -- the class is
///    really in the sheet it names (`STYLED_ELSEWHERE`), really carried by a
///    row's sheet and not emitted by that row (`OWN_SHEET_NOT_EMITTED`), and
///    really produced by the named emitter under the matching variant
///    (`EMITTED_ELSEWHERE_UNPAINTED`, and no sheet paints it), or really
///    produced as a live `add_raw` literal (`EMITTED_LITERAL_UNPAINTED`);
/// 3. no name sits in two tables;
/// 4. the tables have no stale entry (a name dropped from every whitelist must
///    be dropped here too);
/// 5. a name whitelisted while the row already emits it AND the sheet already
///    styles it is refused -- that row was a hiding place, not an excuse;
/// 6. a `DECLARED_NOT_PAINTED` name is a real palette arm the asking row emits
///    (so a typo, a dead arm, or a class nothing paints and nothing emits all
///    red), and an `OWN_SHEET_NOT_EMITTED` name is carried by the asking row's
///    own sheet;
/// 7. a `STYLED_ELSEWHERE` entry may name a sibling row's sheet, never the
///    asking row's own -- checked per row, since the same entry is legal for one
///    row and a self-citation for another;
///    MUT: own-sheet-in-elsewhere -- the anchored mutations are on the check itself.
/// 8. (enforced by the sibling test
///    `menu_subtree_renders_the_classes_the_row_lists`, not here) the two names
///    that leg pins (`hk-glow-blur-light` on Menu, `-medium` on SubMenu) are
///    checked on the DOM, so deleting those emissions reds there. The table now
///    has four entries; adding another does not by itself demand a pin: do it
///    by hand.
///    MUT: glow-blur-four -- the two new rows (heavy, none) are checked by the
///    emitter-shape assertion in this test.
///
/// MUT: whitelist-evidence -- moving `hk-menu-submenu-title` into a whitelist
/// row reds (1) because no table claims it; pointing a `STYLED_ELSEWHERE`
/// entry at a sheet that does not carry the class reds (2).
#[test]
fn whitelist_evidence_is_real() {
    let claimed: BTreeSet<&str> = STYLED_ELSEWHERE
        .iter()
        .map(|(c, _)| *c)
        .chain(OWN_SHEET_NOT_EMITTED.iter().copied())
        .chain(EMITTED_ELSEWHERE_UNPAINTED.iter().map(|(c, _, _)| *c))
        .chain(EMITTED_LITERAL_UNPAINTED.iter().map(|(c, _)| *c))
        .chain(DECLARED_NOT_PAINTED.iter().map(|(c, _)| *c))
        .collect();

    // Both tables must stay disjoint: a name is either explained by another
    // sheet or declared, never both.
    // MUT: whitelist-evidence -- naming one class in both tables reds
    // `named both as styled elsewhere and as not painted`.
    let styled: BTreeSet<&str> = STYLED_ELSEWHERE.iter().map(|(c, _)| *c).collect();
    let declared: BTreeSet<&str> = DECLARED_NOT_PAINTED.iter().map(|(c, _)| *c).collect();
    let own_not_emitted: BTreeSet<&str> = OWN_SHEET_NOT_EMITTED.iter().copied().collect();
    // The literal table shares the "emitted, painted nowhere" side, so it joins
    // this set: the disjointness legs below then cover it against every other
    // table too (a literal that IS painted, or IS declared, must move).
    let emitted_unpainted: BTreeSet<&str> = EMITTED_ELSEWHERE_UNPAINTED
        .iter()
        .map(|(c, _, _)| *c)
        .chain(EMITTED_LITERAL_UNPAINTED.iter().map(|(c, _)| *c))
        .collect();
    for (a, b, what) in [
        (
            &styled,
            &declared,
            "styled-elsewhere / declared-not-painted",
        ),
        (
            &styled,
            &own_not_emitted,
            "styled-elsewhere / own-sheet-not-emitted",
        ),
        (
            &styled,
            &emitted_unpainted,
            "styled-elsewhere / emitted-elsewhere-unpainted",
        ),
        (
            &own_not_emitted,
            &declared,
            "own-sheet-not-emitted / declared-not-painted",
        ),
        (
            &own_not_emitted,
            &emitted_unpainted,
            "own-sheet-not-emitted / emitted-elsewhere-unpainted",
        ),
        (
            &emitted_unpainted,
            &declared,
            "emitted-elsewhere-unpainted / declared-not-painted",
        ),
    ] {
        let overlap: Vec<&&str> = a.intersection(b).collect();
        assert!(overlap.is_empty(), "named in both {what}: {overlap:?}");
    }

    // (0b) one name, one owner: a duplicate entry is how a self-citation gets
    // appended behind a legal one, so refuse the duplicate rather than trust
    // the per-row loop to notice.
    // MUT: own-sheet-in-elsewhere -- listing the same class twice reds here.
    let mut seen_names: BTreeSet<&str> = BTreeSet::new();
    for (class, _) in STYLED_ELSEWHERE {
        assert!(
            seen_names.insert(class),
            "`{class}` is listed twice in STYLED_ELSEWHERE -- one name, one owner"
        );
    }

    // (2) a named sheet has to really carry the class. Whether that sheet is
    // another row's or the asking row's own is checked per row in (1c2), not
    // here: the same entry is legal for one row and a self-citation for another.
    // (2b) the own-sheet table: styled here, not emitted here. A name no row
    // sheet carries is not an exemption -- the same hole as a typo in
    // DECLARED (whitelist-evidence).
    let mut own_seen: BTreeSet<&str> = BTreeSet::new();
    for pair in pairs() {
        let atoms = sheet_atoms(pair.sheet);
        for class in OWN_SHEET_NOT_EMITTED {
            if !atoms.contains(*class) {
                continue;
            }
            own_seen.insert(class);
            assert!(
                !pair.emitted.contains(class),
                "{}: `{}` is listed as styled-but-not-emitted, yet the row emits it -- move it to the emitted list",
                pair.component,
                class
            );
        }
    }
    let own_missing: Vec<&&str> = OWN_SHEET_NOT_EMITTED
        .iter()
        .filter(|c| !own_seen.contains(**c))
        .collect();
    assert!(
        own_missing.is_empty(),
        "listed as styled-but-not-emitted, but no row sheet carries them: {own_missing:?}"
    );
    for (class, sheet) in STYLED_ELSEWHERE {
        let atoms = sheet_atoms(sheet);
        assert!(
            atoms.contains(*class),
            "`{class}` is claimed to be styled outside this row's sheet, but the sheet named does not carry it"
        );
    }

    // (1b) `DECLARED_NOT_PAINTED` claims "this name is real and deliberately has
    // no rule". The existence half is checkable: it has to be an arm of some
    // `impl UtilityClass`, so a typo cannot be an exemption.
    //
    // It cannot tell a by-design arm from a rule somebody deleted -- no source
    // the test reads separates those. That is this table's ceiling, and the
    // reason it stays short.
    let palette_arms = all_palette_arms();

    // (2c) emitted-elsewhere-unpainted: the emitter source named has to really
    // produce the class (as a string it emits, not as prose), and no SHEET THE
    // BUNDLE CAN REACH may paint it -- otherwise it belongs in
    // `STYLED_ELSEWHERE`.
    //
    // "Reachable" is the whole `src/styles` tree plus the theme's sheets, not
    // the rows' sheets: up to rv-c S1-2 this leg only read `pairs()` sheets and
    // the sheets `STYLED_ELSEWHERE` names, so appending
    // `.hk-container-rtl { direction: rtl; }` to an unpaired sheet left both
    // legs green while the class WAS painted -- that sheet was
    // `code_block.scss`, retired in this wave with the five names no emitter
    // ever carried. The shape still holds for every surviving unpaired
    // sheet (`section.scss` and `image.scss` are two of the eight listed in
    // `UNPAIRED_COMPONENT_SHEETS`), because `every_atom` comes from
    // `every_reachable_sheet()`, which walks the whole tree off disk instead
    // of following a `pairs()` row.
    let every_atom: BTreeSet<String> = every_reachable_sheet()
        .iter()
        .flat_map(|sheet| sheet_atoms(sheet))
        .collect();
    for (class, variant, emitter) in EMITTED_ELSEWHERE_UNPAINTED {
        assert!(
            palette_arms.contains(*class),
            "`{class}` is said to be emitted elsewhere, but it is not a palette arm"
        );
        // The evidence is the whole ARM, `GlowBlur::X => GlowClass::Y`, on one
        // line, with X the variant short of Y -- not a bare `::Y` mention. A
        // comment cannot spell that shape, so a variant named only in prose is
        // not an emission (rv-a R5 rode a `//` mention through the bare check).
        // The left half has to START the line and the right half has to follow
        // the arrow; a trailing `//` comment after the class is fine, because a
        // fmt-clean annotation on a real arm must not red (rv-c S2). No
        // hand-written comment stripper: the shape does the work.
        let short = variant.strip_prefix("GlowBlur").unwrap_or(variant);
        let left = format!("GlowBlur::{short} => ");
        let right = format!("GlowClass::{variant}");
        // Comment text is excluded by BLOCK STATE, not by how a line starts:
        // inside `/* ... */` the body lines carry no marker (rv-a SHAPE3, rv-b
        // R6c, rv-c ISO). A `/* ... */` that closes on the same line is
        // stripped; the code after it is still a candidate.
        // MUT: arm-in-block-comment -- the verbatim arm on a bare line inside a
        // block comment, opened at a line start OR mid-line after code, with the
        // DOM pin removed, reds `has no arm`; a block that closes on a line and
        // is followed by a real arm stays green.
        // Not covered: nested block comments, and an arm rustfmt folds onto two
        // lines (the DOM pin is what makes the claim load-bearing).
        let mut in_block = false;
        let arm_found = emitter.lines().any(|l| {
            // comment-gate-ok: the block-state walk; its mutations are anchored
            // on the arm-in-block-comment MUT above.
            let mut code = l.trim_start();
            if in_block {
                // The closing line of a block: whatever follows `*/` is code
                // again and goes through the same walk (rv-c r8).
                match code.find("*/") {
                    None => return false,
                    Some(end) => {
                        in_block = false;
                        code = code[end + 2..].trim_start();
                    }
                }
            }
            let mut is_arm = false;
            loop {
                // Cut the line at the first `//` or `/*`.
                let (head, tail) = match (code.find("//"), code.find("/*")) {
                    (Some(a), Some(b)) if a < b => (Some(&code[..a]), None),
                    (_, Some(b)) => (Some(&code[..b]), Some(&code[b..])),
                    (Some(a), None) => (Some(&code[..a]), None),
                    (None, None) => (Some(code), None),
                };
                if let Some(h) = head {
                    let h = h.trim_start();
                    if !is_arm && h.starts_with(&left) {
                        is_arm = h[left.len()..].trim_start().starts_with(&right);
                    }
                }
                match tail {
                    None => break,
                    Some(t) => match t[2..].find("*/") {
                        Some(end) => {
                            code = t[end + 4..].trim_start();
                            continue;
                        }
                        None => {
                            in_block = true;
                            return is_arm;
                        }
                    },
                }
            }
            is_arm
        });
        assert!(
            arm_found,
            "`{class}` is said to be emitted elsewhere, but the emitter source has no arm `GlowBlur::{short} => GlowClass::{variant}`"
        );
        // The pair has to agree: the variant, read as kebab-case, IS the class
        // suffix. Otherwise any variant the file happens to name can vouch for
        // any class (whitelist-evidence: light backed by GlowBlurHeavy).
        let kebab = variant
            .strip_prefix("GlowBlur")
            .unwrap_or(variant)
            .to_ascii_lowercase();
        let suffix = class.trim_start_matches("hk-glow-blur-");
        assert_eq!(
            kebab, suffix,
            "`{class}` is backed by `{variant}` -- the pair does not agree"
        );
        assert!(
            !every_atom.contains(*class),
            "`{class}` is listed as unpainted but a sheet in the compiled tree styles it"
        );
    }

    // (2d) emitted-literal-unpainted: the emitter source has to carry the class
    // on a LIVE `add_raw` call (a comment mention is not an emission), and no
    // reachable sheet may paint it -- a rule in the row's own sheet would make
    // the whitelist a hiding place (rule 5), a rule in another sheet belongs in
    // `STYLED_ELSEWHERE`. Same shape as (2c), without the palette-arm premise
    // a raw literal cannot satisfy.
    //
    // The comment blanking is `strip_rust_comments`, i.e. BLOCK STATE: a
    // line-prefix filter let a `/* ... */` body line without a leading `*`
    // pass as live code and dropped a live call trailing a closed block
    // comment (rv-c S2-1).
    // MUT: emitted-literal-unpainted -- see the table.
    for (class, emitter) in EMITTED_LITERAL_UNPAINTED {
        let needle = format!("add_raw(\"{class}\")");
        let live = strip_rust_comments(emitter);
        assert!(
            live.contains(&needle),
            "`{class}` is said to be emitted elsewhere, but the emitter source has no live `{needle}`"
        );
        assert!(
            !every_atom.contains(*class),
            "`{class}` is listed as unpainted but a sheet in the compiled tree styles it"
        );
    }

    let mut used: BTreeSet<&str> = BTreeSet::new();
    for pair in pairs() {
        let atoms = sheet_atoms(pair.sheet);
        let emitted: BTreeSet<&str> = pair.emitted.iter().copied().collect();
        for (name, reason) in pair.whitelist {
            used.insert(name);
            // (1a) an excuse needs a source.
            assert!(
                claimed.contains(name),
                "{}: `{}` is whitelisted ({}) but neither table says where its paint lives -- (whitelist-evidence)",
                pair.component,
                name,
                reason,
            );
            // (1c) an own-sheet exemption is bound to the asking row: the name
            // has to be in THIS row's sheet.
            // MUT: own-sheet-bound -- a row that emits the name while leaning on
            // another row's sheet for the evidence reds here.
            if OWN_SHEET_NOT_EMITTED.contains(name) {
                assert!(
                    atoms.contains(*name),
                    "{}: `{}` is excused as styled-but-not-emitted, but this row's sheet does not carry it",
                    pair.component,
                    name,
                );
            }
            // (1c2) an entry in `STYLED_ELSEWHERE` may name ANOTHER row's sheet
            // (the `arrow` row paints the `menu` row's arrow classes) but never
            // THIS row's. The shape is real, not hypothetical: `menu.scss` itself
            // paints `hk-glow-wrapper-block`, so if its entry named MENU_SHEET
            // instead of GLOW_SHEET the class would be excused by the very sheet
            // that styles it (rv-a M4 -- red). Appending such an entry behind the
            // legal one is the duplicate case, caught by (0b) (rv-a M5).
            // Every entry with this name is checked -- a `.find` would stop at the
            // first, legal one and let an appended self-citation through (rv-a M5).
            // MUT: own-sheet-in-elsewhere -- replacing the legal owner with this
            // row's own sheet reds here; a second entry for the same name reds
            // earlier, at (0b).
            for (_, named) in STYLED_ELSEWHERE.iter().filter(|(c, _)| c == name) {
                assert!(
                    *named != pair.sheet,
                    "{}: `{}` is explained by its own sheet -- say \"another row\" or drop the entry",
                    pair.component,
                    name,
                );
            }

            // (1b) a "nothing paints this" claim still has to name a real class
            // that this row really emits: a `DECLARED_NOT_PAINTED` name is an
            // arm nobody paints, so it has to be on the emitted side of the row
            // asking for the excuse. (rv-c M7: a real arm with no emitter went
            // green -- that is a dead class name, not an exemption.)
            if DECLARED_NOT_PAINTED.iter().any(|(c, _)| c == name) {
                assert!(
                    palette_arms.contains(*name),
                    "{}: `{}` is declared not-painted but is no `impl UtilityClass` arm -- a typo cannot be an exemption",
                    pair.component,
                    name,
                );
                assert!(
                    emitted.contains(name),
                    "{}: `{}` is declared not-painted but the row does not emit it -- a class nothing paints and nothing emits is dead, not exempt",
                    pair.component,
                    name,
                );
            }
            // (3) a name that already sits on both sides needs no excuse;
            // whitelisting it hides a real mismatch instead of explaining one.
            assert!(
                !(atoms.contains(*name) && emitted.contains(*name)),
                "{}: `{}` is whitelisted but the row already emits it AND the sheet already styles it -- drop the row",
                pair.component,
                name,
            );
        }
    }

    // (4) no stale evidence.
    let stale: Vec<&&str> = claimed.difference(&used).collect();
    assert!(
        stale.is_empty(),
        "evidence tables name classes no whitelist row mentions: {stale:?}"
    );
}

#[test]
fn emitted_classes_match_their_sheets_in_both_directions() {
    assert_pilot_families_present();
    for pair in pairs() {
        let atoms: BTreeSet<String> = sheet_atoms(pair.sheet);
        let emitted: BTreeSet<String> = pair.emitted.iter().map(|s| (*s).to_string()).collect();
        let allow: BTreeSet<&str> = pair.whitelist.iter().map(|(n, _)| *n).collect();

        let styled_but_never_emitted: Vec<&String> = atoms
            .iter()
            .filter(|a| !emitted.contains(*a) && !allow.contains(a.as_str()))
            .collect();
        assert!(
            styled_but_never_emitted.is_empty(),
            "{} sheet styles classes no component emits (drift): {:?}\n\
             fix: rename the selectors to the emitted names, or whitelist with a reason",
            pair.component,
            styled_but_never_emitted
        );

        let emitted_but_never_styled: Vec<&String> = emitted
            .iter()
            .filter(|c| !atoms.contains(*c) && !allow.contains(c.as_str()))
            .collect();
        assert!(
            emitted_but_never_styled.is_empty(),
            "{} emits classes its sheet never styles (drift): {:?}\n\
             fix: add rules for the emitted names, or whitelist with a reason",
            pair.component,
            emitted_but_never_styled
        );
    }
}

/// The one whitelisted comment atom is load-bearing in BOTH directions: the
/// scanner must read it out of the block comment, and `feedback::popover`
/// must really emit it (otherwise the whitelist row is hiding a dead class).
///
/// MUT: hk-is-sheet-pair -- dropping `scan_comments` reds the first half;
/// removing the `popover.rs` emission reds the second.

#[test]
fn hk_is_sheet_is_read_from_the_comment_and_really_emitted() {
    let sheet = include_str!("../src/styles/vue-mirror/components/HkFilterPanel.scss");
    assert!(
        sheet_atoms(sheet).contains("hk-is-sheet"),
        "the block-comment mention must be read (scan_comments)",
    );
    let popover = include_str!("../src/feedback/popover.rs");
    // Match the EMITTING STATEMENT in live code, not any mention: a doc comment
    // already carries ` | .hk-is-sheet]`, and a `//` or `/* */` comment can
    // quote the whole statement verbatim. `strip_rust_comments` blanks both
    // forms by block state, so a live statement that shares a line with a
    // CLOSED block comment survives (a line-level stripper dropped it;
    // rvlexa r4), while a statement inside a block comment does not.
    //
    // MUT: hk-is-sheet-emission -- deleting the `push_str` line reds this;
    // moving it into a `//` or `/* */` comment reds this too (rvlexa r2-r4).
    let live = strip_rust_comments(popover);
    assert!(
        live.contains("push_str(\" hk-is-sheet\")"),
        "feedback::popover stopped emitting hk-is-sheet in live code -- retire the whitelist row",
    );
}

/// Every class token in the rendered tree under either prefix -- `hk-`
/// (the prefix every name in the row carries, cross-family ones included)
/// and the legacy `hi-`, so a class slipped in under the old spelling is
/// seen and named rather than filtered out before the check.
///
/// Only the INSIDE of `class="..."` attributes is read. The whole markup
/// used to be split on quotes and whitespace, which also picked up text
/// nodes (`title = "hi-there"`) and attribute values
/// (`data-key = "hk-menu-ghost"`) -- neither is a class.
fn hk_classes(html: &str) -> BTreeSet<String> {
    let mut out = BTreeSet::new();
    let mut rest = html;
    // Anchored on a leading space so `data-class="..."` is not read as
    // `class="..."` -- the attribute name has to start a token (rv-a S2-1).
    while let Some(i) = rest.find(" class=\"") {
        let after = &rest[i + " class=\"".len()..];
        let end = after.find('"').unwrap_or(after.len());
        for token in after[..end].split_whitespace() {
            if token.starts_with("hk-") || token.starts_with("hi-") {
                out.insert(token.to_string());
            }
        }
        rest = &after[end..];
    }
    out
}

/// One rendered surface against the row. `surface` names the component in
/// the failure; `must` are the classes it has to carry for the sheet rules
/// to have an emitter.
fn check(
    html: &str,
    surface: &str,
    must: &[&str],
    emitted: &BTreeSet<&str>,
    allow: &BTreeSet<&str>,
) {
    let classes = hk_classes(html);
    // Checked on class tokens, not on the whole markup: a text node that
    // says `hi-there` is not a class (rv-a G).
    let legacy: Vec<&String> = classes.iter().filter(|c| c.starts_with("hi-")).collect();
    assert!(
        legacy.is_empty(),
        "{surface} still emits a legacy `hi-` class: {legacy:?}"
    );
    let unlisted: Vec<&String> = classes
        .iter()
        .filter(|c| !emitted.contains(c.as_str()) && !allow.contains(c.as_str()))
        .collect();
    assert!(
        unlisted.is_empty(),
        "{surface} renders classes the row does not list: {unlisted:?}"
    );
    for m in must {
        assert!(
            classes.contains(*m),
            "{surface} does not render `{m}` -- the sheet rule for it has lost its emitter again"
        );
    }
}

/// The third leg: what the COMPONENT actually renders. The two-directional
/// leg compares a hand-copied `emitted` list against the sheet, and the
/// generated-enum leg compares it against `MenuClass` -- so a change to
/// `menu.rs` itself touches neither. Reverting #1915 byte-for-byte left every
/// gate green (rv-a K13, rv-c R1). This leg closes that. It renders three
/// surfaces -- `SubMenu` collapsed and expanded, and a `Menu` holding one
/// `MenuItem` with an icon and with glow -- and checks every `hk-` and legacy
/// `hi-` class token found inside their `class="..."` attributes against the
/// row. It does NOT render `MenuActionItem`, `MenuGroup`, the popover mode or
/// the compact/collapsed variants; their classes are in the row but have no
/// render coverage here.
///
/// MUT: revert-1915 -- putting `hi-menu-submenu-title` back in `menu.rs`
/// reddens the open and closed renders (the styled title is missing).
/// MUT: menu-item-branches -- `hi-` on any of `MenuItem`'s four literal class
/// strings reds the `Menu` surface, but only while the fixture keeps its icon
/// and glow set.

#[test]
fn menu_subtree_renders_the_classes_the_row_lists() {
    let row = pairs()
        .into_iter()
        .find(|p| p.component == "menu")
        .expect("menu row");
    let emitted: BTreeSet<&str> = row.emitted.iter().copied().collect();
    let allow: BTreeSet<&str> = row.whitelist.iter().map(|(n, _)| *n).collect();

    // SubMenu, both states: the title band #1915 moved onto the enum.
    for expanded in [false, true] {
        let html = SubMenu(SubMenuProps {
            title: "T".to_string(),
            default_expanded: expanded,
            ..Default::default()
        })
        .render_to_html();
        check(
            &html,
            &format!("SubMenu (expanded={expanded})"),
            &[
                "hk-menu-submenu-title",
                "hk-menu-submenu-title-inner",
                "hk-menu-item-content",
                "hk-menu-item-wrapper",
                "hk-menu-item-arrow",
                // MUT: glow-blur-emitted -- `SubMenu`'s Glow is the one that sets
                // `GlowBlur::Medium`; pinning it here is what keeps the
                // `EMITTED_ELSEWHERE_UNPAINTED` row for `-medium` honest.
                "hk-glow-blur-medium",
            ],
            &emitted,
            &allow,
        );
        assert_eq!(
            hk_classes(&html).contains("hk-menu-submenu-arrow-open"),
            expanded,
            "hk-menu-submenu-arrow-open must track the expanded state"
        );
    }

    // Menu and MenuItem: the sibling surfaces that still carry literal class
    // strings (the `hk-menu-item-*` names). They share the sheet, so they
    // share the row.
    let html = Menu(MenuProps {
        default_active: String::new(),
        inline: true,
        mode: MenuMode::Vertical,
        compact: false,
        class: String::new(),
        children: rsx! {
            // `icon` and `glow` are not decoration here: `hk-menu-item-icon`
            // only renders when there is an icon, and `hk-menu-item-wrapper`
            // only when the item glows, so keeping both branches live is what
            // lets this leg see all four of `MenuItem`'s literal class strings
            // (rv-a S1: without this the fixture covered 2 of 4).
            // MUT: menu-item-branches -- see the fn doc.
            MenuItem {
                item_key: "a".to_string(),
                icon: Some(rsx! { span { "i" } }),
                glow: true,
                ..Default::default()
            }
        },
        ..Default::default()
    })
    .render_to_html();
    check(
        &html,
        "Menu + MenuItem",
        &[
            "hk-menu",
            "hk-menu-item",
            "hk-menu-item-inner",
            "hk-menu-item-content",
            // The two conditional branches: `-icon` renders only with an
            // icon, `-wrapper` only when the item glows (rv-a S1: without
            // them this leg saw 2 of the 4).
            // MUT: menu-item-branches -- see the fixture above.
            "hk-menu-item-icon",
            "hk-menu-item-wrapper",
            // MUT: glow-blur-emitted -- deleting the emission in glow.rs reds
            // here, which is what keeps the EMITTED_ELSEWHERE_UNPAINTED row honest.
            "hk-glow-blur-light",
        ],
        &emitted,
        &allow,
    );
}

/// The rendered leg for the three legacy rows that have a palette enum:
/// `arrow`, `cascader`, `transfer`. Their `emitted` lists are hand copies of
/// the enum; without this leg, dropping a class emission in the component is
/// only caught if the enum moves too.
///
/// Coverage: every class the fixtures below render -- arrow 8/8, cascader 10
/// of 18, transfer 17/17. Cascader's dropdown half (`open`, `dropdown`,
/// `menu`, `menu-list`, `menu-item`, `menu-item-arrow`, `menu-item-selected`,
/// `menu-item-disabled`) is NOT rendered and is unreachable from SSR: `is_open`
/// is an internal signal that starts false and `CascaderProps` exposes no way
/// to open it.
///
/// MUT: legacy-render-leg -- dropping an emission a fixture renders reds here
/// naming the class the sheet rule lost its emitter for.
#[test]
fn legacy_rows_render_the_classes_the_row_lists() {
    let row = |component: &str| {
        pairs()
            .into_iter()
            .find(|p| p.component == component)
            .expect("row")
    };
    let check_row = |component: &str, html: &str, surface: &str, must: &[&str]| {
        let r = row(component);
        let emitted: BTreeSet<&str> = r.emitted.iter().copied().collect();
        let allow: BTreeSet<&str> = r.whitelist.iter().map(|(n, _)| *n).collect();
        check(html, surface, must, &emitted, &allow);
    };

    // arrow: each direction, and only the sizes that have a class (24 has none).
    for (direction, size, dir_class, size_class) in [
        (
            ArrowDirection::Right,
            16u32,
            "hk-arrow-right",
            Some("hk-arrow-16"),
        ),
        (
            ArrowDirection::Down,
            14,
            "hk-arrow-down",
            Some("hk-arrow-14"),
        ),
        (
            ArrowDirection::Left,
            20,
            "hk-arrow-left",
            Some("hk-arrow-20"),
        ),
        (ArrowDirection::Up, 24, "hk-arrow-up", None),
    ] {
        let html = Arrow(ArrowProps {
            direction,
            size,
            class: String::new(),
        })
        .render_to_html();
        let mut must = vec!["hk-arrow", dir_class, "hk-icon"];
        if let Some(c) = size_class {
            must.push(c);
        }
        check_row(
            "arrow",
            &html,
            &format!("Arrow ({direction:?}, {size})"),
            &must,
        );
    }

    let option = CascaderOption {
        label: "A".to_string(),
        value: "a".to_string(),
        children: None,
        disabled: false,
    };
    let html = Cascader(CascaderProps {
        options: vec![option.clone()],
        allow_clear: true,
        value: Some(vec!["a".to_string()]),
        ..Default::default()
    })
    .render_to_html();
    check_row(
        "cascader",
        &html,
        "Cascader (md, with a value)",
        &[
            "hk-cascader-wrapper",
            "hk-cascader",
            "hk-cascader-md",
            "hk-cascader-display",
            "hk-cascader-text",
            "hk-cascader-arrow",
            "hk-cascader-clear",
            "hk-icon",
        ],
    );
    let html = Cascader(CascaderProps {
        options: vec![option.clone()],
        size: CascaderSize::Lg,
        disabled: true,
        ..Default::default()
    })
    .render_to_html();
    check_row(
        "cascader",
        &html,
        "Cascader (lg, disabled)",
        &["hk-cascader-lg", "hk-cascader-disabled"],
    );
    let html = Cascader(CascaderProps {
        options: vec![option.clone()],
        size: CascaderSize::Sm,
        ..Default::default()
    })
    .render_to_html();
    check_row("cascader", &html, "Cascader (sm)", &["hk-cascader-sm"]);

    let html = Transfer(TransferProps {
        data: vec![TransferItem {
            item_key: "k".to_string(),
            label: "L".to_string(),
            disabled: false,
        }],
        ..Default::default()
    })
    .render_to_html();
    check_row(
        "transfer",
        &html,
        "Transfer",
        &[
            "hk-transfer",
            "hk-transfer-item-checkbox",
            "hk-transfer-item-label",
            "hk-transfer-operation",
            "hk-transfer-operations",
            "hk-transfer-panel",
            "hk-transfer-panel-checkbox",
            "hk-transfer-panel-count",
            "hk-transfer-panel-empty",
            "hk-transfer-panel-header",
            "hk-transfer-panel-item",
            "hk-transfer-panel-list",
            "hk-transfer-panel-title",
            "hk-icon",
        ],
    );
    // The four classes that need a prop: search, a selected row, a disabled row.
    let html = Transfer(TransferProps {
        data: vec![
            TransferItem {
                item_key: "k".to_string(),
                label: "L".to_string(),
                disabled: false,
            },
            TransferItem {
                item_key: "d".to_string(),
                label: "D".to_string(),
                disabled: true,
            },
        ],
        source_selected_keys: vec!["k".to_string()],
        show_search: true,
        ..Default::default()
    })
    .render_to_html();
    check_row(
        "transfer",
        &html,
        "Transfer (search, selected, disabled)",
        &[
            "hk-transfer-panel-search",
            "hk-transfer-panel-input",
            "hk-transfer-panel-item-selected",
            "hk-transfer-panel-item-disabled",
        ],
    );
}

/// The rendered leg for the tabs row, in two surfaces. `TabPane` reads the
/// active key from the context `Tabs` provides AT CONSTRUCTION TIME
/// (`#[component]` runs its body when the VNode is built), so a `TabPane`
/// built outside a provider panics before `Tabs` ever provides it -- hence
/// the container is rendered with an empty child and the pane against a
/// provider of its own.
///
/// MUT: tabs-render-leg -- dropping a class emission in `tabs.rs` reds here
/// naming the surface and the class.
#[test]
fn tabs_rows_render_the_classes_the_row_lists() {
    let row = pairs()
        .into_iter()
        .find(|p| p.component == "tabs")
        .expect("tabs row");
    let emitted: BTreeSet<&str> = row.emitted.iter().copied().collect();
    let allow: BTreeSet<&str> = row.whitelist.iter().map(|(n, _)| *n).collect();

    for (pos, pos_class) in [
        (TabPosition::Top, "hk-tabs-top"),
        (TabPosition::Right, "hk-tabs-right"),
        (TabPosition::Bottom, "hk-tabs-bottom"),
        (TabPosition::Left, "hk-tabs-left"),
    ] {
        let html = Tabs(TabsProps {
            default_active: String::new(),
            tab_position: pos,
            animated: true,
            class: String::new(),
            children: VNode::empty(),
            on_change: None,
        })
        .render_to_html();
        check(
            &html,
            &format!("Tabs ({pos:?})"),
            &[
                "hk-tabs",
                pos_class,
                "hk-tabs-nav",
                "hk-tabs-nav-list",
                "hk-tabs-ink-bar",
                "hk-tabs-content",
                "hk-tabs-animated",
            ],
            &emitted,
            &allow,
        );
    }

    // `TabPane` needs the signal `Tabs` provides; it is read at construction.
    provide_context(Signal::new("a".to_string()));
    let html = TabPane(TabPaneProps {
        item_key: "a".to_string(),
        tab: "A".to_string(),
        disabled: false,
        icon: None,
        children: rsx! { span { "body" } },
        class: String::new(),
    })
    .render_to_html();
    check(
        &html,
        "TabPane (active)",
        &[
            "hk-tab",
            "hk-tab-active",
            "hk-tabs-tab-label",
            "hk-tab-panel",
            "hk-tab-panel-active",
        ],
        &emitted,
        &allow,
    );
    // The state hint is a split, not just a pair of names: the active pane
    // must not carry the inactive class and vice versa (MUT: tabs-state-split).
    assert!(!hk_classes(&html).contains("hk-tab-panel-inactive"));
    let html = TabPane(TabPaneProps {
        item_key: "b".to_string(),
        tab: "B".to_string(),
        disabled: true,
        icon: Some(rsx! { span { "i" } }),
        children: rsx! { span { "body" } },
        class: String::new(),
    })
    .render_to_html();
    check(
        &html,
        "TabPane (inactive, disabled, with icon)",
        &[
            "hk-tab",
            "hk-tab-disabled",
            "hk-tabs-tab-icon",
            "hk-tabs-tab-label",
            "hk-tab-panel",
            "hk-tab-panel-inactive",
        ],
        &emitted,
        &allow,
    );
    assert!(!hk_classes(&html).contains("hk-tab-panel-active"));
}

/// Every `hk-<name>` run in `text`, cut at the first byte outside
/// `[a-z0-9-]` -- `div.hk-tab[role="tab"]` yields `hk-tab`, not `hk-tab[role`.
fn hk_tokens_in_prose(text: &str) -> BTreeSet<String> {
    let bytes = text.as_bytes();
    let mut out = BTreeSet::new();
    let mut i = 0;
    while let Some(at) = text[i..].find("hk-") {
        let start = i + at;
        let mut end = start + 3;
        while end < bytes.len()
            && (bytes[end].is_ascii_lowercase()
                || bytes[end].is_ascii_digit()
                || bytes[end] == b'-')
        {
            end += 1;
        }
        if end > start + 3 {
            out.insert(text[start..end].to_string());
        }
        i = end;
    }
    out
}

/// The fourth leg for the tabs pages: the class names the PROSE spells,
/// against the row. `docs/<locale>/components/tabs-rust.md` carries no live
/// fence -- a `TabPane` built outside a rendering `Tabs` panics at
/// construction, so `docs_fences.py check-rust` has nothing to wrap -- and
/// every class name the page spelled was unchecked against the component.
/// The page described the pane as `div.hk-tabs-tab` / `div.hk-tabs-tabpane`
/// with `hk-tabpane-active` / `hk-tabpane-inactive`: the enum VARIANT names
/// (`TabsTab`, `TabsTabpane`, `TabpaneActive`) read as classes, while the arms
/// spell `tab` / `tab-panel` / `tab-panel-active` -- the spelling
/// `tabs_rows_render_the_classes_the_row_lists` pins on the DOM. Measured on
/// `origin/master`: `git log -S'hk-tabs-tabpane' -- ':!docs'` is empty, so no
/// component ever emitted the documented names. On this branch the only hit
/// of that command is this comment itself.
///
/// Every `hk-` token on each page has to be a class the tabs row emits: a
/// page may not present a sheet-only name (`hk-tabs-header`) as something the
/// component renders. The four pane names are required on every page -- they
/// are the component's contract and are not translated.
///
/// MUT: tabs-docs-classes -- putting `hk-tabs-tabpane` back on any one PAGE
/// reds this naming that page (the same token in this comment is prose: the
/// leg reads only the nine pages, not the test source); pointing the walk at
/// a directory without the nine `components/tabs-rust.md` pages reds the
/// page-count assert.
#[test]
fn tabs_docs_pages_spell_classes_the_row_emits() {
    let row = pairs()
        .into_iter()
        .find(|p| p.component == "tabs")
        .expect("tabs row");
    let emitted: BTreeSet<&str> = row.emitted.iter().copied().collect();

    let docs = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../docs");
    let mut pages: Vec<std::path::PathBuf> = std::fs::read_dir(&docs)
        .unwrap_or_else(|e| panic!("read {}: {e}", docs.display()))
        .flatten()
        .map(|e| e.path().join("components/tabs-rust.md"))
        .filter(|p| p.is_file())
        .collect();
    pages.sort();
    assert!(
        pages.len() >= 9,
        "expected the nine locale pages under {}, found {}: {:?}",
        docs.display(),
        pages.len(),
        pages
    );

    let pane_names = [
        "hk-tab",
        "hk-tab-panel",
        "hk-tab-panel-active",
        "hk-tab-panel-inactive",
    ];
    let mut pages_with_pane_names = 0;
    for page in &pages {
        let text = std::fs::read_to_string(page)
            .unwrap_or_else(|e| panic!("read {}: {e}", page.display()));
        let spelled = hk_tokens_in_prose(&text);
        let unknown: Vec<&String> = spelled
            .iter()
            .filter(|c| !emitted.contains(c.as_str()))
            .collect();
        assert!(
            unknown.is_empty(),
            "{} spells classes the tabs row does not emit: {unknown:?} -- the page documents a DOM the component does not render (or the row lost an emission)",
            page.display()
        );
        if pane_names.iter().all(|n| spelled.contains(*n)) {
            pages_with_pane_names += 1;
        }
    }
    assert_eq!(
        pages_with_pane_names,
        pages.len(),
        "every locale page documents the four pane names; {} of {} do",
        pages_with_pane_names,
        pages.len()
    );
}

/// The rendered leg for the container row: the same three-leg story the tabs
/// and legacy rows get. It is the ONLY leg that sees `container.rs` itself:
/// the enum half just reconciles the hand-written `emitted` list against the
/// palette source, so a dropped emission slips through it, and the
/// two-directional leg compares that same list against the sheet. The
/// size→arm mapping lives in the component alone -- this leg renders it.
///
/// The retired `hk-container-rtl` literal is pinned NEGATIVELY (the
/// `hk-divider-rtl` shape): the centred render must not carry it, and the
/// default render must not either. A negative pin is the only honest one for a
/// class nobody paints -- an emitted-but-unstyled name has no rule to drift
/// against, which is exactly why it was retired.
///
/// MUT: container-render-leg -- dropping `add(ContainerClass::Container)` or
/// changing a `ContainerSize` arm reds here naming the surface; restoring the
/// `add_raw("hk-container-rtl")` emission reds the row's unlisted-class check
/// first (the leg above names the surface); the negative asserts in the test
/// are the shadow defence for the day a row lists the name again.
#[test]
fn container_rows_render_the_classes_the_row_lists() {
    let row = pairs()
        .into_iter()
        .find(|p| p.component == "container")
        .expect("container row");
    let emitted: BTreeSet<&str> = row.emitted.iter().copied().collect();
    let allow: BTreeSet<&str> = row.whitelist.iter().map(|(n, _)| *n).collect();

    for (size, size_class) in [
        (ContainerSize::Small, "hk-container-sm"),
        (ContainerSize::Medium, "hk-container-md"),
        (ContainerSize::Large, "hk-container-lg"),
        (ContainerSize::Xl, "hk-container-xl"),
    ] {
        let html = Container(ContainerProps {
            size,
            ..Default::default()
        })
        .render_to_html();
        check(
            &html,
            &format!("Container ({size:?})"),
            &["hk-container", size_class],
            &emitted,
            &allow,
        );
        // The size arm is a split, not just a name: exactly one rung renders,
        // and the centred arm never comes along for free (rv-c S2-2).
        let classes = hk_classes(&html);
        let rungs: Vec<&str> = [
            "hk-container-sm",
            "hk-container-md",
            "hk-container-lg",
            "hk-container-xl",
        ]
        .into_iter()
        .filter(|rung| classes.contains(*rung))
        .collect();
        assert_eq!(
            rungs,
            vec![size_class],
            "exactly one size rung may render for {size:?}: {html}"
        );
        assert!(
            !classes.contains("hk-container-centered"),
            "Container without `center` must not carry the centred arm: {html}"
        );
    }

    // The `Centered` arm (the enum arm with no rule of its own) still renders
    // its class, and no render carries the retired literal any more -- so this
    // render is ALSO the negative pin for it.
    let html = Container(ContainerProps {
        center: true,
        ..Default::default()
    })
    .render_to_html();
    check(
        &html,
        "Container (centered)",
        &["hk-container", "hk-container-centered"],
        &emitted,
        &allow,
    );
    // MUT: container-rtl-retired -- restoring the emission is caught one layer
    // earlier (the row's `check()` unlisted-class arm); this pin is the shadow
    // defence if a row ever lists the name again.
    assert!(
        !hk_classes(&html).contains("hk-container-rtl"),
        "a centred Container must not carry the retired rtl literal: {html}"
    );
    // The default render must not carry it either.
    let html = Container(ContainerProps::default()).render_to_html();
    assert!(
        !hk_classes(&html).contains("hk-container-rtl"),
        "a default Container must not carry the retired rtl literal: {html}"
    );
}

/// The container row's two `DECLARED_NOT_PAINTED` reasons used to lean on a
/// fact this test could check: `ContainerComponent`'s inline
/// `StyledComponent::styles()` string was a SECOND `.hk-container*` set whose
/// values DIFFER from the sheet's, registered by nobody. That string -- and the
/// marker struct it hung off -- is gone, so the reasons now rest on the plain
/// fact that NO source in the crate carries those two names' rules at all.
/// This leg pins exactly that: the impl is absent, and neither the file nor the
/// rest of the crate re-introduces the value set behind the sheet's back.
///
/// The needle is the impl HEADER, not the struct name: `ContainerComponent` is
/// still spelled in this file's own doc comments, so a bare name search would
/// be satisfied by prose.
///
/// MUT: container-inline-retired -- restoring
/// `impl StyledComponent for ContainerComponent` (with or without a registration
/// site) reds the first assert, because the second `.hk-container-md` /
/// `-centered` value set would be back and the row's excuses would have to name
/// it again; re-adding the `register` call alone no longer has anything to
/// register.
#[test]
fn container_inline_styles_are_registered_by_nobody() {
    let src = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("src");
    // Identifier-BOUNDARY match: `TransitionContainerComponent::register`
    // contains this needle as a substring, and a bare `contains` reds on it
    // (measured -- it did).
    fn registers(text: &str, needle: &str) -> bool {
        text.match_indices(needle).any(|(at, _)| {
            !text[..at]
                .chars()
                .next_back()
                .is_some_and(|c| c.is_alphanumeric() || c == '_')
        })
    }
    // The impl is gone: no file may spell the header, and nothing may register
    // the marker. Both halves read COMMENT-STRIPPED text, so the retirement
    // note in `container.rs` (which quotes the header) cannot satisfy them.
    let retired = "impl StyledComponent for ContainerComponent";
    let retired_qualified = "impl crate::styled::StyledComponent for ContainerComponent";
    let mut holders: Vec<String> = Vec::new();
    let mut registrations: Vec<String> = Vec::new();
    for file in walk_rs(&src) {
        let raw = std::fs::read_to_string(&file)
            .unwrap_or_else(|e| panic!("read {}: {e}", file.display()));
        let live = strip_rust_comments(&raw);
        if live.contains(retired) || live.contains(retired_qualified) {
            holders.push(file.display().to_string());
        }
        if registers(&live, "ContainerComponent::register") {
            registrations.push(file.display().to_string());
        }
    }
    assert!(
        holders.is_empty(),
        "`ContainerComponent`'s `StyledComponent` impl is back in {holders:?}: its second, different `.hk-container*` value set would shadow the sheet again, so `hk-container-md` / `hk-container-centered` must leave DECLARED_NOT_PAINTED"
    );
    assert!(
        registrations.is_empty(),
        "`ContainerComponent` is registered now ({registrations:?}), but the impl this test retired is gone -- a registration has nothing to carry"
    );

    // The container really owns no stylesheet: no `scss!` site names it and
    // the sheet the row pairs against is the ONLY `.hk-container*` rule set.
    let live_src: Vec<String> = walk_rs(&src)
        .into_iter()
        .map(|file| {
            strip_rust_comments(
                &std::fs::read_to_string(&file)
                    .unwrap_or_else(|e| panic!("read {}: {e}", file.display())),
            )
        })
        .collect();
    for class in ["hk-container-md", "hk-container-centered"] {
        assert!(
            !live_src.iter().any(|text| text.contains(class)),
            "`{class}` is named by a live line in `src/**` again -- the container row's reason says the paint is the inline `style` attribute alone, so drop the excuse"
        );
    }
}

#[test]
fn sheet_atom_scanner_handles_nesting_and_descendants() {
    // Positive control: the scanner must see atoms through SCSS nesting,
    // descendant selectors and selector lists.
    let atoms = sheet_atoms(
        ".hk-a {\n  &:hover { color: red; }\n  .hk-b { .hk-c {} }\n}\n.d-hk-x { color: blue; }\n",
    );
    assert_eq!(
        atoms,
        BTreeSet::from(["hk-a".into(), "hk-b".into(), "hk-c".into()]),
        "scanner missed atoms or matched non-selector `.hk-` text (`.d-hk-x`)"
    );

    // Negative control: without the leading dot nothing is collected
    // (values like `var(--hk-x)` must not pollute the atom set).
    assert!(sheet_atoms("color: var(--hk-x); /* hk-y */").is_empty());

    // This guard READS comments. The fixture above discriminates nothing
    // (`hk-y` has no leading dot, so Strip and Scan agree); a DOTTED class
    // inside a comment is what only Scan sees -- and that is the whole reason
    // a commented-out `.hk-x` surfaces as a finding.
    // MUT: correspondence-scan-comments -- making `sheet_atoms` strip
    // comments reds this assertion by name (rvlexa M8 / rvlexb M4 survived
    // on the old fixture).
    assert_eq!(
        sheet_atoms("/* was: .hk-ghost */\n.hk-a {}"),
        BTreeSet::from(["hk-ghost".into(), "hk-a".into()]),
        "a commented-out class must be read, not stripped",
    );

    // SCSS parent minting: `&-suffix` compiles to `parent + suffix`.
    let atoms = sheet_atoms(".hk-a {\n  &--on { color: red; }\n}\n");
    assert_eq!(
        atoms,
        BTreeSet::from(["hk-a".into(), "hk-a--on".into()]),
        "scanner missed an `&`-minted atom"
    );
    // `&` followed by a pseudo-class mints nothing; a parentless `&`
    // (no enclosing block) mints nothing either.
    assert_eq!(
        sheet_atoms(".hk-a {\n  &:hover { color: red; }\n}\n&--orphan {}\n"),
        BTreeSet::from(["hk-a".into()]),
        "scanner minted from a pseudo-class or a parentless &"
    );
}

// comment-gate-ok: one-directional scope measured by rv-b3b-a M9 -- a
// class kept in source but wrapped in @if false reds this leg while
// leg-1 stays green -- measured, not style.
// MUT: pilot-leg-one-directional -- emitted must be a subset of the
// generated superset; unrendered branches and stripped comments red here
// (rv-b3b-a M9/M11, rv-b3b-b M3a/M4).
// B3 pilot leg (one-directional by design, rv-b3b-a M9): every
// non-whitelisted emitted class must appear in the GENERATED enum of the
// sheet that styles it. The generated side is a superset (see the file
// header), so this leg catches classes the compiled sheet no longer
// carries (unrendered branches, emptied rule bodies) -- the reverse
// direction stays with leg-1's source-level scan.
//
// comment-gate-ok: rollout limits measured in this lane by rv-b3b-b/c --
// Panel pulls 24 foreign partial classes into ALL (39 total), HkModal has
// exactly two `--`/`-` folding pairs, HkProtocolModal has zero selectors
// and hard-errors -- measured, not style.
// MUT: pilot-rollout-constraints -- @use views, folding pairs and
// zero-selector sheets are measured bounds (rv-b3b-b/c), not style.
// Rollout constraints for future families (rv-b3b-b/c): sheets with
// `@use` pull partial classes into the enum (Panel: 39 variants, most
// foreign) -- keep exact-set assertions off those; variant folding
// collapses `--`/`-` suffix pairs (HkModal has two such pairs) -- expect
// false reds on exact-set legs there; zero-selector sheets
// (HkProtocolModal) are a hard compile error -- exclude them. The
// family pin below keeps a deleted Pair from silencing both legs.
// MUT: pilot-family-coverage -- deleting a Pair or emptying pairs() reds
// every leg that calls this helper (measured rv-b3b-a M12/M13, rvs3b2
// M1/M13/M13b).
/// Family pin shared by both pilot-adjacent legs: a deleted Pair or an
/// emptied pairs() never reds only one leg -- with this helper both legs
/// fail loudly (rv-b3b-a M12/M13 measured: before the hoist, a per-leg
/// run of the generated-enum leg stayed silently green on M12).
fn assert_pilot_families_present() {
    let families: std::collections::BTreeSet<&'static str> =
        pairs().iter().map(|p| p.component).collect();
    for expected in [
        "filter_bar",
        "filter_chip",
        "filter_panel",
        "filter_trigger",
        // The legacy menu row is pinned here too: without it, deleting the
        // whole Pair (and its `MENU_SHEET`) left both legs green (rv-b T9b).
        "menu",
        "cascader",
        "transfer",
        "arrow",
        "glow",
        "sidebar",
        "tabs",
        "container",
    ] {
        assert!(
            families.contains(expected),
            "pilot family `{expected}` vanished from pairs() -- the guard went blind",
        );
    }
}
#[test]
fn generated_enums_see_every_emitted_class() {
    assert_pilot_families_present();
    for pair in pairs() {
        let generated: BTreeSet<String> = match pair.component {
            "filter_bar" => FilterBarSheet::ALL
                .iter()
                .map(|v| v.as_str().to_string())
                .collect(),
            "filter_chip" => FilterChipSheet::ALL
                .iter()
                .map(|v| v.as_str().to_string())
                .collect(),
            "filter_panel" => FilterPanelSheet::ALL
                .iter()
                .map(|v| v.as_str().to_string())
                .collect(),
            "filter_trigger" => FilterTriggerSheet::ALL
                .iter()
                .map(|v| v.as_str().to_string())
                .collect(),
            // `menu` has a HAND-WRITTEN enum, so there is no generated one to
            // cross-check -- but the hand-written one is still readable from
            // source (`palette_enum_suffixes`), and the emitted list is a
            // hand COPY of it. This half reconciles the copy against the enum
            // in one direction; the other half follows the loop below.
            "menu" => palette_enum_suffixes("MenuClass")
                .into_iter()
                .map(|s| format!("hk-{s}"))
                .collect(),
            "cascader" => palette_enum_suffixes("CascaderClass")
                .into_iter()
                .map(|s| format!("hk-{s}"))
                .collect(),
            "transfer" => palette_enum_suffixes("TransferClass")
                .into_iter()
                .map(|s| format!("hk-{s}"))
                .collect(),
            "arrow" => palette_enum_suffixes("ArrowClass")
                .into_iter()
                .map(|s| format!("hk-{s}"))
                .collect(),
            "glow" => palette_enum_suffixes("GlowClass")
                .into_iter()
                .map(|s| format!("hk-{s}"))
                .collect(),
            "sidebar" => palette_enum_suffixes("SidebarClass")
                .into_iter()
                .map(|s| format!("hk-{s}"))
                .collect(),
            "tabs" => palette_enum_suffixes("TabsClass")
                .into_iter()
                .map(|s| format!("hk-{s}"))
                .collect(),
            "container" => palette_enum_suffixes("ContainerClass")
                .into_iter()
                .map(|s| format!("hk-{s}"))
                .collect(),
            other => panic!("unmapped family: {other}"),
        };
        for emitted in &pair.emitted {
            let whitelisted = pair.whitelist.iter().any(|(w, _)| w == emitted);
            if whitelisted {
                continue;
            }
            assert!(
                generated.contains(*emitted),
                "{}: emitted class `{}` is missing from the generated enum ({:?}) -- the compiled sheet does not carry it",
                pair.component,
                emitted,
                generated,
            );
        }
        // The other half (rv-a K4a, rv-b K4a): a new arm nobody lists is a class
        // the enum can emit but the row never names. The half above only checks
        // emitted within enum, which a new arm cannot break.
        // MUT: menu-arm-unlisted -- add `MenuClass::MenuProbeNew => "menu-probe-new"`
        // and leave `emitted` alone: this reds naming `hk-menu-probe-new`. The
        // filter rows are skipped here on purpose: their generated enums come
        // from SHARED sheets, so many of their atoms are emitted by other
        // components and are not these rows' to list. `glow` is skipped because
        // six of its arms are dormant (nothing constructs them): the rest of the
        // rows list every arm they have.
        // MUT: unlisted-arms-widened -- a new SidebarClass arm with no emitted
        // entry reds here; before this, only the menu row ran this half.
        if pair.component.starts_with("filter_") || pair.component == "glow" {
            continue;
        }
        let allow: BTreeSet<String> = pair
            .whitelist
            .iter()
            .map(|(n, _)| (*n).to_string())
            .collect();
        let unlisted_arms: Vec<&String> = generated
            .iter()
            .filter(|g| !pair.emitted.contains(&g.as_str()) && !allow.contains(*g))
            .collect();
        assert!(
            unlisted_arms.is_empty(),
            "{}: enum arms the row neither emits nor whitelists: {:?} -- add them to `emitted` (and give them a rule), or whitelist with a reason",
            pair.component,
            unlisted_arms,
        );
    }
}

// ── Palette enum ↔ sheet, for the families the pilot legs do not cover ─────
//
// The `pairs()` legs above carry a HAND-WRITTEN `emitted` list between the
// palette enum and the sheet, because the third leg needs the list to
// cross-check the component's render output. The legacy families that are
// not among the four pilots have no such list, and the 2026-12 census
// (goal round, `palette *Class` vs same-named sheet) found 8 live pairs whose
// enum and sheet sets are EQUAL today and pinned nowhere: a variant added to
// the enum, or a selector renamed in the sheet, would recreate the Sort
// family's unstyled-from-genesis shape with every existing test green.
//
// `BreadcrumbClass` is the ninth: it had 34 arms against 33 sheet atoms --
// `breadcrumb-current` had no rule at all -- and the component emitted that
// name as a literal, so the arm had no reader. The span now gets the rule and
// the enum arm is the emitter. MUT: breadcrumb-current-rule -- deleting the
// rule reds the BreadcrumbClass pair; a renamed selector in the sheet reds it
// too.
//
// The enum side is read from the palette SOURCE (`as_suffix` match arms), not
// hand-copied: the hand-written enums expose no `ALL`, and a list copied
// here would be a third copy to drift.

/// One live family: `(palette enum name, sheet path under src/styles)`.
const PALETTE_SHEET_PAIRS: &[(&str, &str)] = &[
    ("ArrowClass", "components/arrow.scss"),
    ("BreadcrumbClass", "components/breadcrumb.scss"),
    ("CarouselClass", "vue-mirror/components/HkCarousel.scss"),
    ("CascaderClass", "components/cascader.scss"),
    ("DragLayerClass", "vue-mirror/components/HkDragLayer.scss"),
    ("SectionClass", "components/section.scss"),
    ("TransferClass", "components/transfer.scss"),
    ("UserGuideClass", "vue-mirror/components/HkUserGuide.scss"),
    (
        "ZoomControlsClass",
        "vue-mirror/components/HkZoomControls.scss",
    ),
];

/// The `as_suffix` literals in one `impl UtilityClass` body.
///
/// Deliberately NOT line-based: rustfmt wraps an arm whose single line would
/// exceed 100 columns into
///
/// ```ignore
///     Variant => {
///         "suffix"
///     }
/// ```
///
/// so a `split_once("=> ")`-per-line reader silently DROPS that suffix. In the
/// real tree that made the pin green on a genuine added variant (the drift it
/// exists to catch) and red on a correct one -- measured by rvpsca, whose
/// wrapped-arm case is pinned below.
///
/// The scan is: find `=>`, skip whitespace / `{`, then read the first
/// double-quoted literal with backslash escapes honoured. Anything else after
/// the arrow is not a suffix arm.
///
/// MUT: suffix-parser-line-based -- reverting to a per-line `=> "…"` read reds
/// the wrapped-arm case below.
fn suffixes_in_impl_body(body: &str) -> BTreeSet<String> {
    let bytes = body.as_bytes();
    let mut out = BTreeSet::new();
    let mut i = 0;
    while i + 1 < bytes.len() {
        if bytes[i] != b'=' || bytes[i + 1] != b'>' {
            i += 1;
            continue;
        }
        let mut j = i + 2;
        // skip whitespace and a wrapping `{`
        while j < bytes.len() && (bytes[j].is_ascii_whitespace() || bytes[j] == b'{') {
            j += 1;
        }
        if j < bytes.len() && bytes[j] == b'"' {
            // collect RAW bytes, decode once: a per-byte `as char` would split
            // a UTF-8 suffix into Latin-1 mojibake ("café" -> "cafÃ©"). No
            // palette suffix is non-ASCII today, but the sibling walker
            // (`walk_classes_accepts_non_ascii_leading_class_names`) treats such
            // names as first-class, so a future one must read correctly.
            let mut raw: Vec<u8> = Vec::new();
            let mut k = j + 1;
            while k < bytes.len() {
                match bytes[k] {
                    b'\\' if k + 1 < bytes.len() => {
                        raw.push(bytes[k + 1]);
                        k += 2;
                    }
                    b'"' => break,
                    b => {
                        raw.push(b);
                        k += 1;
                    }
                }
            }
            out.insert(String::from_utf8_lossy(&raw).into_owned());
            i = k;
            continue;
        }
        i += 2;
    }
    out
}

/// Every `hk-` class the palette can produce, across all `impl UtilityClass`
/// blocks -- the existence check behind `DECLARED_NOT_PAINTED`.
fn all_palette_arms() -> BTreeSet<String> {
    let crate_root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let palette_classes = crate_root.join("../palette/src/classes");
    let mut out = BTreeSet::new();
    for entry in walk_rs(&palette_classes) {
        let text = std::fs::read_to_string(&entry)
            .unwrap_or_else(|e| panic!("read {}: {e}", entry.display()));
        for line in text.lines() {
            let Some(at) = line.find("=> \"") else {
                continue;
            };
            let rest = &line[at + 4..];
            let Some(end) = rest.find('"') else { continue };
            let suffix = &rest[..end];
            if !suffix.is_empty()
                && suffix
                    .chars()
                    .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
            {
                out.insert(format!("hk-{suffix}"));
            }
        }
    }
    assert!(!out.is_empty(), "palette yielded no arms");
    out
}

/// Every `as_suffix` suffix of `enum`'s `impl UtilityClass` block, read from
/// the palette source on disk.
fn palette_enum_suffixes(enum_name: &str) -> BTreeSet<String> {
    let crate_root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    let palette_classes = crate_root.join("../palette/src/classes");
    let head = format!("impl UtilityClass for {enum_name} {{");
    for entry in walk_rs(&palette_classes) {
        let text = std::fs::read_to_string(&entry)
            .unwrap_or_else(|e| panic!("read {}: {e}", entry.display()));
        let Some(i) = text.find(&head) else { continue };
        let rest = &text[i + head.len()..];
        let end = rest.find("\n}").unwrap_or(rest.len());
        let body = &rest[..end];
        let k = body.find("fn as_suffix").expect("as_suffix in impl");
        let arms = &body[k..];
        let arms = match arms.find('{') {
            Some(b) => &arms[b + 1..],
            None => arms,
        };
        let out = suffixes_in_impl_body(arms);
        assert!(!out.is_empty(), "{enum_name}: as_suffix yielded nothing");
        return out;
    }
    panic!("palette has no `impl UtilityClass for {enum_name}`");
}

/// A rustfmt-wrapped arm must contribute its suffix exactly like a one-liner.
///
/// MUT: suffix-parser-line-based -- a per-line `=> ` reader drops `second`
/// (and `fourth`), reddening this.
#[test]
fn suffix_parser_reads_a_wrapped_arm() {
    let body = r#"Self::First => "first",
Self::Second => {
    "second"
}
Self::Third => "third",
Self::Fourth => { "fourth" }
Self::Cafe => "café"
"#;
    let got = suffixes_in_impl_body(body);
    assert_eq!(
        got,
        BTreeSet::from([
            "first".to_string(),
            "second".to_string(),
            "third".to_string(),
            "fourth".to_string(),
            "café".to_string(),
        ]),
    );
}

/// Files under `dir` with extension `ext`, recursively.
fn walk_files(dir: &std::path::Path, ext: &str) -> Vec<std::path::PathBuf> {
    let mut out = Vec::new();
    let rd = std::fs::read_dir(dir).unwrap_or_else(|e| panic!("read_dir {}: {e}", dir.display()));
    for e in rd.flatten() {
        let p = e.path();
        if p.is_dir() {
            out.extend(walk_files(&p, ext));
        } else if p.extension().is_some_and(|x| x == ext) {
            out.push(p);
        }
    }
    out
}

fn walk_rs(dir: &std::path::Path) -> Vec<std::path::PathBuf> {
    walk_files(dir, "rs")
}

/// `source` with both comment forms blanked by BLOCK STATE, byte-level: a `//`
/// runs to the newline, a `/* ... */` collapses to one space, and code that
/// shares a line with a CLOSED block comment survives.
///
/// Why not a line-prefix filter: that shape lets a statement inside a
/// `/* ... */` whose body lines do not start with `*` pass as live code, and it
/// drops a live statement that only trails a closed block comment. Both were
/// measured (rv-c S2-1, rvlexa r4).
///
/// Known limit (shared with the sibling scanner in
/// `sheet_channel_coverage_tests`): a `//` INSIDE a string literal also opens a
/// comment. Neither table's needle sits after such a string.
fn strip_rust_comments(source: &str) -> String {
    let src = source.as_bytes();
    let mut out = String::with_capacity(source.len());
    let mut i = 0;
    while i < src.len() {
        match src[i] {
            b'/' if i + 1 < src.len() && src[i + 1] == b'/' => {
                while i < src.len() && src[i] != b'\n' {
                    i += 1;
                }
            }
            b'/' if i + 1 < src.len() && src[i + 1] == b'*' => {
                i += 2;
                while i + 1 < src.len() && !(src[i] == b'*' && src[i + 1] == b'/') {
                    i += 1;
                }
                i = (i + 2).min(src.len());
                out.push(' ');
            }
            c => {
                out.push(c as char);
                i += 1;
            }
        }
    }
    out
}

/// MUT: palette-sheet-pair -- adding a variant to any listed enum, or
/// renaming a selector in its sheet, reds the named pair; dropping a row from
/// the table reds the name-set assert.
///
/// The census's pairing rule: a pair is listed only when both SELECTOR-NAME
/// sets are equal today, so this is a pure drift tripwire -- no whitelist.
///
/// What this does NOT assert: that the rules have declarations. A selector
/// present in the sheet with an empty body still counts as "styled" here,
/// while grass drops it from the compiled CSS -- the Sort family's failure
/// shape. One of the nine has an EMITTED selector in exactly that state today:
/// `.hk-section-body` in `section.scss` carries only a comment, and
/// `layout/section.rs` really emits `SectionClass::SectionBody`, so nothing
/// styles it (rvpscc: the compiled bundle has zero matches for it). Pinning the
/// name sets is still worth doing -- a rename or an added variant shows up as a
/// set difference -- but "pinned" must not be read as "has pixels". `breadcrumb.scss`
/// also carries two comment-only atoms (`separator-chevron`, `separator-animated`)
/// that nothing emits, so they are the other side of the coin. The dead
/// atom is its own
/// slice; adding the declaration here would be a visual change.
#[test]
fn palette_enums_match_their_sheets() {
    // The TABLE itself needs a tooth, or this guard is a vacuous pass: deleting
    // a row (or emptying the array) leaves every assertion below green, which
    // is exactly the failure the `pairs()` legs above were given
    // `assert_pilot_families_present` for. Counting is not enough -- a row can
    // be swapped for another family -- so the NAMES are pinned.
    // MUT: palette-pair-dropped -- deleting any row here reds the set assert.
    let listed: BTreeSet<&str> = PALETTE_SHEET_PAIRS.iter().map(|(e, _)| *e).collect();
    let expected: BTreeSet<&str> = [
        "ArrowClass",
        "BreadcrumbClass",
        "CarouselClass",
        "CascaderClass",
        "DragLayerClass",
        "SectionClass",
        "TransferClass",
        "UserGuideClass",
        "ZoomControlsClass",
    ]
    .into_iter()
    .collect();
    assert_eq!(
        listed, expected,
        "the census\'s 9 equal pairs are the guard\'s whole value: dropping or swapping one silently drops a family"
    );

    let crate_root = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    for (enum_name, sheet_rel) in PALETTE_SHEET_PAIRS {
        let sheet = std::fs::read_to_string(crate_root.join("src/styles").join(sheet_rel))
            .unwrap_or_else(|e| panic!("read {sheet_rel}: {e}"));
        let atoms: BTreeSet<String> = sheet_atoms(&sheet);
        let enum_cls: BTreeSet<String> = palette_enum_suffixes(enum_name)
            .iter()
            .map(|s| format!("hk-{s}"))
            .collect();
        assert_eq!(
            enum_cls,
            atoms,
            "{enum_name} <-> {sheet_rel}: enum-only = {:?}, sheet-only = {:?}",
            enum_cls.difference(&atoms).collect::<Vec<_>>(),
            atoms.difference(&enum_cls).collect::<Vec<_>>(),
        );
    }
}
