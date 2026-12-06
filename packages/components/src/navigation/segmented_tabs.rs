//! SegmentedTabs — the Rust SSR form of Vue `HkTabs variant="segmented"`.
//!
//! ONE static radiogroup whose DOM is exactly what the Vue component renders
//! before its measurement pass: root `.hk-tabs[data-variant="segmented"]` >
//! `.hk-tabs-list[role="radiogroup"]` > the sliding-indicator node (opaque
//! only once the runtime measures it via `data-ready`) > `role="radio"`
//! triggers carrying `aria-checked`, `data-active` and roving tabindex. The
//! canonical sheet is the vendored mirror of `HkTabs.scss` — both forms ship
//! the same look, so a server-built page shows the family pill from the first
//! byte and the hydrated Vue control replaces it without a visual swap.
//!
//! Static BY DESIGN: no signals, no context, no component state. The selection
//! is CONTROLLED — `active_key` is the only truth, a press reports the picked
//! option's `key` through `on_change` (Vue: `update:modelValue`) and never
//! moves the selection itself, so the host writes the value back. Without an
//! `on_change` handler the node stays the pure render it has always been. A
//! host that needs the interactive control mounts the Vue `HkTabs` (the docs
//! shell re-parents this node's slot to it on boot). Triggers carry their
//! option `key` on `data-key` and any passthrough attributes verbatim (a host
//! hooks its own behaviour with e.g. `data-pane`).

use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct SegmentedTabsComponent;

/// One option of the segmented strip.
#[derive(Clone, PartialEq, Debug, Default)]
pub struct SegmentedTabOption {
    /// Stable option identity (mirrors HkTabs `tabs[].key`).
    pub key: String,
    /// Visible trigger label.
    pub label: String,
    /// Verbatim attribute pairs on this trigger (`("data-pane", "preview")`).
    pub attrs: Vec<(String, String)>,
    /// Disabled triggers render `aria-disabled` + `data-disabled` and are
    /// skipped by the roving tabindex, mirroring HkTabs.
    pub disabled: bool,
}

#[define_props]
pub struct SegmentedTabsProps {
    /// The options, in display order.
    pub items: Vec<SegmentedTabOption>,

    /// The `key` of the active option.
    pub active_key: String,

    /// Accessible name for the radiogroup (mirrors HkTabs `ariaLabel`).
    #[default("".to_string())]
    pub aria_label: String,

    /// Fired when the user activates a navigable (non-disabled) option
    /// (Vue: `update:modelValue`, payload = the option's `key`).
    pub on_change: Option<EventHandler<String>>,

    #[default]
    pub class: String,
}

