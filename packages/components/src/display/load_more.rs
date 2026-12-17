// hi-components/src/display/load_more.rs
// LoadMore — mirror of the canonical Vue `HkLoadMore`: the unified bottom
// indicator for dynamically loaded lists, one look for every consumer
// (panels, tables, feeds) with three states.
//
// Sources mirrored: `packages/vue/src/components/HkLoadMore.tsx` and its
// sheet. The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkLoadMore.scss`, vendored under
// `src/styles/vue-mirror/`), compiled with `no_hash` so the `.hk-load-more*`
// class names are literal and identical in both forms. DOM contract (mirrors
// Vue one-to-one):
//
//   div.hk-load-more data-state={idle|loading|end}
//     span.hk-load-more-rule aria-hidden="true"
//     span.hk-load-more-core
//       span.hk-load-more-end role="status" {end note}        (state = end)
//       Button {variant=ghost, size=sm, icon=ChevronDown,      (state != end)
//               loading=state=="loading"}  {label}
//       span.hk-load-more-count {shown} / {total}?             (both counts set,
//                                                              state != end)
//     span.hk-load-more-rule.hk-load-more-rule-end aria-hidden="true"
//
// The three states reuse the mirrored `HkButton` (ghost/sm + its own spinner)
// exactly like Vue: `loading` morphs the SAME affordance in place instead of
// swapping in a second spinner, so the row keeps a stable height.
//
// #1179 / user direction 2026-11-08 — the end sentence CARRIES the count:
// in the `end` state the note itself reads "All N items listed" (the declared
// `total`, else the delivered `shown`), and the mono counter stands down
// there. The old terse note made the reader count the delivered rows, and a
// "19 / 19" beside it read as duplication. The counter stays an
// idle/loading affordance only.
//
// Deltas vs Vue (documented):
//   * Vue's `loadMore` emit is [`LoadMoreProps::on_load_more`] (no payload, as
//     in Vue).
//   * Vue's `shown` / `total` are `Number` props defaulting to `undefined`;
//     the mirror uses `Option<u32>` so the counter's "both given" rule
//     (`typeof props.shown === "number" && typeof props.total === "number"`)
//     is representable.
//   * Vue's `icon="ChevronDown"` name prop becomes a built `Icon` element
//     (16px, the same glyph size HkButton uses for every icon).
//   * New file: the family had no Rust counterpart.

use crate::basic::{Button, ButtonSize, ButtonVariant};
use crate::prelude::*;
use crate::styled::StyledComponent;
use crate::utils::icon::{IconSize, icon_body, icon_classes, lucide_svg_markup_with_class};

pub struct LoadMoreComponent;

/// The three indicator states (Vue default `idle`).
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum LoadMoreState {
    /// A ghost load-more button; clicking fires `load_more`.
    #[default]
    Idle,
    /// The SAME button with its built-in spinner.
    Loading,
    /// A muted count-carrying end note replacing the button (#1179: the
    /// sentence itself reports the 共计 total).
    End,
}

impl LoadMoreState {
    /// The `data-state` value exactly as Vue emits it.
    pub fn name(self) -> &'static str {
        match self {
            LoadMoreState::Idle => "idle",
            LoadMoreState::Loading => "loading",
            LoadMoreState::End => "end",
        }
    }

    /// Vue's `props.state === "loading"`.
    pub fn is_loading(self) -> bool {
        self == LoadMoreState::Loading
    }
}

/// Vue's counter rule: both numbers must be present.
pub fn load_more_has_count(shown: Option<u32>, total: Option<u32>) -> bool {
    shown.is_some() && total.is_some()
}

/// The counter text (`"3 / 19"`), or `None` when either number is missing.
///
/// This is the idle/loading affordance only. In the `end` state the sentence
/// carries the count (see [`load_more_end_count`]) and the counter stands
/// down, so a caller asking for `LoadMoreState::End` gets `None` — exactly
/// Vue's `hasCount && props.state !== "end"` gate.
pub fn load_more_count_text(
    state: LoadMoreState,
    shown: Option<u32>,
    total: Option<u32>,
) -> Option<String> {
    if state == LoadMoreState::End {
        return None;
    }
    match (shown, total) {
        (Some(shown), Some(total)) => Some(format!("{shown} / {total}")),
        _ => None,
    }
}

/// The number the `end` sentence reports: the declared `total` when present,
/// else the delivered `shown`, else none (Vue's `endCount` derivation).
pub fn load_more_end_count(shown: Option<u32>, total: Option<u32>) -> Option<u32> {
    total.or(shown)
}

