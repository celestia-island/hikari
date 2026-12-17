// hi-components/src/data/pagination.rs
// Pagination — mirror of the canonical Vue `HkPagination` (the numbered page
// bar: prev/next arrows, the collapsed page run, the optional total read-out
// and size selector).
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkPagination.scss`, vendored under
// `src/styles/vue-mirror/` and listed in `scripts/sync-vue-mirror.py`'s W3
// `DATA_SHEETS`), compiled with `no_hash` so every `.hk-pagination*` class
// name is literal and identical in both forms.
//
// DOM contract (mirrors the Vue render output):
//
//   nav.hk-pagination[.hk-pagination-{size}] role-free, aria-label={label}
//     [div.hk-pagination-total]                            (showTotal)
//     [div.hk-pagination-size-selector]                    (showSizer)
//       span.hk-pagination-size-selector-label
//       select.hk-pagination-size-select > option[selected]
//     div.hk-pagination-pages
//       button.hk-pagination-item.hk-pagination-prev[disabled] aria-label
//         span.hk-pagination-glyph[aria-hidden] > lucide chevron-left svg
//       (button.hk-pagination-item[.hk-pagination-active][aria-current=page]
//        | span.hk-pagination-ellipsis[aria-hidden]) × run
//       button.hk-pagination-item.hk-pagination-next[disabled] aria-label
//         span.hk-pagination-glyph[aria-hidden] > lucide chevron-right svg
//
// State contract: Vue is CONTROLLED and stores nothing (`page` in,
// `update:page` + `change` out verbatim); the mirror is the same contract
// (`page` in, `on_page_change` out) — no signal, no local copy, no clamping.
// The jump-panel state the RETIRED crate bar carried (a thread-local signal
// registry + an anchored Popover) is gone with it: a surface has no local
// state runtime, and the Vue library never had a jump affordance.
//
// The page run is computed by ONE pure function shared with nothing (Vue
// carries its own copy of the same rule): first page, a `siblings`-wide
// window around the current one, the last page, an ellipsis wherever pages
// were folded. The anchors always carry the edges — a window page that IS
// an edge is the anchor itself, and rendering both would duplicate the
// square (measured: `pagination_page_marks(1, 1, 1)` used to render `1`
// twice before the skip).

use tairitsu_vdom::ChangeEvent;

use hikari_i18n::t;
use hikari_icons::MdiIcon;

use crate::prelude::*;
use crate::styled::StyledComponent;
use crate::utils::icon::{icon_body, lucide_svg_markup_with_class};

pub struct PaginationComponent;

// ── pure functions ───────────────────────────────────────────────────────

/// One entry of the collapsed page run: a page button or an ellipsis mark.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum PageMark {
    /// A plain page square.
    Page(u32),
    /// The folded run before the window.
    EllipsisLeft,
    /// The folded run after the window.
    EllipsisRight,
}

impl PageMark {
    /// The page the mark represents (the ellipsis's anchor, per the Vue
    /// contract's key spelling).
    pub fn page(self) -> u32 {
        match self {
            PageMark::Page(page) => page,
            PageMark::EllipsisLeft => 1,
            PageMark::EllipsisRight => u32::MAX,
        }
    }
}

/// The collapsed page run — first page, the window around the current one
/// (`siblings` pages on each side), the last page, and an ellipsis wherever
/// a run of unlisted pages was folded. Page 1 is never folded away (the
/// window already reaches it when it is within `siblings + 1` of the
/// current page), and the same holds for the last page. A degenerate
/// `page_count` (`<= 1`) renders the single first-page button with no
/// ellipsis. The anchors always carry the edges; the window never
/// duplicates them.
pub fn pagination_page_marks(page: u32, page_count: u32, siblings: u32) -> Vec<PageMark> {
    let count = page_count.max(1);
    let first = page.saturating_sub(siblings).max(1);
    let last = (page + siblings).min(count);
    let collapse_left = first > 2;
    let collapse_right = last < count - 1;
    let mut marks = vec![PageMark::Page(1)];
    if collapse_left {
        marks.push(PageMark::EllipsisLeft);
    }
    for p in first..=last {
        // The anchors carry the edges: a window page that IS an edge is the
        // anchor itself, and rendering both would duplicate the square.
        if p == 1 || p == count {
            continue;
        }
        marks.push(PageMark::Page(p));
    }
    if collapse_right {
        marks.push(PageMark::EllipsisRight);
    }
    if count > 1 {
        marks.push(PageMark::Page(count));
    }
    marks
}

/// The sizer's option list: the default four, plus the host's own size
/// when it runs something the list does not carry (sorted, so the current
/// size reads in order).
pub fn pagination_sizer_options(page_size: u32) -> Vec<u32> {
    const DEFAULTS: [u32; 4] = [10, 20, 50, 100];
    if DEFAULTS.contains(&page_size) {
        DEFAULTS.to_vec()
    } else {
        let mut options = DEFAULTS.to_vec();
        options.push(page_size);
        options.sort_unstable();
        options
    }
}

/// The read-out's first delivered item (1-based), clamped at the total.
pub fn pagination_total_start(page: u32, total: u32, page_size: u32) -> u32 {
    ((page.saturating_sub(1) * page_size) + 1).min(total)
}

/// The read-out's last delivered item, clamped at the total.
pub fn pagination_total_end(page: u32, total: u32, page_size: u32) -> u32 {
    (page * page_size).min(total)
}

/// The size rung's class exactly as Vue appends it (`hk-pagination-{size}`).
pub fn pagination_root_classes(size: PaginationSize) -> String {
    format!("hk-pagination {}", size.token())
}

/// The bar's size rung (Vue: `"sm" | "md" | "lg"`, default `"md"`).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum PaginationSize {
    Small,
    #[default]
    Medium,
    Large,
}

impl PaginationSize {
    /// The class suffix exactly as Vue appends it.
    pub fn token(self) -> &'static str {
        match self {
            PaginationSize::Small => "hk-pagination-sm",
            PaginationSize::Medium => "hk-pagination-md",
            PaginationSize::Large => "hk-pagination-lg",
        }
    }
}

/// The size the sizer displays when the caller passes none (the legacy
/// crate default).
pub const PAGINATION_DEFAULT_PAGE_SIZE: u32 = 10;

// ── the component ────────────────────────────────────────────────────────

#[define_props]
pub struct PaginationProps {
    /// The current page (1-based). The host owns it; nothing here stores one.
    pub page: u32,

    /// How many pages exist (the host's own division; never derived here).
    pub page_count: u32,

    /// Full item count (renders the total read-out with `show_total`).
    #[default]
    pub total: Option<u32>,

    /// Items per page (sizes the sizer and the total read-out).
    #[default]
    pub page_size: Option<u32>,

    /// Refuses every control on the bar.
    #[default]
    pub disabled: bool,

    /// Size rung (`hk-pagination-{size}`).
    #[default]
    pub size: PaginationSize,

    /// Render the "start–end of total" read-out (needs `total` + `page_size`).
    #[default]
    pub show_total: bool,

    /// Render the size selector.
    #[default]
    pub show_sizer: bool,

    /// Unlisted pages kept visible on each side of the current one.
    #[default(1)]
    pub siblings: u32,

    /// A page was asked for (Vue: the `update:page` + `change` pair). Verbatim:
    /// never clamped — the host owns the value.
    pub on_page_change: Option<EventHandler<u32>>,

    /// A sizer option was picked (Vue: the `update:pageSize` + `sizeChange` pair).
    pub on_size_change: Option<EventHandler<u32>>,
}

/// The `chevron-left` glyph, in exactly the shape Vue's lucide import
/// (`<ChevronLeft size={16}/>`) produces: lucide's frame with the size pair
/// as ATTRIBUTES at 16 (Vue renders the component's own size prop), the class
/// triple and `aria-hidden` — all from the primitive's own public helpers.
fn chevron_left_markup() -> String {
    let body = icon_body(MdiIcon::ChevronLeft).unwrap_or_default();
    lucide_svg_markup_with_class(&MdiIcon::ChevronLeft.to_string(), 16, "", &body)
}

/// The `chevron-right` glyph, same shape.
fn chevron_right_markup() -> String {
    let body = icon_body(MdiIcon::ChevronRight).unwrap_or_default();
    lucide_svg_markup_with_class(&MdiIcon::ChevronRight.to_string(), 16, "", &body)
}

/// The arrow button (prev/next share the shape): a 28px square carrying
/// the rung-sized lucide glyph, disabled at its end.
fn arrow_button(
    direction: &str,
    label: String,
    disabled: bool,
    markup: String,
    on_page_change: Option<EventHandler<u32>>,
    target: u32,
) -> VNode {
    let mut button = VElement::new("button")
        .class(format!("hk-pagination-item hk-pagination-{direction}"))
        .attr("type", "button")
        .attr("aria-label", label);
    if disabled {
        button = button.attr("disabled", "");
    }
    button = button.on_event("click", move |_event: Box<dyn EventData>| {
        if let Some(handler) = on_page_change.as_ref() {
            handler.call(target);
        }
    });
    button = button.child(VNode::Element(Box::new(
        VElement::new("span")
            .class("hk-pagination-glyph")
            .attr("aria-hidden", "true")
            // The primitive mounts its markup through `dangerous_inner_html`
            // on its own host span (see load_more.rs's note): the host
            // element is one Vue does not have, the geometry and the frame
            // still come from the primitive.
            .dangerous_inner_html(markup),
    )));
    VNode::Element(Box::new(button))
}

/// One page square or ellipsis mark, in the run's order.
fn page_mark_node(
    mark: PageMark,
    page: u32,
    disabled: bool,
    on_page_change: Option<EventHandler<u32>>,
) -> VNode {
    match mark {
        PageMark::EllipsisLeft | PageMark::EllipsisRight => VNode::Element(Box::new(
            VElement::new("span")
                .class("hk-pagination-ellipsis")
                .attr("aria-hidden", "true")
                .child(VNode::Text(VText::new("\u{2026}"))),
        )),
        PageMark::Page(p) => {
            let active = p == page;
            let mut button = VElement::new("button")
                .class(if active {
                    "hk-pagination-item hk-pagination-active"
                } else {
                    "hk-pagination-item"
                })
                .attr("type", "button");
            if active {
                button = button.attr("aria-current", "page");
            }
            if disabled {
                button = button.attr("disabled", "");
            }
            button = button.on_event("click", move |_event: Box<dyn EventData>| {
                if let Some(handler) = on_page_change.as_ref() {
                    handler.call(p);
                }
            });
            button = button.child(VNode::Text(VText::new(&p.to_string())));
            VNode::Element(Box::new(button))
        }
    }
}

/// The sizer select, carrying the option model with the chosen option
/// marked `selected` (so serialized HTML is right) — no live `value`
/// attribute: Vue's `<select>` does not render one, and the platform's
/// value-write that a native select carries is a behaviour, not page body.
fn sizer_node(
    page_size: u32,
    disabled: bool,
    label: String,
    on_size_change: Option<EventHandler<u32>>,
) -> VNode {
    let mut select = VElement::new("select").class("hk-pagination-size-select");
    if disabled {
        select = select.attr("disabled", "");
    }
    select = select.on_event("change", move |event: Box<dyn EventData>| {
        let Some(handler) = on_size_change.as_ref() else {
            return;
        };
        if let Some(change) = event.as_any().downcast_ref::<ChangeEvent>()
            && let Ok(size) = change.value.parse::<u32>()
        {
            handler.call(size);
        }
    });
    for option in pagination_sizer_options(page_size) {
        let mut element = VElement::new("option").attr("value", option.to_string());
        if option == page_size {
            element = element.attr("selected", "");
        }
        element
            .children
            .push(VNode::Text(VText::new(&option.to_string())));
        select.children.push(VNode::Element(Box::new(element)));
    }
    let mut wrapper = VElement::new("div").class("hk-pagination-size-selector");
    wrapper = wrapper.child(VNode::Element(Box::new(
        VElement::new("span")
            .class("hk-pagination-size-selector-label")
            .child(VNode::Text(VText::new(&label))),
    )));
    wrapper = wrapper.child(VNode::Element(Box::new(select)));
    VNode::Element(Box::new(wrapper))
}

#[component]
pub fn Pagination(props: PaginationProps) -> Element {
    let disabled = props.disabled;
    let display_size = props.page_size.unwrap_or(PAGINATION_DEFAULT_PAGE_SIZE);

    let mut root = VElement::new("nav")
        .class(pagination_root_classes(props.size))
        .attr(
            "aria-label",
            t("components.hk.pagination.ariaLabel", "Pagination"),
        );

    if props.show_total
        && let (Some(total), Some(_)) = (props.total, props.page_size)
    {
        let template = t(
            "components.hk.pagination.totalRange",
            "{start}–{end} of {total}",
        );
        let text = template
            .replace(
                "{start}",
                &pagination_total_start(props.page, total, display_size).to_string(),
            )
            .replace(
                "{end}",
                &pagination_total_end(props.page, total, display_size).to_string(),
            )
            .replace("{total}", &total.to_string());
        root = root.child(VNode::Element(Box::new(
            VElement::new("div")
                .class("hk-pagination-total")
                .child(VNode::Text(VText::new(&text))),
        )));
    }

    if props.show_sizer {
        root = root.child(sizer_node(
            display_size,
            disabled,
            t("components.hk.pagination.perPage", "Per page"),
            props.on_size_change.clone(),
        ));
    }

    let mut pages = VElement::new("div").class("hk-pagination-pages");
    pages = pages.child(arrow_button(
        "prev",
        t("components.hk.pagination.previous", "Previous page"),
        disabled || props.page <= 1,
        chevron_left_markup(),
        props.on_page_change.clone(),
        props.page.saturating_sub(1),
    ));
    for mark in pagination_page_marks(props.page, props.page_count, props.siblings) {
        pages = pages.child(page_mark_node(
            mark,
            props.page,
            disabled,
            props.on_page_change.clone(),
        ));
    }
    pages = pages.child(arrow_button(
        "next",
        t("components.hk.pagination.next", "Next page"),
        disabled || props.page >= props.page_count,
        chevron_right_markup(),
        props.on_page_change.clone(),
        props.page + 1,
    ));
    root = root.child(VNode::Element(Box::new(pages)));

    VNode::Element(Box::new(root))
}

impl StyledComponent for PaginationComponent {
    fn styles() -> &'static str {
        // The canonical Vue sheet, compiled verbatim (no_hash keeps the
        // `.hk-pagination*` names literal so this CSS matches the Vue build).
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkPagination.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "pagination"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Fire a `click` at the first element tagged `tag` whose class contains
    /// `class_part` and that carries a click listener (the way a press lands on
    /// a button; `press_on` fires mousedown, which a click-only control does
    /// not hear).
    fn click_on(node: &VNode, tag: &str, class_part: &str) -> bool {
        match node {
            VNode::Element(element) => {
                if element.tag == tag
                    && element.class.to_string().contains(class_part)
                    && let Some(handler) = element.event_handlers.get("click")
                {
                    handler.borrow_mut()(Box::new(MouseEvent::default()) as Box<dyn EventData>);
                    return true;
                }
                element
                    .children
                    .iter()
                    .any(|child| click_on(child, tag, class_part))
            }
            VNode::Fragment(children) => children
                .iter()
                .any(|child| click_on(child, tag, class_part)),
            _ => false,
        }
    }

    #[test]
    fn pagination_defaults_match_the_vue_props() {
        // Vue requires page/pageCount; the mirror's Default is the degenerate
        // single-page bar. Everything optional is off, exactly Vue's defaults.
        let props = PaginationProps {
            page: 1,
            page_count: 1,
            ..Default::default()
        };
        assert_eq!(props.total, None);
        assert_eq!(props.page_size, None);
        assert!(!props.disabled);
        assert_eq!(props.size, PaginationSize::Medium);
        assert!(!props.show_total);
        assert!(!props.show_sizer);
        assert_eq!(props.siblings, 1);
        assert!(props.on_page_change.is_none());
        assert!(props.on_size_change.is_none());
    }

    #[test]
    fn pagination_page_marks_follow_the_vue_window() {
        // Middle page inside a short run: no folding at all.
        let plain: Vec<u32> = pagination_page_marks(3, 5, 1)
            .iter()
            .filter_map(|mark| match mark {
                PageMark::Page(p) => Some(*p),
                _ => None,
            })
            .collect();
        assert_eq!(plain, vec![1, 2, 3, 4, 5]);
        assert!(
            !pagination_page_marks(3, 5, 1)
                .iter()
                .any(|mark| matches!(mark, PageMark::EllipsisLeft | PageMark::EllipsisRight))
        );
        // Page 5 of 20: pages 1–3 fold left, 16–20 fold right.
        let marks = pagination_page_marks(5, 20, 1);
        let pages: Vec<u32> = marks
            .iter()
            .filter_map(|mark| match mark {
                PageMark::Page(p) => Some(*p),
                _ => None,
            })
            .collect();
        assert_eq!(pages, vec![1, 4, 5, 6, 20]);
        assert_eq!(
            marks
                .iter()
                .filter(|mark| **mark == PageMark::EllipsisLeft)
                .count(),
            1
        );
        assert_eq!(
            marks
                .iter()
                .filter(|mark| **mark == PageMark::EllipsisRight)
                .count(),
            1
        );
    }

    #[test]
    fn pagination_page_marks_never_fold_the_current_page_away() {
        // The regression the pure function exists for: a window sliding past
        // the anchor edge used to duplicate page 1 and swallow the current
        // page (a collapsed range that never reached the current one).
        let marks = pagination_page_marks(10, 30, 2);
        let pages: Vec<u32> = marks
            .iter()
            .filter_map(|mark| match mark {
                PageMark::Page(p) => Some(*p),
                _ => None,
            })
            .collect();
        assert_eq!(pages, vec![1, 8, 9, 10, 11, 12, 30]);
        assert!(marks.contains(&PageMark::EllipsisLeft));
        assert!(marks.contains(&PageMark::EllipsisRight));
        // Page 1 of 1: the degenerate run renders exactly one square, never
        // the anchor twice.
        let degenerate: Vec<u32> = pagination_page_marks(1, 1, 1)
            .iter()
            .filter_map(|mark| match mark {
                PageMark::Page(p) => Some(*p),
                _ => None,
            })
            .collect();
        assert_eq!(degenerate, vec![1]);
    }

    #[test]
    fn pagination_sizer_options_join_the_host_size_in_order() {
        assert_eq!(pagination_sizer_options(10), vec![10, 20, 50, 100]);
        // A host size the list does not carry joins its place in order.
        assert_eq!(pagination_sizer_options(25), vec![10, 20, 25, 50, 100]);
    }

    #[test]
    fn pagination_total_window_is_clamped_at_both_ends() {
        assert_eq!(pagination_total_start(2, 47, 10), 11);
        assert_eq!(pagination_total_end(2, 47, 10), 20);
        assert_eq!(pagination_total_end(5, 47, 10), 47);
        assert_eq!(pagination_total_start(1, 0, 10), 0);
    }

    #[test]
    fn pagination_root_classes_carry_the_size_rung() {
        assert_eq!(
            pagination_root_classes(PaginationSize::Medium),
            "hk-pagination hk-pagination-md"
        );
        assert_eq!(
            pagination_root_classes(PaginationSize::Small),
            "hk-pagination hk-pagination-sm"
        );
        assert_eq!(
            pagination_root_classes(PaginationSize::Large),
            "hk-pagination hk-pagination-lg"
        );
    }

    #[test]
    fn pagination_styles_come_from_the_canonical_vue_sheet() {
        let css = PaginationComponent::styles();
        for class in [
            ".hk-pagination",
            ".hk-pagination-total",
            ".hk-pagination-size-selector",
            ".hk-pagination-size-select",
            ".hk-pagination-pages",
            ".hk-pagination-item",
            ".hk-pagination-active",
            ".hk-pagination-prev",
            ".hk-pagination-next",
            ".hk-pagination-ellipsis",
        ] {
            assert!(
                css.contains(class),
                "pagination css must carry the vue class {class:?}"
            );
        }
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored pagination sheet"
        );
    }

    #[test]
    fn pagination_render_contract() {
        let html = Pagination(PaginationProps {
            page: 2,
            page_count: 5,
            ..Default::default()
        })
        .render_to_html();

        for needle in [
            // The bar is a named navigation landmark.
            "class=\"hk-pagination hk-pagination-md\"",
            "aria-label=\"Pagination\"",
            // The prev arrow is LIVE at page 2 (disabled only at page 1); the
            // run carries the last-page anchor.
            "aria-label=\"Previous page\" type=\"button\" class=\"hk-pagination-item hk-pagination-prev\"",
            "aria-label=\"Next page\" type=\"button\" class=\"hk-pagination-item hk-pagination-next\"",
            // The active square is marked with the aria-current page token.
            "aria-current=\"page\" type=\"button\" class=\"hk-pagination-item hk-pagination-active\"",
            ">2<",
            ">5<",
            // The ellipsis mark sits between the window and the anchor.
            "<span aria-hidden=\"true\" class=\"hk-pagination-ellipsis\">\u{2026}</span>",
            // The arrows carry the rung-sized lucide glyph, no inline size.
            "lucide lucide-chevron-left-icon lucide-chevron-left",
            "lucide lucide-chevron-right-icon lucide-chevron-right",
            "hk-pagination-glyph",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // No legacy spellings from the retired crate bar.
        assert!(!html.contains("disabled=\"disabled\""), "{html}");
        assert!(!html.contains("hk-pagination-jump"), "{html}");
    }

    #[test]
    fn pagination_first_page_disables_the_prev_arrow_only() {
        let html = Pagination(PaginationProps {
            page: 1,
            page_count: 5,
            ..Default::default()
        })
        .render_to_html();
        assert!(
            html.contains("aria-label=\"Previous page\" disabled=\"\" type=\"button\" class=\"hk-pagination-item hk-pagination-prev\""),
            "{html}"
        );
        assert!(!html.contains("aria-label=\"Next page\" disabled=\"\" type=\"button\" class=\"hk-pagination-item hk-pagination-next\""), "{html}");
    }

    #[test]
    fn pagination_last_page_disables_the_next_arrow_only() {
        let html = Pagination(PaginationProps {
            page: 5,
            page_count: 5,
            ..Default::default()
        })
        .render_to_html();
        assert!(
            html.contains("aria-label=\"Next page\" disabled=\"\" type=\"button\" class=\"hk-pagination-item hk-pagination-next\""),
            "{html}"
        );
        assert!(!html.contains("aria-label=\"Previous page\" disabled=\"\" type=\"button\" class=\"hk-pagination-item hk-pagination-prev\""), "{html}");
    }

    #[test]
    fn pagination_disabled_refuses_every_control() {
        let html = Pagination(PaginationProps {
            page: 3,
            page_count: 5,
            disabled: true,
            show_sizer: true,
            ..Default::default()
        })
        .render_to_html();
        // Every button and the sizer select carry the presence-form disabled.
        assert!(
            !html.contains("aria-label=\"Previous page\" type=\"button\""),
            "{html}"
        );
        assert!(
            !html.contains("aria-label=\"Next page\" type=\"button\""),
            "{html}"
        );
        assert!(
            !html.contains("aria-current=\"page\" type=\"button\""),
            "{html}"
        );
        assert!(
            html.contains("<select disabled=\"\" class=\"hk-pagination-size-select\">"),
            "{html}"
        );
    }

    #[test]
    fn pagination_total_readout_renders_the_window() {
        let html = Pagination(PaginationProps {
            page: 2,
            page_count: 5,
            total: Some(47),
            page_size: Some(10),
            show_total: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("hk-pagination-total"), "{html}");
        assert!(html.contains("11–20 of 47"), "{html}");
    }

    #[test]
    fn pagination_sizer_marks_the_chosen_option_selected() {
        let html = Pagination(PaginationProps {
            page: 1,
            page_count: 5,
            show_sizer: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("hk-pagination-size-selector"), "{html}");
        assert!(html.contains("Per page"), "{html}");
        assert!(
            html.contains("<option selected=\"\" value=\"10\">10</option>"),
            "{html}"
        );
        assert!(html.contains("value=\"100\""), "{html}");
        // The chosen option is marked `selected` (serialized HTML is right);
        // the control itself carries no `value` attribute, exactly what
        // Vue's SSR writes for a plain `<select>`.
        assert!(
            html.contains("<select class=\"hk-pagination-size-select\">"),
            "{html}"
        );
    }

    #[test]
    fn pagination_size_change_fires_the_handler() {
        let sizes = std::rc::Rc::new(std::cell::RefCell::new(Vec::<u32>::new()));
        let seen = sizes.clone();
        let html_node = Pagination(PaginationProps {
            page: 1,
            page_count: 5,
            show_sizer: true,
            on_size_change: Some(EventHandler::new(move |size: u32| {
                seen.borrow_mut().push(size);
            })),
            ..Default::default()
        });
        assert!(
            crate::testing::commit_on(&html_node, "select", "hk-pagination-size-select", "50"),
            "the sizer must carry its change listener"
        );
        assert_eq!(sizes.borrow().as_slice(), &[50]);
    }

    #[test]
    fn pagination_page_clicks_fire_the_handler_with_the_target_page() {
        let pages = std::rc::Rc::new(std::cell::RefCell::new(Vec::<u32>::new()));
        let seen = pages.clone();
        let node = Pagination(PaginationProps {
            page: 2,
            page_count: 5,
            on_page_change: Some(EventHandler::new(move |page: u32| {
                seen.borrow_mut().push(page);
            })),
            ..Default::default()
        });
        // The window on page 2 of 5 renders 1–3 plus the last anchor; press
        // page 3's square and the next arrow.
        assert!(
            click_on(&node, "button", "hk-pagination-active"),
            "the active square must carry its click listener"
        );
        assert!(
            click_on(&node, "button", "hk-pagination-next"),
            "the next arrow must carry its click listener"
        );
        assert_eq!(pages.borrow().as_slice(), &[2, 3]);
    }

    #[test]
    fn pagination_component_name() {
        assert_eq!(PaginationComponent::name(), "pagination");
    }
}