/// The provenance contract of the emitted DOM, in one place:
///
/// - root: `hk-tabs` + `data-variant="segmented"` (+ the literal
///   `data-tauri-drag-region="false"` the Vue render emits);
/// - track: `hk-tabs-list` + `data-variant="segmented"`, `role="radiogroup"`,
///   `aria-label` only when a name was given;
/// - the indicator node with NO `data-ready` (the sheet keeps it transparent
///   until the runtime has measured a frame);
/// - triggers: `"type"="button"`, `role="radio"`, `aria-checked`,
///   `data-active` on the active one only, `aria-disabled` + `data-disabled`
///   on disabled ones, roving tabindex (`-1` on every non-active option —
///   the active one joins the page tab sequence; when `active_key` matches
///   NO navigable option, the FIRST navigable option takes the tab stop
///   instead, mirroring HkTabs' fallback, so the radiogroup never becomes
///   keyboard-unreachable);
/// - CONTROLLED SELECTION: `active_key` is the only truth and a press never
///   changes it — the trigger's `click` publishes the option's `key` through
///   `on_change` (Vue: `update:modelValue`) and the host writes the value
///   back. The gate is Vue's own, in Vue's order: a `disabled` option
///   publishes nothing, and a re-press of the ALREADY-ACTIVE option publishes
///   nothing either — Vue suppresses that emit UNCONDITIONALLY (`if (tab.key
///   !== props.modelValue)`); the `actions` branch below it toggles the
///   supplement and never reaches `emit`, so it is not an emit exception.
///   With NO `on_change` the render is the pure static node it has always
///   been, byte for byte;
/// - DELIBERATE SUBSET: this form renders no strip-level `disabled`, no
///   `block`/merged/actions surface and no panels — the interactive host
///   (the docs shell) re-parents the slot and replaces it with the live
///   `HkTabs`, which owns all of that. A host wanting those renders the Vue
///   component instead.
///
/// MUT:segmented-static-shape — diverging from any of these (dropping the
/// variant markers, the indicator node, `aria-checked`, the roving tabindex
/// or the passthrough attributes) turns the SSR contract test red.
#[component]
pub fn SegmentedTabs(props: SegmentedTabsProps) -> Element {
    let root_class = if props.class.is_empty() {
        "hk-tabs".to_string()
    } else {
        format!("hk-tabs {}", props.class)
    };

    // HkTabs' fallback (HkTabs.tsx `fallbackTabbableIdx`): when the active key
    // matches no NAVIGABLE option (no match at all, or a disabled one), the
    // FIRST navigable option keeps the tab stop — the radiogroup must never
    // become keyboard-unreachable. Precomputed here so the rsx loop stays a
    // simple comparison.
    let active_is_navigable = props
        .items
        .iter()
        .any(|o| o.key == props.active_key && !o.disabled);
    let tabbable_key = if active_is_navigable {
        props.active_key.clone()
    } else {
        props
            .items
            .iter()
            .find(|o| !o.disabled)
            .map(|o| o.key.clone())
            .unwrap_or_default()
    };

    rsx! {
        div {
            class: root_class,
            "data-variant": "segmented",
            // Same literal the Vue render emits: a tab strip is interactive
            // content, never a window-drag surface.
            "data-tauri-drag-region": "false",

            div {
                class: "hk-tabs-list",
                "data-variant": "segmented",
                role: "radiogroup",
                "aria-label": (!props.aria_label.is_empty()).then_some(props.aria_label.clone()),

                div { class: "hk-tabs-indicator" }

                for option in props.items.iter() {
                    {
                        let active = option.key == props.active_key;
                        // The fallback key is the tab stop when the active key
                        // matched no navigable option (see above).
                        let tabbable = option.key == tabbable_key;
                        // The press outlet (Vue: `update:modelValue`). The
                        // GATE lives here, next to the payload, so a disabled
                        // option, a re-press of the active one, or an absent
                        // handler is a no-op press that still ships the static
                        // node unchanged.
                        let change = props.on_change.clone();
                        let picked_key = option.key.clone();
                        let disabled = option.disabled;
                        // Vue's `onClick` gates on BOTH: `if (disabled)
                        // return;` and `if (tab.key !== props.modelValue)` —
                        // a re-press of the active option emits NOTHING
                        // (unconditionally; the `actions` supplement branch
                        // toggles state and never reaches `emit`).
                        let already_active = option.key == props.active_key;
                        let base = rsx! {
                            button {
                                class: "hk-tabs-trigger",
                                "type": "button",
                                role: "radio",
                                // STRING value on purpose: the rsx bool
                                // shorthand means "attr presence" and would
                                // emit aria-checked="aria-checked".
                                "aria-checked": if active { "true" } else { "false" },
                                "data-active": active.then_some("true"),
                                "aria-disabled": option.disabled.then_some("true"),
                                "data-disabled": option.disabled.then_some("true"),
                                tabindex: if tabbable { None } else { Some("-1") },
                                "data-key": option.key.clone(),
                                onclick: move |_event: MouseEvent| {
                                    if disabled || already_active {
                                        return;
                                    }
                                    if let Some(handler) = change.as_ref() {
                                        handler.call(picked_key.clone());
                                    }
                                },
                                {option.label.clone()}
                            }
                        };
                        // Passthrough attributes ride LAST so a host value can
                        // never be silently overwritten by the mirror's own.
                        match base {
                            VNode::Element(el) => {
                                let mut ve = *el;
                                for (name, value) in &option.attrs {
                                    ve = ve.attr(name, value.as_str());
                                }
                                VNode::Element(Box::new(ve))
                            }
                            other => other,
                        }
                    }
                }
            }
        }
    }
}

impl StyledComponent for SegmentedTabsComponent {
    fn styles() -> &'static str {
        // The canonical Vue sheet, compiled verbatim (no_hash keeps the
        // `.hk-tabs*` names literal so this CSS matches the Vue build).
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkTabs.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "segmented-tabs"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn options() -> Vec<SegmentedTabOption> {
        vec![
            SegmentedTabOption {
                key: "preview".to_string(),
                label: "Preview".to_string(),
                ..Default::default()
            },
            SegmentedTabOption {
                key: "source".to_string(),
                label: "Source".to_string(),
                ..Default::default()
            },
            SegmentedTabOption {
                key: "diff".to_string(),
                label: "Diff".to_string(),
                ..Default::default()
            },
        ]
    }

