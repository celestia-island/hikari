// packages/components/src/display/user_guide.rs
// UserGuide component

use hikari_icons::{Icon, IconProps, MdiIcon};
use hikari_palette::classes::{ClassesBuilder, UserGuideClass, UtilityClass};

use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct UserGuideComponent;

#[derive(Clone, PartialEq, Debug)]
pub struct GuideStep {
    pub target: String,
    pub title: String,
    pub description: String,
    pub placement: GuidePlacement,
}

impl Default for GuideStep {
    fn default() -> Self {
        Self {
            target: String::new(),
            title: String::new(),
            description: String::new(),
            placement: GuidePlacement::Bottom,
        }
    }
}

#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum GuidePlacement {
    #[default]
    Top,
    Bottom,
    Left,
    Right,
}

#[define_props]
pub struct UserGuideProps {
    pub steps: Vec<GuideStep>,

    #[default]
    pub current: usize,

    #[default(true)]
    pub visible: bool,

    #[default(true)]
    pub show_progress: bool,

    #[default(true)]
    pub skippable: bool,

    #[default]
    pub class: String,

    pub on_step_change: Option<EventHandler<usize>>,

    pub on_finish: Option<EventHandler<()>>,

    pub on_skip: Option<EventHandler<()>>,
}

///
#[component]
pub fn UserGuide(props: UserGuideProps) -> Element {
    if !props.visible || props.steps.is_empty() {
        return VNode::empty();
    }

    let current_step = props.current.min(props.steps.len() - 1);
    let total_steps = props.steps.len();
    let is_last_step = current_step == total_steps - 1;
    let is_first_step = current_step == 0;

    let step = &props.steps[current_step];

    let placement_class = match step.placement {
        GuidePlacement::Top => UserGuideClass::PlacementTop,
        GuidePlacement::Bottom => UserGuideClass::PlacementBottom,
        GuidePlacement::Left => UserGuideClass::PlacementLeft,
        GuidePlacement::Right => UserGuideClass::PlacementRight,
    };

    let container_classes = ClassesBuilder::new()
        .add(UserGuideClass::Container)
        .add(placement_class)
        .add_raw(&props.class)
        .build();

    let handle_next = {
        let on_step_change = props.on_step_change.clone();
        let on_finish = props.on_finish.clone();
        let _total = total_steps;
        move |_| {
            if is_last_step {
                if let Some(handler) = on_finish.as_ref() {
                    handler.call(());
                }
            } else if let Some(handler) = on_step_change.as_ref() {
                handler.call(current_step + 1);
            }
        }
    };

    let handle_prev = {
        let on_step_change = props.on_step_change.clone();
        move |_| {
            if !is_first_step && let Some(handler) = on_step_change.as_ref() {
                handler.call(current_step - 1);
            }
        }
    };

    let handle_skip = {
        let on_skip = props.on_skip.clone();
        move |_| {
            if let Some(handler) = on_skip.as_ref() {
                handler.call(());
            }
        }
    };

    // Pre-compute values needed in rsx! blocks
    let counter_text = format!("{} / {}", current_step + 1, total_steps);
    let next_btn_class = format!(
        "{} {}",
        UserGuideClass::NavButton.as_class(),
        UserGuideClass::PrimaryButton.as_class()
    );

    // Pre-build progress dots as Vec<VNode>
    let progress_dots: Vec<VNode> = (0..total_steps)
        .map(|i| {
            let dot_class = if i == current_step {
                format!(
                    "{} {}",
                    UserGuideClass::ProgressDot.as_class(),
                    UserGuideClass::ProgressDotActive.as_class()
                )
            } else {
                UserGuideClass::ProgressDot.as_class()
            };
            rsx! {
                div { class: dot_class }
            }
        })
        .collect();

    // Build overlay and guide separately, then combine as fragment
    let overlay = rsx! {
        div { class: {UserGuideClass::Overlay.as_class()} }
    };

    let progress_section = if props.show_progress && total_steps > 1 {
        rsx! {
            div { class: {UserGuideClass::Progress.as_class()}, {VNode::Fragment(progress_dots)} }
        }
    } else {
        VNode::empty()
    };

    let guide_tooltip = rsx! {
        div { class: container_classes,
            // Arrow
            div { class: {UserGuideClass::Arrow.as_class()} }

            // Content
            div { class: {UserGuideClass::Content.as_class()},
                // Header with step counter
                div { class: {UserGuideClass::Header.as_class()},
                    span { class: {UserGuideClass::Title.as_class()}, "{step.title.clone()}" }
                    if props.show_progress {
                        span { class: {UserGuideClass::Counter.as_class()}, "{counter_text.clone()}" }
                    }
                }

                // Description
                div { class: {UserGuideClass::Description.as_class()}, "{step.description.clone()}" }

                // Footer with controls
                div { class: {UserGuideClass::Footer.as_class()},
                    // Skip button
                    if props.skippable {
                        button {
                            class: {UserGuideClass::SkipButton.as_class()},
                            onclick: handle_skip,
                            "Skip"
                        }
                    }

                    // Navigation
                    div { class: {UserGuideClass::Navigation.as_class()},
                        if !is_first_step {
                            button {
                                class: {UserGuideClass::NavButton.as_class()},
                                onclick: handle_prev,
                                Icon { icon: MdiIcon::ChevronLeft, size: 18 }
                            }
                        }

                        button {
                            class: {next_btn_class.clone()},
                            onclick: handle_next,
                            if is_last_step {
                                "Finish"
                            } else {
                                "Next"
                            }
                            if !is_last_step {
                                Icon { icon: MdiIcon::ChevronRight, size: 18 }
                            }
                        }
                    }
                }
            }

            // Progress dots
            {progress_section}
        }
    };

    VNode::Fragment(vec![overlay, guide_tooltip])
}

impl StyledComponent for UserGuideComponent {
    fn styles() -> &'static str {
        // The sheet compiles the vendored HkUserGuide.scss mirror (the
        // empty_state.rs form) — the same rules the inline string carried,
        // verified per selector against the Rust geometry before the
        // wiring (27/27, the hi-user-guide-fade-in keyframes included).
        // Compiling the sheet also retires the raw-string era's clipped
        // percentage rendering: the progress dots come out round.
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkUserGuide.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "user-guide"
    }
}
