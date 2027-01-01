// hi-components/src/data/collapse.rs
// Animated collapse/expand component for tree nodes

use hikari_palette::classes::{ClassesBuilder, CollapseClass};

use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct CollapseComponent;

#[define_props]
#[derive(Debug)]
pub struct CollapseProps {
    #[default]
    pub expanded: bool,

    #[default(200)]
    pub duration: u64,

    #[default(true)]
    pub animated: bool,

    #[default]
    pub class: String,

    pub children: Element,

    pub on_expand: Option<EventHandler<bool>>,
}

#[component]
pub fn Collapse(props: CollapseProps) -> Element {
    // The fold is NATIVE <details>/<summary> (W289, the JsonTree decision):
    // the docs pages embed render_to_html() statically — no runtime
    // dispatches the tairitsu handlers there — so the disclosure must fold
    // without a host event loop, keyboard interaction included.
    // props.expanded seeds the initial frame. `on_expand` rides the
    // summary's own `onclick` WITHOUT stopping the native toggle (the
    // #2215 p5 path): a static docs page drops the handler and folds
    // natively; a runtime host still receives the NEXT state
    // (`!props.expanded` — the browser has just flipped `open`) and
    // re-renders its controlled frame. The arrow's rotation moves to the
    // sheet's [open] rule — an inline transform here would override it.
    let on_expand = props.on_expand.clone();
    let expanded_before_click = props.expanded;
    let summary_click = move |_event: MouseEvent| {
        if let Some(handler) = on_expand.as_ref() {
            handler.call(!expanded_before_click);
        }
    };
    let animation_style = if props.animated {
        format!(
            "transition: max-height {}ms ease-in-out, opacity {}ms ease-in-out;",
            props.duration, props.duration
        )
    } else {
        String::from("")
    };

    // A large max-height for the expanded state (clamped by content height)
    // keeps the animated wrapper's geometry identical to the signal-driven
    // render. The CLOSED state pins nothing inline (W339, seam S1-1): a
    // static docs page folds natively, and the browser's own toggle only
    // removes the details hiding — it never rewrites an inline style, so a
    // frozen `max-height: 0; opacity: 0` would keep the content invisible
    // after the reader opens it. The closed look comes from the sheet's
    // `.hk-collapse-content` base rule plus the details hiding, and the
    // sheet's `details[open]` rule lifts it once the browser opens the
    // group. A runtime host re-renders with the new `expanded` and lands
    // back on the explicit expanded branch below.
    let open_state_style = if props.expanded {
        "max-height: 1000px; opacity: 1;"
    } else {
        ""
    };

    // CollapseClass for the content area
    let content_classes = if props.expanded {
        ClassesBuilder::new()
            .add(CollapseClass::CollapseContent)
            .add(CollapseClass::Expanded)
            .build()
    } else {
        ClassesBuilder::new()
            .add(CollapseClass::CollapseContent)
            .add(CollapseClass::Collapsed)
            .build()
    };

    rsx! {
        details { class: format!("hk-collapse {}", props.class),
            open: props.expanded.then_some(""),

            summary {
                class: "hk-collapse-header",
                style: "cursor: pointer; display: flex; align-items: center; gap: 8px;",
                "aria-expanded": if props.expanded { "true" } else { "false" },
                onclick: summary_click,

                span {
                    class: "hk-collapse-arrow",
                    style: format!(
                        "display: inline-block; transition: transform {}ms ease-in-out;",
                        props.duration,
                    ),
                    "›"
                }

                span { class: "hk-collapse-header-content", {props.children.clone()} }
            }

            div {
                class: content_classes,
                style: format!(
                    "overflow: hidden; {}; {}",
                    open_state_style,
                    animation_style,
                ),

                div { class: "hk-collapse-inner", {props.children.clone()} }
            }
        }
    }
}