/// The button label / end note for a state — the exact strings Vue passes to
/// `useI18n().t` (its own keys, same English fallbacks).
///
/// The `end` note is the #1179 count-carrying sentence when a count is known
/// and positive (`"All 19 items listed"`), else Vue's generic `end` fallback.
/// Pass no counts for the generic note alone; [`LoadMore`] feeds the props in.
pub fn load_more_label(state: LoadMoreState, shown: Option<u32>, total: Option<u32>) -> String {
    match state {
        LoadMoreState::Idle => hikari_i18n::t("components.hk.loadMore.more", "Load more"),
        LoadMoreState::Loading => hikari_i18n::t("components.hk.loadMore.loading", "Loading…"),
        LoadMoreState::End => match load_more_end_count(shown, total) {
            // Vue: `endCount !== null && endCount > 0`.
            Some(count) if count > 0 => {
                hikari_i18n::t("components.hk.loadMore.endTotal", "All {n} items listed")
                    .replace("{n}", &count.to_string())
            }
            _ => hikari_i18n::t("components.hk.loadMore.end", "All items listed"),
        },
    }
}

#[define_props]
pub struct LoadMoreProps {
    /// The indicator state (Vue default `idle`).
    #[default]
    pub state: LoadMoreState,

    /// Delivered item count — with `total`, renders the progress counter.
    pub shown: Option<u32>,

    /// Full item count behind the windowed list.
    pub total: Option<u32>,

    /// Vue's `loadMore` emit.
    pub on_load_more: Option<EventHandler<()>>,
}

#[component]
pub fn LoadMore(props: LoadMoreProps) -> Element {
    let state = props.state;
    let label = load_more_label(state, props.shown, props.total);
    let count_text = load_more_count_text(state, props.shown, props.total);

    let mut core = VElement::new("span").class("hk-load-more-core");
    if state == LoadMoreState::End {
        core = core.child(VNode::Element(Box::new(
            VElement::new("span")
                .class("hk-load-more-end")
                .attr("role", "status")
                .child(VNode::Text(VText::new(&label))),
        )));
    } else {
        let on_load_more = props.on_load_more.clone();
        core = core.child(Button(ButtonProps {
            variant: ButtonVariant::Ghost,
            size: ButtonSize::Sm,
            loading: state.is_loading(),
            aria_label: Some(label.clone()),
            // Vue passes the text through HButton's DEFAULT SLOT, not its
            // `label` prop (HkLoadMore.tsx: `<HButton …>{loading ? … : …}</HButton>`),
            // and the two render differently: a `label` wraps the text in
            // `span.hk-btn-label` while a slot emits it bare. Measured by the
            // surface parity comparator on the `loadMore` kind — same text,
            // one extra element. The slot is what this mirror has to reproduce,
            // and `aria_label` above still carries the accessible name.
            children: VNode::Text(VText::new(&label)),
            // Vue's Button renders `<HIcon name="ChevronDown" size={16}/>`,
            // i.e. `span.hk-icon.hk-icon-16` whose child is lucide's own svg
            // (24px viewBox attributes, the `lucide lucide-{name}-icon
            // lucide-{name}` class triple, `aria-hidden`). The LEGACY
            // `hikari_icons::Icon` used here rendered `div.hk-icon` with an inline
            // `width/height`: a different element AND a different sizing
            // mechanism, so the same document drew two different glyph boxes.
            //
            // It is built from the icon primitive's OWN public helpers rather
            // than through `HkIcon`, for the reason `packages/surface/src/render.rs`
            // records at length: the primitive mounts its markup through
            // `dangerous_inner_html` on a paint-inert host span (tairitsu needs
            // an element to carry raw markup, ledger L49), and that host is an
            // element Vue does not have. The geometry, the class triple and the
            // frame all still come from the primitive, so none of them is
            // re-typed here.
            icon: Some(rsx! {
                span {
                    class: icon_classes(IconSize::S16, None),
                    dangerous_inner_html: chevron_down_markup(),
                }
            }),
            onclick: Some(EventHandler::new(move |_event: MouseEvent| {
                if let Some(handler) = &on_load_more {
                    handler.call(());
                }
            })),
            ..Default::default()
        }));
    }
    if let Some(count_text) = count_text {
        core = core.child(VNode::Element(Box::new(
            VElement::new("span")
                .class("hk-load-more-count")
                .child(VNode::Text(VText::new(&count_text))),
        )));
    }

    let root = VElement::new("div")
        .class("hk-load-more")
        .attr("data-state", state.name())
        .child(VNode::Element(Box::new(
            VElement::new("span")
                .class("hk-load-more-rule")
                .attr("aria-hidden", "true"),
        )))
        .child(VNode::Element(Box::new(core)))
        .child(VNode::Element(Box::new(
            VElement::new("span")
                .class("hk-load-more-rule hk-load-more-rule-end")
                .attr("aria-hidden", "true"),
        )));

    VNode::Element(Box::new(root))
}

