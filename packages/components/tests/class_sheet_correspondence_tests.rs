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
//! sheets, hand-written emission) joined as pairs, and the `FilterClass`
//! palette enum is pinned as a recorded dormant API
//! (see `filter_class_enum_is_a_recorded_dormant_api`). The 2026-12
//! no-caller sweep retired the `Sort` and `Pagination` components together
//! with their sheets, so their pairs left with them (the `SortClass` /
//! `PaginationClass` palette enums stay as recorded dormant vocabulary —
//! `sort.rs` keeps the `SortDirection`/`SortConfig` types `table.rs` uses). Four live
//! emitted-but-unstyled names are whitelisted with reasons — the styling
//! direction call is registered in the ledger, not smuggled in here.

use tairitsu_macros::include_scss;

use hikari_palette::classes::UtilityClass;
use hikari_palette::classes::components::data::FilterClass;
use std::collections::BTreeSet;

const FILTER_BAR_SHEET: &str = include_str!("../src/styles/vue-mirror/components/HkFilterBar.scss");
const FILTER_CHIP_SHEET: &str =
    include_str!("../src/styles/vue-mirror/components/HkFilterChip.scss");
const FILTER_PANEL_SHEET: &str =
    include_str!("../src/styles/vue-mirror/components/HkFilterPanel.scss");
const FILTER_TRIGGER_SHEET: &str =
    include_str!("../src/styles/vue-mirror/components/HkFilterTrigger.scss");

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
                    "comment mention of the shared sheet token context, not a selector (scanner reads comments)",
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
    ]
}

/// Extract every `.hk-<name>` atom from a stylesheet source.
///
/// Nested SCSS (`&:hover` inside `.hk-sort-clear`) and descendant
/// selectors both contribute their atoms. Scans comments too — keep
/// `.hk-…` literals out of sheet comments (or whitelist them).
fn sheet_atoms(sheet: &str) -> BTreeSet<String> {
    let bytes = sheet.as_bytes();
    let mut atoms = BTreeSet::new();
    // Selector-context stack: `{` pushes the atom heading the selector
    // being opened (empty when none), `}` pops. `&-suffix` inside a
    // block mints `context + suffix`, so SCSS parent nesting (`&--on`
    // compiling to `.hk-filter-chip--on`) cannot hide a compiled atom
    // from the correspondence legs. Known limits (byte-level): SCSS
    // interpolation / `@each` selectors are not read; unbalanced braces
    // inside comments would skew the stack.
    let mut stack: Vec<String> = Vec::new();
    let mut pending: Option<String> = None;
    let mut i = 0;
    while i < bytes.len() {
        match bytes[i] {
            b'{' => {
                stack.push(pending.take().unwrap_or_default());
                i += 1;
            }
            b'}' => {
                stack.pop();
                pending = None;
                i += 1;
            }
            b'&' if i + 1 < bytes.len() && bytes[i + 1] == b'-' => {
                let mut j = i + 1;
                while j < bytes.len()
                    && (bytes[j].is_ascii_lowercase()
                        || bytes[j].is_ascii_digit()
                        || bytes[j] == b'-')
                {
                    j += 1;
                }
                if let Some(parent) = stack.last()
                    && !parent.is_empty()
                {
                    atoms.insert(format!("{parent}{}", &sheet[i + 1..j]));
                }
                i = j;
            }
            _ => {
                if i + 4 <= bytes.len() && &bytes[i..i + 4] == b".hk-" {
                    let mut j = i + 4;
                    while j < bytes.len()
                        && (bytes[j].is_ascii_lowercase()
                            || bytes[j].is_ascii_digit()
                            || bytes[j] == b'-')
                    {
                        j += 1;
                    }
                    let atom = sheet[i + 1..j].trim_end_matches('-').to_string();
                    if !atom.is_empty() {
                        pending = Some(atom.clone());
                        atoms.insert(atom);
                    }
                    i = j;
                } else {
                    i += 1;
                }
            }
        }
    }
    atoms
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

/// The `FilterClass` palette enum is a recorded dormant API: it predates
/// the live filter family (filter_bar/chip/panel/trigger above), nothing
/// emits it, and only its `filter-trigger` name coincides with a live
/// atom. This test keeps that state honest: if someone starts emitting
/// the enum they must give it a real sheet + pair (or migrate to the
/// live families), and a rename on either side of the coinciding name
/// flags here instead of silently splitting the two surfaces.
#[test]
fn filter_class_enum_is_a_recorded_dormant_api() {
    let live_atoms: BTreeSet<String> = [
        FILTER_BAR_SHEET,
        FILTER_CHIP_SHEET,
        FILTER_PANEL_SHEET,
        FILTER_TRIGGER_SHEET,
    ]
    .iter()
    .flat_map(|sheet| sheet_atoms(sheet))
    .collect();

    let enum_classes: Vec<String> = FilterClass::all().iter().map(|c| c.as_class()).collect();

    // 16 of 17 names are styled by no live sheet — that is exactly the
    // recorded-dormant state; a new sheet or emitter must update this.
    let styled: Vec<String> = enum_classes
        .iter()
        .filter(|c| live_atoms.contains(*c))
        .cloned()
        .collect();
    assert_eq!(
        styled,
        vec!["hk-filter-trigger".to_string()],
        "FilterClass gained a second styled name — promote it to a real pair instead of extending this contract"
    );
}

#[allow(dead_code)]
fn filter_class_exhaustiveness_probe(class: FilterClass) -> &'static str {
    match class {
        FilterClass::Filter => "hk-filter",
        FilterClass::FilterContainer => "hk-filter-container",
        FilterClass::FilterTrigger => "hk-filter-trigger",
        FilterClass::FilterActive => "hk-filter-active",
        FilterClass::FilterIcon => "hk-filter-icon",
        FilterClass::FilterBadge => "hk-filter-badge",
        FilterClass::FilterDropdownIcon => "hk-filter-dropdown-icon",
        FilterClass::FilterDropdown => "hk-filter-dropdown",
        FilterClass::FilterHeader => "hk-filter-header",
        FilterClass::FilterTitle => "hk-filter-title",
        FilterClass::FilterClearBtn => "hk-filter-clear-btn",
        FilterClass::FilterOptions => "hk-filter-options",
        FilterClass::FilterOption => "hk-filter-option",
        FilterClass::FilterCheckbox => "hk-filter-checkbox",
        FilterClass::FilterLabel => "hk-filter-label",
        FilterClass::FilterFooter => "hk-filter-footer",
        FilterClass::FilterHint => "hk-filter-hint",
    }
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
        let generated: BTreeSet<&'static str> = match pair.component {
            "filter_bar" => FilterBarSheet::ALL.iter().map(|v| v.as_str()).collect(),
            "filter_chip" => FilterChipSheet::ALL.iter().map(|v| v.as_str()).collect(),
            "filter_panel" => FilterPanelSheet::ALL.iter().map(|v| v.as_str()).collect(),
            "filter_trigger" => FilterTriggerSheet::ALL.iter().map(|v| v.as_str()).collect(),
            other => panic!("unmapped family: {other}"),
        };
        for emitted in &pair.emitted {
            let whitelisted = pair.whitelist.iter().any(|(w, _)| w == emitted);
            if whitelisted {
                continue;
            }
            assert!(
                generated.contains(emitted),
                "{}: emitted class `{}` is missing from the generated enum ({:?}) -- the compiled sheet does not carry it",
                pair.component,
                emitted,
                generated,
            );
        }
    }
}
