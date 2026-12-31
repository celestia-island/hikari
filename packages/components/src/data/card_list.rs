// hi-components/src/data/card_list.rs
// CardList + ListRow — mirror of the canonical Vue `HkCardList` /
// `HkListRow` pair (one file upstream too).
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkCardList.scss`, vendored under
// `src/styles/vue-mirror/`), compiled with `no_hash`.
//
//   Card(padded=false)
//     div.hk-card-list[role=list]            (rows present)
//     ── or the empty slot ──                (no rows)
//
//   div.hk-list-row [.hk-list-row-clickable] [.hk-list-row-disabled]
//     role=listitem [aria-disabled=true] [tabindex=0]
//     IconChip (icon + iconTone)             (when `icon` is set)
//     div.hk-list-row-main
//       div.hk-list-row-title?               (title)
//       div.hk-list-row-subtitle?            (subtitle)
//       {children}                           (default slot)
//     div.hk-list-row-value?                 (value)
//     div.hk-list-row-trailing?              (trailing slot)
//     span.hk-list-row-chevron?              (chevron, aria-hidden)
//
// Deltas vs Vue (documented): the leading icon is a typed `MdiIcon` (Vue
// takes a component) and renders through the mirrored `IconChip`; the
// "did the default slot render anything?" probe becomes an explicit
// `has_rows` flag, because a Rust `Element` is always present (Vue inspects
// the vnode array for a Comment placeholder).

use hikari_icons::MdiIcon;

use crate::basic::{Card, CardProps, IconChip, IconChipProps, IconChipTone};
use crate::data::stat_card::StatTone;
use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct CardListComponent;

/// The IconChip tone that corresponds to a `StatTone` (the two mirrors share
/// the same palette; `muted` and `error` map onto IconChip's own names).
pub fn card_list_icon_tone(tone: StatTone) -> IconChipTone {
    match tone {
        StatTone::Success => IconChipTone::Success,
        StatTone::Warning => IconChipTone::Warning,
        StatTone::Error => IconChipTone::Error,
        StatTone::Info => IconChipTone::Info,
        StatTone::Primary => IconChipTone::Primary,
        StatTone::Muted => IconChipTone::Muted,
    }
}

#[define_props]
pub struct CardListProps {
    /// Whether the default slot actually rendered any row (Vue probes the
    /// vnode array; see the header delta).
    #[default]
    pub has_rows: bool,

    /// The empty slot: rendered INSTEAD of the list surface when
    /// `has_rows` is false (Vue: the `empty` slot).
    pub empty: Option<Element>,

    pub children: Element,
}

#[component]
pub fn CardList(props: CardListProps) -> Element {
    let body = if !props.has_rows {
        match &props.empty {
            Some(empty) => empty.clone(),
            None => empty_vnode(),
        }
    } else {
        rsx! {
            div {
                class: "hk-card-list",
                "role": "list",
                {props.children.clone()}
            }
        }
    };
    rsx! {
        Card {
            padded: false,
            children: body,
        }
    }
}

impl StyledComponent for CardListComponent {
    fn styles() -> &'static str {
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkCardList.scss", no_hash }
            .0
    }

    fn name() -> &'static str {
        "card-list"
    }
}

#[define_props]
pub struct ListRowProps {
    /// The leading glyph (Vue: an icon component through `HkIconChip`).
    pub icon: Option<MdiIcon>,

    #[default]
    pub icon_tone: StatTone,

    pub title: Option<String>,

    pub subtitle: Option<String>,

    /// Right-aligned state text before the trailing slot ("On", "Auto").
    pub value: Option<String>,

    /// Decorative navigation chevron after the trailing slot (aria-hidden).
    #[default]
    pub chevron: bool,

    /// Whole-row disabled: aria-disabled, no tab stop, no click. The
    /// attribute is advisory on `role=listitem`; the inert behaviour is
    /// structural (no tabindex, no click/keydown handlers).
    #[default]
    pub disabled: bool,

    /// Whole-row click (drill-through).
    #[default]
    pub clickable: bool,

    pub onclick: Option<EventHandler<MouseEvent>>,

    /// The trailing slot: badges, switches, actions.
    pub trailing: Option<Element>,

    pub children: Element,
}

#[component]
pub fn ListRow(props: ListRowProps) -> Element {
    let interactive = props.clickable && !props.disabled;
    let mut classes = String::from("hk-list-row");
    if interactive {
        classes.push_str(" hk-list-row-clickable");
    }
    if props.disabled {
        classes.push_str(" hk-list-row-disabled");
    }
    let click_handler = {
        let onclick = props.onclick.clone();
        move |event: MouseEvent| {
            if let Some(handler) = onclick.as_ref() {
                handler.call(event.clone());
            }
        }
    };
    let key_handler = {
        let onclick = props.onclick.clone();
        move |event: KeyboardEvent| {
            if event.key != "Enter" && event.key != " " {
                return;
            }
            event.prevent_default();
            if let Some(handler) = onclick.as_ref() {
                handler.call(MouseEvent::default());
            }
        }
    };

    let icon_markup = match props.icon {
        Some(icon) => rsx! {
            IconChip {
                icon,
                tone: card_list_icon_tone(props.icon_tone),
            }
        },
        None => empty_vnode(),
    };

    let mut main = VElement::new("div").class("hk-list-row-main");
    if let Some(title) = &props.title {
        main = main.child(rsx! { div { class: "hk-list-row-title", "{title}" } });
    }
    if let Some(subtitle) = &props.subtitle {
        main = main.child(rsx! { div { class: "hk-list-row-subtitle", "{subtitle}" } });
    }
    main = main.child(props.children.clone());

    let value_markup = match &props.value {
        Some(value) if !value.is_empty() => rsx! { div { class: "hk-list-row-value", "{value}" } },
        _ => empty_vnode(),
    };

    let trailing_markup = match &props.trailing {
        Some(trailing) => rsx! { div { class: "hk-list-row-trailing", {trailing.clone()} } },
        None => empty_vnode(),
    };

    let chevron_markup = if props.chevron {
        rsx! {
            span {
                class: "hk-list-row-chevron",
                "aria-hidden": "true",
                HkIcon {
                    icon: MdiIcon::ChevronRight,
                    size: GlyphSize::Rung(IconSize::S16),
                }
            }
        }
    } else {
        empty_vnode()
    };

    let mut row = VElement::new("div")
        .class(classes.as_str())
        .attr("role", "listitem");
    if props.disabled {
        row = row.attr("aria-disabled", "true");
    }
    if interactive {
        row = row
            .attr("tabindex", "0")
            .on_click(click_handler)
            .on_keydown(key_handler);
    }
    VNode::Element(Box::new(
        row.child(icon_markup)
            .child(VNode::Element(Box::new(main)))
            .child(value_markup)
            .child(trailing_markup)
            .child(chevron_markup),
    ))
}

/// ListRow has no sheet of its own: its rules live in the CardList sheet, so
/// the registry already carries them under `card-list`.
pub struct ListRowComponent;

impl StyledComponent for ListRowComponent {
    fn styles() -> &'static str {
        CardListComponent::styles()
    }

    fn name() -> &'static str {
        "list-row"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn card_list_icon_tone_maps_the_shared_palette() {
        assert_eq!(
            card_list_icon_tone(StatTone::Primary),
            IconChipTone::Primary
        );
        assert_eq!(card_list_icon_tone(StatTone::Error), IconChipTone::Error);
        assert_eq!(card_list_icon_tone(StatTone::Muted), IconChipTone::Muted);
    }

    #[test]
    fn card_list_defaults_match_the_vue_props() {
        let props = CardListProps::default();
        assert!(!props.has_rows);
        assert!(props.empty.is_none());
    }

    #[test]
    fn card_list_renders_rows_inside_an_unpadded_card() {
        let html = CardList(CardListProps {
            has_rows: true,
            children: rsx! { ListRow { title: Some("Row".to_string()) } },
            ..Default::default()
        })
        .render_to_html();
        assert!(
            html.contains("hk-card-body hk-card-body-unpadded"),
            "{html}"
        );
        assert!(html.contains("hk-card-list"), "{html}");
        assert!(html.contains("role=\"list\""), "{html}");
    }

    #[test]
    fn card_list_empty_slot_replaces_the_list_surface() {
        let html = CardList(CardListProps {
            has_rows: false,
            empty: Some(rsx! { span { class: "empty", "none" } }),
            children: empty_vnode(),
        })
        .render_to_html();
        assert!(html.contains("class=\"empty\""), "{html}");
        assert!(!html.contains("hk-card-list"), "{html}");
    }

    #[test]
    fn list_row_renders_the_row_shell() {
        let html = ListRow(ListRowProps {
            title: Some("T".to_string()),
            subtitle: Some("S".to_string()),
            icon: Some(MdiIcon::Help),
            trailing: Some(rsx! { span { "R" } }),
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            "hk-list-row",
            "hk-icon-chip",
            "hk-list-row-main",
            "hk-list-row-title",
            "hk-list-row-subtitle",
            "hk-list-row-trailing",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        assert!(html.contains("role=\"listitem\""), "{html}");
    }

    #[test]
    fn list_row_clickable_gets_the_button_contract() {
        let html = ListRow(ListRowProps {
            clickable: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("hk-list-row-clickable"), "{html}");
        assert!(html.contains("tabindex=\"0\""), "{html}");
    }

    #[test]
    fn list_row_value_and_chevron_bracket_the_trailing_slot() {
        let html = ListRow(ListRowProps {
            title: Some("Quality".to_string()),
            value: Some("Auto".to_string()),
            chevron: true,
            trailing: Some(rsx! { span { "R" } }),
            ..Default::default()
        })
        .render_to_html();
        let value_at = html.find("hk-list-row-value").expect("value column present");
        assert!(html.contains(">Auto<"), "{html}");
        let trailing_at = html.find("hk-list-row-trailing").expect("trailing present");
        let chevron_at = html.find("hk-list-row-chevron").expect("chevron present");
        assert!(value_at < trailing_at, "value before trailing: {html}");
        assert!(trailing_at < chevron_at, "chevron after trailing: {html}");
        assert!(html.contains("aria-hidden=\"true\""), "{html}");
        assert!(html.contains("chevron-right"), "{html}");
    }

    #[test]
    fn list_row_empty_value_and_absent_chevron_render_nothing() {
        let html = ListRow(ListRowProps {
            value: Some(String::new()),
            ..Default::default()
        })
        .render_to_html();
        assert!(!html.contains("hk-list-row-value"), "{html}");
        assert!(!html.contains("hk-list-row-chevron"), "{html}");
    }

    #[test]
    fn list_row_disabled_is_inert_even_when_clickable() {
        let html = ListRow(ListRowProps {
            clickable: true,
            disabled: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("aria-disabled=\"true\""), "{html}");
        assert!(html.contains("hk-list-row-disabled"), "{html}");
        assert!(!html.contains("hk-list-row-clickable"), "{html}");
        assert!(!html.contains("tabindex=\"0\""), "{html}");
    }

    #[test]
    fn card_list_styles_come_from_the_canonical_vue_sheet() {
        let css = CardListComponent::styles();
        assert!(
            css.contains("hk-card-list") && css.contains("hk-list-row"),
            "{css}"
        );
        assert!(!css.contains("CSS generation failed"), "scss failed");
    }

    /// Chip-lane shrink (2026-11-18 overflow): the trailing lane must opt
    /// in to shrinking (`min-width: 0` + `flex-shrink: 1`) and wrap, so a
    /// wide trailing cluster stacks inside the card instead of pushing
    /// past the row's right edge.
    ///
    /// grass KEEPS comments in its output, and this block's own comment
    /// mentions the same tokens the assertions look for — so the probe
    /// runs on a COMMENT-STRIPPED copy of the block, otherwise a reverted
    /// declaration survives on comment text alone (found by R2 mutation
    /// replay: all three original asserts passed on a deleted
    /// `min-width: 0`).
    #[test]
    fn trailing_lane_opt_in_to_shrinking_and_wrapping() {
        let css = CardListComponent::styles();
        let lane_raw = css
            .split(".hk-list-row-trailing {")
            .nth(1)
            .expect("trailing lane block present")
            .split('}')
            .next()
            .expect("trailing lane block closes");
        let mut lane = String::with_capacity(lane_raw.len());
        let mut in_comment = false;
        let mut chars = lane_raw.chars().peekable();
        while let Some(c) = chars.next() {
            if in_comment {
                // A comment ends only on the '*'+'/' pair; a bare '/'
                // inside the text (e.g. "hover/active") must not leak the
                // rest of the comment into the asserted block.
                if c == '*' && chars.peek() == Some(&'/') {
                    in_comment = false;
                    chars.next(); // consume the '/'
                }
            } else if c == '/' && chars.peek() == Some(&'*') {
                in_comment = true;
                chars.next(); // consume the '*'
            } else {
                lane.push(c);
            }
        }
        assert!(
            lane.contains("min-width: 0"),
            "lane lacks min-width: 0 (comment-stripped): {lane}"
        );
        assert!(
            lane.contains("flex-wrap: wrap"),
            "lane lacks flex-wrap: wrap (comment-stripped): {lane}"
        );
        assert!(
            lane.contains("flex-shrink: 1"),
            "lane must carry flex-shrink: 1 (0 + min-width: 0 is inert): {lane}"
        );
        // Right-flush after a wrap: without it a stacked cluster sits left
        // with a gap to the row edge.
        assert!(
            lane.contains("justify-content: flex-end"),
            "lane lacks justify-content: flex-end (comment-stripped): {lane}"
        );
    }
}