    /// The trigger carrying `data-key="<key>"` — the element the binding sits
    /// on, found the way a browser finds it (by its own attribute).
    fn trigger<'a>(node: &'a VNode, key: &str) -> &'a VElement {
        fn walk<'a>(node: &'a VNode, key: &str) -> Option<&'a VElement> {
            match node {
                VNode::Element(el) => {
                    if el
                        .attributes
                        .get("data-key")
                        .is_some_and(|value| value == key)
                    {
                        return Some(el);
                    }
                    el.children.iter().find_map(|child| walk(child, key))
                }
                VNode::Fragment(children) => children.iter().find_map(|child| walk(child, key)),
                _ => None,
            }
        }
        walk(node, key).unwrap_or_else(|| panic!("no trigger for key {key:?}"))
    }

    /// A log of every key the `on_change` prop published.
    type Published = std::rc::Rc<std::cell::RefCell<Vec<String>>>;

    fn publishing_prop(sink: &Published) -> Option<EventHandler<String>> {
        let sink = std::rc::Rc::clone(sink);
        Some(EventHandler::new(move |key: String| {
            sink.borrow_mut().push(key);
        }))
    }

    /// Fire one `click` on `el`, panicking when the listener is not bound.
    fn click(el: &VElement) {
        let handler = el
            .event_handlers
            .get("click")
            .expect("the trigger must bind a click listener");
        (handler.borrow_mut())(Box::new(MouseEvent::default()) as Box<dyn EventData>);
    }

    /// MUT:segmented-on-change — the trigger's press outlet IS the prop. With
    /// the binding deleted (`M-1`) `click()` panics on the missing listener;
    /// with the payload moved off the option's own `key` the assertion below
    /// receives the wrong string; with the re-press gate deleted (`M-R`) the
    /// already-active press leaks into the sink and turns the last block red.
    #[test]
    fn segmented_tabs_click_on_a_navigable_option_publishes_its_key() {
        let sink: Published = std::rc::Rc::new(std::cell::RefCell::new(Vec::new()));
        let node = SegmentedTabs(SegmentedTabsProps {
            items: options(),
            active_key: "preview".to_string(),
            on_change: publishing_prop(&sink),
            ..Default::default()
        });
        click(trigger(&node, "source"));
        assert_eq!(
            *sink.borrow(),
            vec!["source".to_string()],
            "the press must publish exactly the picked option's key"
        );
        // A second, different option publishes ITS own key — the payload is
        // per trigger, not a constant lifted out of the loop.
        click(trigger(&node, "diff"));
        assert_eq!(
            *sink.borrow(),
            vec!["source".to_string(), "diff".to_string()],
            "each trigger publishes its own key"
        );
        // …and re-pressing the ACTIVE option publishes NOTHING. Vue
        // suppresses a re-press emit UNCONDITIONALLY (`HkTabs.tsx`: `if
        // (tab.key !== props.modelValue)`; the `actions` branch below it
        // toggles the supplement and never reaches `emit`), so the mirror
        // matches rather than tolerating a same-value write-back.
        click(trigger(&node, "preview"));
        assert_eq!(
            *sink.borrow(),
            vec!["source".to_string(), "diff".to_string()],
            "re-pressing the already-active option must publish nothing"
        );
    }

    /// MUT:segmented-on-change-disabled — the `disabled` gate sits on the same
    /// binding. Delete it (`M-2`) and the disabled trigger publishes like any
    /// other, turning this red.
    #[test]
    fn segmented_tabs_click_on_a_disabled_option_publishes_nothing() {
        let mut items = options();
        items[1].disabled = true;
        let sink: Published = std::rc::Rc::new(std::cell::RefCell::new(Vec::new()));
        let node = SegmentedTabs(SegmentedTabsProps {
            items,
            active_key: "preview".to_string(),
            on_change: publishing_prop(&sink),
            ..Default::default()
        });
        click(trigger(&node, "source"));
        assert!(
            sink.borrow().is_empty(),
            "a disabled option must publish nothing, got {:?}",
            sink.borrow()
        );
        // The gate is PER OPTION, not a strip-wide mute: the enabled neighbour
        // still reports, so a binding that simply never fires is caught too.
        click(trigger(&node, "diff"));
        assert_eq!(
            *sink.borrow(),
            vec!["diff".to_string()],
            "the enabled neighbour still publishes"
        );
    }

    /// MUT:segmented-on-change — with no handler the node stays the pure
    /// static render: a press is a harmless no-op and the markup is the same
    /// string the handler-less render has always produced.
    #[test]
    fn segmented_tabs_without_an_on_change_handler_stays_a_pure_render() {
        let props = SegmentedTabsProps {
            items: options(),
            active_key: "source".to_string(),
            aria_label: "Preview / Source".to_string(),
            ..Default::default()
        };
        assert!(props.on_change.is_none());
        let html = SegmentedTabs(props).render_to_html();
        // The press cannot panic and cannot change anything: the markup after
        // the click is the markup before it, and the selection is untouched.
        let node = SegmentedTabs(SegmentedTabsProps {
            items: options(),
            active_key: "source".to_string(),
            aria_label: "Preview / Source".to_string(),
            ..Default::default()
        });
        for key in ["preview", "source", "diff"] {
            click(trigger(&node, key));
        }
        assert_eq!(
            SegmentedTabs(SegmentedTabsProps {
                items: options(),
                active_key: "source".to_string(),
                aria_label: "Preview / Source".to_string(),
                ..Default::default()
            })
            .render_to_html(),
            html,
            "an unhandled press must leave the render unchanged"
        );
        // The controlled truth still follows `active_key` alone.
        assert_eq!(
            html.matches(r#"aria-checked="true""#).count(),
            1,
            "exactly one checked: {html}"
        );
        assert!(
            html.contains(r#"data-key="source""#),
            "the source trigger is still the rendered one: {html}"
        );
        assert!(
            !html.contains("data-ready"),
            "the indicator stays unmeasured: {html}"
        );
    }
}