/// The `chevron-down` glyph, in exactly the shape Vue's `HIcon` produces for
/// `{ name: "ChevronDown", size: 16 }`: lucide's frame with its viewBox
/// attributes (24, never the rung's number), the class triple and
/// `aria-hidden` — all from the primitive's own public helpers.
fn chevron_down_markup() -> String {
    let body = icon_body(MdiIcon::ChevronDown).unwrap_or_default();
    lucide_svg_markup_with_class(&MdiIcon::ChevronDown.to_string(), 24, "", &body)
}
impl StyledComponent for LoadMoreComponent {
    fn styles() -> &'static str {
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkLoadMore.scss", no_hash }
            .0
    }

    fn name() -> &'static str {
        "load-more"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn load_more_state_names_match_vue() {
        assert_eq!(LoadMoreState::Idle.name(), "idle");
        assert_eq!(LoadMoreState::Loading.name(), "loading");
        assert_eq!(LoadMoreState::End.name(), "end");
        assert!(!LoadMoreState::Idle.is_loading());
        assert!(LoadMoreState::Loading.is_loading());
        assert!(!LoadMoreState::End.is_loading());
    }

    #[test]
    fn load_more_defaults_match_the_vue_props() {
        let props = LoadMoreProps::default();
        assert_eq!(props.state, LoadMoreState::Idle);
        assert_eq!(props.shown, None);
        assert_eq!(props.total, None);
        assert!(props.on_load_more.is_none());
    }

    #[test]
    fn load_more_counter_needs_both_numbers() {
        assert!(!load_more_has_count(None, None));
        assert!(!load_more_has_count(Some(3), None));
        assert!(!load_more_has_count(None, Some(19)));
        assert!(load_more_has_count(Some(3), Some(19)));
        assert_eq!(
            load_more_count_text(LoadMoreState::Idle, Some(3), Some(19)),
            Some("3 / 19".to_string())
        );
        assert_eq!(
            load_more_count_text(LoadMoreState::Loading, Some(3), Some(19)),
            Some("3 / 19".to_string())
        );
        assert_eq!(
            load_more_count_text(LoadMoreState::Idle, Some(0), None),
            None
        );
    }

    /// #1179: the `end` sentence carries the count, so the counter stands
    /// down there — Vue's `hasCount && props.state !== "end"` gate. Before
    /// the alignment this test pinned the OLD behaviour (a `"19 / 19"`
    /// counter beside a count-less note).
    ///
    /// MUT: drop the `state == End` arm from `load_more_count_text` → this
    /// MUT: test fails on the `End` assertion.
    #[test]
    fn load_more_counter_stands_down_in_the_end_state() {
        assert_eq!(
            load_more_count_text(LoadMoreState::End, Some(19), Some(19)),
            None,
            "#1179: the end sentence carries the total, the counter stands down"
        );
        assert_eq!(
            load_more_count_text(LoadMoreState::End, Some(3), None),
            None,
            "#1179: no counter in the end state whatever the counts"
        );
    }

    /// #1179: the end count is the declared `total`, else the delivered
    /// `shown`, else nothing (Vue's `endCount` derivation).
    #[test]
    fn load_more_end_count_prefers_the_total() {
        assert_eq!(load_more_end_count(Some(3), Some(19)), Some(19));
        assert_eq!(load_more_end_count(Some(3), None), Some(3));
        assert_eq!(load_more_end_count(None, Some(19)), Some(19));
        assert_eq!(load_more_end_count(None, None), None);
    }

    #[test]
    fn load_more_labels_match_the_vue_english_fallbacks() {
        // No locale is provided in unit tests, so these are the fallbacks Vue
        // ships with its own keys.
        assert_eq!(
            load_more_label(LoadMoreState::Idle, None, None),
            "Load more"
        );
        assert_eq!(
            load_more_label(LoadMoreState::Loading, None, None),
            "Loading…"
        );
        // #1179: with a count known the end note carries it…
        assert_eq!(
            load_more_label(LoadMoreState::End, Some(19), Some(19)),
            "All 19 items listed"
        );
        // …and falls back to Vue's generic `end` key without one (or at zero).
        assert_eq!(
            load_more_label(LoadMoreState::End, None, None),
            "All items listed"
        );
        assert_eq!(
            load_more_label(LoadMoreState::End, Some(0), Some(0)),
            "All items listed"
        );
    }

    #[test]
    fn load_more_idle_renders_the_ghost_button_and_counter() {
        let html = LoadMore(LoadMoreProps {
            shown: Some(3),
            total: Some(19),
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            "hk-load-more",
            "data-state=\"idle\"",
            "hk-load-more-rule",
            "hk-load-more-core",
            "hk-btn-ghost",
            "hk-btn-sm",
            "Load more",
            "hk-load-more-count",
            "3 / 19",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        assert!(!html.contains("hk-load-more-end"), "{html}");
    }

    #[test]
    fn load_more_loading_morphs_the_same_button() {
        let html = LoadMore(LoadMoreProps {
            state: LoadMoreState::Loading,
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            "data-state=\"loading\"",
            "hk-btn-loading",
            "aria-busy=\"true\"",
            "Loading…",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        assert!(!html.contains("hk-load-more-count"), "{html}");
    }

    /// #1179: the `end` state renders the count-CARRYING sentence and no
    /// counter. Before the alignment this test pinned the old shape — a
    /// fixed "You've reached the end" note with `19 / 19` beside it.
    ///
    /// MUT: return `LoadMoreState::End` from the generic `end` key (drop the
    /// MUT: endTotal branch) → the sentence assertions fail.
    /// MUT: drop the `state == End` arm from `load_more_count_text` → the
    /// MUT: counter assertions fail.
    #[test]
    fn load_more_end_renders_the_count_carrying_status_note() {
        let html = LoadMore(LoadMoreProps {
            state: LoadMoreState::End,
            shown: Some(19),
            total: Some(19),
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            "data-state=\"end\"",
            "hk-load-more-end",
            "role=\"status\"",
            "All 19 items listed",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // #1179: the counter stands down — the sentence already carries 19.
        assert!(
            !html.contains("hk-load-more-count"),
            "no counter beside the count-carrying sentence: {html}"
        );
        assert!(!html.contains("19 / 19"), "{html}");
        assert!(!html.contains("hk-btn"), "{html}");

        // No count at all → Vue's generic `end` note, still no counter.
        let bare = LoadMore(LoadMoreProps {
            state: LoadMoreState::End,
            ..Default::default()
        })
        .render_to_html();
        assert!(
            bare.contains("All items listed"),
            "an uncounted end keeps the generic note: {bare}"
        );
        assert!(!bare.contains("hk-load-more-count"), "{bare}");

        // Only the delivered count known → the sentence carries IT.
        let shown_only = LoadMore(LoadMoreProps {
            state: LoadMoreState::End,
            shown: Some(12),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            shown_only.contains("All 12 items listed"),
            "the delivered count carries when no total is declared: {shown_only}"
        );
    }

    /// The button's DOM inside the list tail, exactly as Vue builds it.
    ///
    /// This is the pin the surface parity lane needed and could not supply:
    /// the PARITY script catches a reversion of either half, but nothing in
    /// this crate did — reverting BOTH the slot text and the rung-boxed glyph
    /// left 2232/2232 green (measured, review round 1, mutation M5c).
    ///
    /// MUT: `children` -> `label` (adds a `span.hk-btn-label` wrapper Vue does
    /// not have), or the icon back to the legacy `hikari_icons::Icon` (a
    /// `div.hk-icon` with an inline px size instead of Vue's rung box).
    #[test]
    fn load_more_draws_vues_button_box_not_the_legacy_icon() {
        let html = LoadMore(LoadMoreProps {
            state: LoadMoreState::Idle,
            shown: Some(2),
            total: Some(19),
            ..Default::default()
        })
        .render_to_html();

        // Vue passes the text through HButton's DEFAULT SLOT, so it is bare
        // inside the button — no `span.hk-btn-label` wrapper.
        assert!(
            html.contains(">Load more</button>") || html.contains("Load more</button>"),
            "the load-more verb must sit bare in the button (Vue's default slot): {html}"
        );
        assert!(
            !html.contains("hk-btn-label"),
            "a `label` prop would add a wrapper Vue does not have: {html}"
        );

        // The glyph is Vue's `HIcon slot` box: a rung-classed span whose child
        // is lucide's svg. The legacy primitive drew `div.hk-icon` with an
        // inline width/height — a different element AND a different sizing
        // mechanism.
        assert!(
            html.contains("hk-icon hk-icon-16") && !html.contains("hk-icon \""),
            "the glyph must carry Vue's 16 rung, not an inline size: {html}"
        );
        assert!(
            !html.contains("style=\"width:16px;height:16px\""),
            "an inline px box is the legacy primitive's shape, not Vue's: {html}"
        );
        assert!(
            html.contains("lucide-chevron-down"),
            "the glyph's svg must carry lucide's own class triple: {html}"
        );
    }
    #[test]
    fn load_more_styles_come_from_the_canonical_vue_sheet() {
        let css = LoadMoreComponent::styles();
        for needle in [
            ".hk-load-more",
            ".hk-load-more-rule",
            ".hk-load-more-core",
            ".hk-load-more-count",
        ] {
            assert!(
                css.contains(needle),
                "load-more css must carry {needle}: {css}"
            );
        }
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored load-more sheet"
        );
    }
}
