// hi-components/src/navigation/expansion_panel.rs
// ExpansionPanel — mirror of the canonical Vue `HkExpansionPanel`: the
// collapsible section shell (header row + chevron + body).
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkExpansionPanel.scss`, vendored under
// `src/styles/vue-mirror/`), compiled with `no_hash`.
//
//   details.hk-expansion-panel [data-open] [open] [data-disabled]   (W289: native fold)
//     summary.hk-expansion-panel-header [aria-expanded] [aria-disabled?] [tabindex=-1 when disabled]
//       div.hk-expansion-panel-header-text
//         {title slot | span.hk-expansion-panel-title}
//         {subtitle slot | span.hk-expansion-panel-subtitle}
//       div.hk-expansion-panel-action?         (stopPropagation wrapper)
//         {action slot}
//       span.hk-expansion-panel-chevron        (aria-hidden, inner HTML chevron)
//     div.hk-expansion-panel-body               (ALWAYS mounted; the sheet
//       div.hk-expansion-panel-content            collapses it via 0fr when
//         div.hk-expansion-panel-content-inner     closed, like Vue's v-show;
//           {children}                             carries the body PADDING —
//                                                  the clip itself stays
//                                                  padding-free or the
//                                                  padding block survives
//                                                  the 0fr track as a
//                                                  residual band)
//
// Deltas vs Vue (documented, not accidental):
//   * the panel is CONTROLLED-only (`open` + `on_open_change`): tairitsu has
//     no per-instance component state (ledger L48), so Vue's uncontrolled
//     `defaultOpen` seed is the host's job (pass the seed as `open`).
//   * the body/content wrappers are ALWAYS mounted (like Vue's `v-show`);
//     the sheet's 0fr->1fr grid animation and overflow clipping key off them.

use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct ExpansionPanelComponent;

const CHEVRON_DOWN_SVG: &str = r#"<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>"#;

#[define_props]
pub struct ExpansionPanelProps {
    /// Controlled open state (Vue: `modelValue`; the uncontrolled seed is the
    /// host's job — see the header delta).
    #[default]
    pub open: bool,

    /// Header title (plain string; callers resolve i18n themselves, like Vue).
    #[default]
    pub title: String,

    /// Optional secondary header line.
    pub subtitle: Option<String>,

    /// Disable the toggle (body stays in its current state).
    #[default]
    pub disabled: bool,

    /// Fired with the NEXT open state on a header press (Vue emits
    /// `update:modelValue` then `toggle`; the mirror folds both into one).
    pub on_open_change: Option<EventHandler<bool>>,

    /// Title slot (wins over the `title` string, like Vue's slot precedence).
    pub title_slot: Option<Element>,

    /// Subtitle slot (wins over the `subtitle` string).
    pub subtitle_slot: Option<Element>,

    /// Trailing action row; its clicks never toggle the panel.
    pub action: Option<Element>,

    pub children: Element,
}

#[component]
pub fn ExpansionPanel(props: ExpansionPanelProps) -> Element {
    // The fold is NATIVE <details>/<summary> (W289, the JsonTree decision):
    // the docs pages embed render_to_html() statically — no runtime
    // dispatches the tairitsu handlers there — so the disclosure must fold
    // without a host event loop, keyboard interaction included.
    // props.open seeds the initial frame. `on_open_change` rides the
    // summary's own `onclick` WITHOUT stopping the native toggle (the
    // #2215 p5 path): a static docs page drops the handler and folds
    // natively; a runtime host still receives the NEXT state (`!open` —
    // the browser has just flipped `open`) and re-renders its controlled
    // frame, which also re-syncs data-open / aria-expanded.
    // The disabled state rides data-disabled/aria-disabled plus the
    // sheet's pointer-events rule on the summary — HTML has no disabled
    // attribute for details/summary — AND `tabindex="-1"` so the header
    // leaves the Tab order: pointer-events alone never stopped the
    // keyboard (Enter/Space on a focused summary still folds it), while
    // an unfocusable summary cannot be reached that way at all.
    let on_open_change = props.on_open_change.clone();
    let open_before_click = props.open;
    let summary_click = move |_event: MouseEvent| {
        if let Some(handler) = on_open_change.as_ref() {
            handler.call(!open_before_click);
        }
    };
    let title_node = match &props.title_slot {
        Some(slot) => slot.clone(),
        None if !props.title.is_empty() => rsx! {
            span { class: "hk-expansion-panel-title", {props.title.clone()} }
        },
        _ => empty_vnode(),
    };
    let subtitle_node = match &props.subtitle_slot {
        Some(slot) => slot.clone(),
        None => match &props.subtitle {
            Some(subtitle) if !subtitle.is_empty() => rsx! {
                span { class: "hk-expansion-panel-subtitle", {subtitle.clone()} }
            },
            _ => empty_vnode(),
        },
    };

    let action_node = match &props.action {
        Some(action) => rsx! {
            div {
                class: "hk-expansion-panel-action",
                // The action row never toggles the panel (Vue stopPropagation).
                onclick: move |event: MouseEvent| event.stop_propagation(),
                {action.clone()}
            }
        },
        None => empty_vnode(),
    };

    let mut root = VElement::new("details").class("hk-expansion-panel");
    if props.open {
        root = root.attr("data-open", "").attr("open", "");
    }
    if props.disabled {
        root = root.attr("data-disabled", "");
    }

    let mut header = VElement::new("summary")
        .class("hk-expansion-panel-header")
        .attr("aria-expanded", if props.open { "true" } else { "false" });
    if props.disabled {
        header = header.attr("aria-disabled", "true").attr("tabindex", "-1");
    }
    header = header.on_click(summary_click);
    header = header
        .child(rsx! {
            div { class: "hk-expansion-panel-header-text",
                {title_node}
                {subtitle_node}
            }
        })
        .child(action_node)
        .child(rsx! {
            span {
                class: "hk-expansion-panel-chevron",
                "aria-hidden": "true",
                // The chevron is SVG markup: rsx `svg {}` lands in the HTML
                // namespace in this host stack, so it rides innerHTML on a
                // dedicated host (inner_html suppresses children).
                div {
                    style: "display:contents",
                    dangerous_inner_html: CHEVRON_DOWN_SVG,
                }
            }
        });

    root = root.child(VNode::Element(Box::new(header)));
    // Vue ALWAYS renders the two-layer wrapper (body > content); the sheet's
    // 0fr->1fr animation, overflow and visibility rules key off BOTH layers,
    // so the body mounts (closed collapses it) rather than being absent.
    root = root.child(rsx! {
        div { class: "hk-expansion-panel-body",
            div { class: "hk-expansion-panel-content",
                // The inner wrapper carries the sheet's body padding; the
                // clipped grid item stays padding-free (a padded clip keeps
                // its padding block under the 0fr track — the residual band
                // below the closed header, upstream of the Vue mirror).
                div { class: "hk-expansion-panel-content-inner",
                    {props.children.clone()}
                }
            }
        }
    });
    VNode::Element(Box::new(root))
}

impl StyledComponent for ExpansionPanelComponent {
    fn styles() -> &'static str {
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkExpansionPanel.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "expansion-panel"
    }
}

#[cfg(test)]
mod tests {

    use super::*;

    #[test]
    fn expansion_panel_defaults_match_the_vue_props() {
        let props = ExpansionPanelProps::default();
        assert!(!props.open);
        assert_eq!(props.title, "");
        assert!(props.subtitle.is_none());
        assert!(!props.disabled);
        assert!(props.on_open_change.is_none());
    }

    #[test]
    fn expansion_panel_closed_renders_the_header_shell() {
        let html = ExpansionPanel(ExpansionPanelProps {
            title: "Group".to_string(),
            children: rsx! { div { class: "body", "content" } },
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("hk-expansion-panel-title"), "{html}");
        assert!(html.contains(r#"aria-expanded="false""#), "{html}");
        assert!(!html.contains("data-open"), "{html}");
        // Wrappers always mount (Vue v-show); the sheet collapses the body
        // visually when [data-open] is absent.
        assert!(html.contains("hk-expansion-panel-body"), "{html}");
        // The padding wrapper mounts AND is a direct child of the clip (the
        // clip stays padding-free; a wrapper hoisted elsewhere would defeat
        // the collapse fix while this class string still matched).
        assert!(
            html.contains(
                "class=\"hk-expansion-panel-content\"><div class=\"hk-expansion-panel-content-inner\""
            ),
            "{html}"
        );
    }

    #[test]
    fn expansion_panel_open_mounts_the_body() {
        let html = ExpansionPanel(ExpansionPanelProps {
            open: true,
            title: "G".to_string(),
            children: rsx! { div { class: "body", "content" } },
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains(r#"data-open="""#), "{html}");
        assert!(html.contains(r#"aria-expanded="true""#), "{html}");
        // MUT:panel-open-attr — the NATIVE open attribute is the thing the
        // browser folds by; pinned with its leading space so the
        // `data-open=""` substring can never satisfy it (the #2215 S3-1
        // lesson: a bare `open=""` is a false-positive magnet).
        assert!(html.contains(" open=\"\""), "{html}");
        assert!(html.contains("<summary"), "{html}");
        assert!(html.contains("class=\"body\""), "{html}");
        assert!(html.contains("hk-expansion-panel-body"), "{html}");
    }

    #[test]
    fn expansion_panel_closed_carries_no_native_open() {
        let html = ExpansionPanel(ExpansionPanelProps {
            open: false,
            title: "G".to_string(),
            children: empty_vnode(),
            ..Default::default()
        })
        .render_to_html();
        assert!(!html.contains(" open=\"\""), "{html}");
    }

    #[test]
    fn expansion_panel_disabled_marks_the_header() {
        let html = ExpansionPanel(ExpansionPanelProps {
            disabled: true,
            children: empty_vnode(),
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains(r#"aria-disabled="true""#), "{html}");
        assert!(html.contains("disabled"), "{html}");
        assert!(html.contains("data-disabled"), "{html}");
        // MUT:panel-disabled-unfocusable — pointer-events alone never
        // stopped the keyboard (Enter/Space on a focused summary still
        // folds it); the disabled header must also leave the Tab order.
        assert!(html.contains(r#"tabindex="-1""#), "{html}");
    }

    #[test]
    fn expansion_panel_enabled_header_stays_focusable() {
        let html = ExpansionPanel(ExpansionPanelProps {
            disabled: false,
            children: empty_vnode(),
            ..Default::default()
        })
        .render_to_html();
        assert!(!html.contains("tabindex"), "{html}");
    }

    #[test]
    fn expansion_panel_header_toggle_fires_the_next_state() {
        // The #2215 p5 path: the summary's own onclick rides ALONGSIDE the
        // native toggle (never stopping it) so a runtime host still gets
        // on_open_change(!open) and re-renders its controlled frame —
        // without this wiring the callback is dead and the API lies.
        let fired = std::rc::Rc::new(std::cell::Cell::new(None::<bool>));
        let sink = std::rc::Rc::clone(&fired);
        let node = ExpansionPanel(ExpansionPanelProps {
            open: false,
            on_open_change: Some(EventHandler::new(move |next: bool| {
                sink.set(Some(next));
            })),
            children: empty_vnode(),
            ..Default::default()
        });
        fn click_header(node: &Element) -> bool {
            match node {
                VNode::Element(el) => {
                    if el.tag == "summary"
                        && let Some(handler) = el.event_handlers.get("click")
                    {
                        handler.borrow_mut()(
                            Box::new(MouseEvent::default()) as Box<dyn tairitsu_vdom::EventData>
                        );
                        return true;
                    }
                    el.children.iter().any(click_header)
                }
                _ => false,
            }
        }
        assert!(
            click_header(&node),
            "the summary must carry a click handler"
        );
        assert_eq!(
            fired.get(),
            Some(true),
            "a closed panel reports the NEXT state: open"
        );
    }

    #[test]
    fn expansion_panel_fold_is_native_details() {
        // W289: the fold is native <details>/<summary> — a static
        // render_to_html() embed must fold without a runtime, keyboard
        // interaction included. on_open_change stays part of the API for
        // runtime hosts; the static render carries no handlers.
        let closed = ExpansionPanel(ExpansionPanelProps {
            title: "Group".to_string(),
            children: empty_vnode(),
            ..Default::default()
        })
        .render_to_html();
        assert!(closed.contains("<details"), "{closed}");
        assert!(closed.contains("<summary"), "{closed}");
        assert!(
            !closed.contains("open=\"\""),
            "closed carries no open attr: {closed}"
        );
        assert!(!closed.contains("onclick"), "no signal handlers: {closed}");

        let open = ExpansionPanel(ExpansionPanelProps {
            open: true,
            title: "G".to_string(),
            children: empty_vnode(),
            ..Default::default()
        })
        .render_to_html();
        assert!(open.contains("open=\"\""), "{open}");
        assert!(open.contains("<summary"), "{open}");
    }

    #[test]
    fn expansion_panel_styles_come_from_the_canonical_vue_sheet() {
        let css = ExpansionPanelComponent::styles();
        assert!(css.contains(".hk-expansion-panel"), "{css}");
        assert!(!css.contains("CSS generation failed"), "scss failed");
    }
}