impl StyledComponent for CollapseComponent {
    fn styles() -> &'static str {
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkCollapse.scss", no_hash }
            .0
    }

    fn name() -> &'static str {
        "collapse"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_collapse_props_default() {
        let props = CollapseProps::default();
        assert!(!props.expanded);
        assert_eq!(props.duration, 200);
        assert!(props.animated);
        assert!(props.class.is_empty());
        assert!(props.on_expand.is_none());
    }

    #[test]
    fn test_collapse_props_expanded() {
        let props = CollapseProps {
            expanded: true,
            ..Default::default()
        };
        assert!(props.expanded);
    }

    #[test]
    fn test_collapse_props_duration() {
        let props1 = CollapseProps {
            duration: 100,
            ..Default::default()
        };

        let props2 = CollapseProps {
            duration: 500,
            ..Default::default()
        };

        assert_eq!(props1.duration, 100);
        assert_eq!(props2.duration, 500);
    }

    #[test]
    fn test_collapse_props_animated() {
        let props1 = CollapseProps {
            animated: false,
            ..Default::default()
        };

        let props2 = CollapseProps {
            animated: true,
            ..Default::default()
        };

        assert!(!props1.animated);
        assert!(props2.animated);
    }

    #[test]
    fn test_collapse_props_class() {
        let props = CollapseProps {
            class: "custom-class".to_string(),
            ..Default::default()
        };
        assert_eq!(props.class, "custom-class");
    }

    #[test]
    fn test_collapse_props_clone() {
        let props = CollapseProps {
            expanded: true,
            duration: 300,
            animated: true,
            class: "test-class".to_string(),
            on_expand: None,
            children: VNode::empty(),
        };

        let cloned = props.clone();
        assert!(cloned.expanded);
        assert_eq!(cloned.duration, 300);
        assert!(cloned.animated);
        assert_eq!(cloned.class, "test-class");
        assert!(cloned.on_expand.is_none());
    }

    #[test]
    fn test_collapse_props_partial_eq() {
        let props1 = CollapseProps {
            expanded: false,
            duration: 200,
            animated: true,
            class: "test".to_string(),
            on_expand: None,
            children: VNode::empty(),
        };

        let props2 = CollapseProps {
            expanded: false,
            duration: 200,
            animated: true,
            class: "test".to_string(),
            on_expand: None,
            children: VNode::empty(),
        };

        assert_eq!(props1, props2);
    }

    #[test]
    fn test_collapse_props_not_equal() {
        let props1 = CollapseProps {
            expanded: false,
            ..Default::default()
        };

        let props2 = CollapseProps {
            expanded: true,
            ..Default::default()
        };

        assert_ne!(props1, props2);
    }

    #[test]
    fn test_collapse_component_name() {
        assert_eq!(CollapseComponent::name(), "collapse");
    }

    #[test]
    fn test_collapse_fold_is_native_details() {
        // W289: the fold is native <details>/<summary> — a static
        // render_to_html() embed must fold without a runtime, keyboard
        // interaction included. The content rides inside the details in
        // BOTH states (the browser hides it while closed).
        let open = Collapse(CollapseProps {
            expanded: true,
            children: rsx! { div { class: "body", "payload" } },
            ..Default::default()
        })
        .render_to_html();
        assert!(open.contains("<details"), "{open}");
        // MUT:collapse-open-attr — the NATIVE open attribute, pinned with
        // its leading space so aria-expanded / data-open substrings can
        // never satisfy it (a bare "open" was a false-positive magnet).
        assert!(open.contains(" open=\"\""), "{open}");
        assert!(open.contains("<summary"), "{open}");
        assert!(open.contains(r#"aria-expanded="true""#), "{open}");
        assert!(open.contains("hk-collapse-content"), "{open}");
        assert!(open.contains("payload"), "{open}");
        // The static render never serialises handlers (the docs page folds
        // natively); the wiring itself is pinned by the toggle test below.
        assert!(!open.contains("onclick"), "no serialized handlers: {open}");

        let closed = Collapse(CollapseProps {
            children: rsx! { div { class: "body", "payload" } },
            ..Default::default()
        })
        .render_to_html();
        assert!(closed.contains("<details"), "{closed}");
        // Closed carries no NATIVE open attribute (leading-space pin).
        assert!(
            !closed.contains(" open=\"\""),
            "closed carries no open attr: {closed}"
        );
        assert!(closed.contains(r#"aria-expanded="false""#), "{closed}");
        // The content stays in the DOM inside the closed details.
        assert!(closed.contains("hk-collapse-content"), "{closed}");
        assert!(closed.contains("payload"), "{closed}");

        // MUT:collapse-closed-no-frozen-style (W339, seam S1-1) — the closed
        // content wrapper must NOT freeze the closed look inline: the
        // browser's native toggle never rewrites an inline style, so a
        // frozen `max-height: 0; opacity: 0` would keep the body invisible
        // after the reader opens the group on a static page. Pin the whole
        // wrapper start tag so the expanded branch cannot satisfy it.
        let closed_tag_start = closed
            .find("class=\"hk-collapse-content")
            .expect("closed content");
        let closed_tag_end =
            closed_tag_start + closed[closed_tag_start..].find('>').expect("tag end");
        let closed_tag = &closed[closed_tag_start..=closed_tag_end];
        // The serializer strips the space after the colon, so pin the
        // frozen values in both spellings.
        assert!(
            !closed_tag.contains("max-height: 0")
                && !closed_tag.contains("max-height:0")
                && !closed_tag.contains("opacity: 0")
                && !closed_tag.contains("opacity:0"),
            "closed content must not freeze the closed look inline: {closed_tag}"
        );
        // The expanded branch keeps the explicit open geometry inline: a
        // runtime host re-renders through this branch after on_expand.
        let open_tag_start = open
            .find("class=\"hk-collapse-content")
            .expect("open content");
        let open_tag_end = open_tag_start + open[open_tag_start..].find('>').expect("tag end");
        let open_tag = &open[open_tag_start..=open_tag_end];
        assert!(
            open_tag.contains("max-height:1000px") && open_tag.contains("opacity:1"),
            "open content keeps its inline open geometry: {open_tag}"
        );
    }

    #[test]
    fn collapse_header_toggle_fires_on_expand_with_the_next_state() {
        // The #2215 p5 path: the summary's onclick rides ALONGSIDE the
        // native toggle (never stopping it) so a runtime host still gets
        // on_expand(!expanded) and re-renders its controlled frame.
        let fired = std::rc::Rc::new(std::cell::Cell::new(None::<bool>));
        let sink = std::rc::Rc::clone(&fired);
        let node = Collapse(CollapseProps {
            expanded: true,
            on_expand: Some(EventHandler::new(move |next: bool| {
                sink.set(Some(next));
            })),
            children: rsx! { div { class: "body", "payload" } },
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
            Some(false),
            "an expanded collapse reports the NEXT state: collapsed"
        );
    }
}
