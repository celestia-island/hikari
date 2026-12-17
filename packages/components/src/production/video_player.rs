// packages/components/src/production/video_player.rs
// Video player component
//
// NOTE: This component wraps the native HTML5 video element with
// a flat, minimal container. It uses browser native controls.
// For custom video controls, consider extending this component or
// using libraries like Video.js or Plyr.

use hikari_palette::classes::{ClassesBuilder, VideoPlayerClass};

use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct VideoPlayerComponent;

/// Props for the VideoPlayer component
#[define_props]
pub struct VideoPlayerProps {
    pub src: String,

    #[default(String::default())]
    pub poster: String,

    #[default(false)]
    pub autoplay: bool,

    #[default(true)]
    pub controls: bool,

    #[default(false)]
    pub loop_: bool,

    #[default(false)]
    pub muted: bool,

    #[default(String::default())]
    pub class: String,

    #[default(String::default())]
    pub style: String,
}

#[component]
pub fn VideoPlayer(props: VideoPlayerProps) -> Element {
    let container_classes = ClassesBuilder::new()
        .add(VideoPlayerClass::Container)
        .add_raw(&props.class)
        .build();

    let video_classes = ClassesBuilder::new().add(VideoPlayerClass::Video).build();

    rsx! {
        div { class: container_classes, style: props.style,

            video {
                class: video_classes,
                src: props.src,
                poster: "{props.poster}",
                // Native boolean attributes: present with an empty value when
                // true, omitted when false — the form Vue's SSR writes
                // (HkVideoPlayer.tsx binds the same flags as native attrs).
                autoplay: boolean_attr(props.autoplay),
                controls: boolean_attr(props.controls),
                "loop": boolean_attr(props.loop_),
                muted: boolean_attr(props.muted),

            // Your browser does not support the video tag.
            }
        }
    }
}

impl StyledComponent for VideoPlayerComponent {
    fn styles() -> &'static str {
        // The sheet compiles the vendored HkVideoPlayer.scss mirror (the
        // empty_state.rs form) — the same rules the inline string carried,
        // verified per selector against the Rust geometry before the
        // wiring (4/4, order and declarations included).
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkVideoPlayer.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "video-player"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The media element's native boolean attributes follow Vue's presence
    /// form (`autoplay=""`, omitted when false) — the form `HkVideoPlayer.tsx`
    /// gets from Vue's SSR for the same flags. Raw `bool` props would render
    /// `autoplay="autoplay"`, a value the parity comparator reports.
    #[test]
    fn video_boolean_attributes_use_the_presence_form() {
        let html = VideoPlayer(VideoPlayerProps {
            src: "a.mp4".to_string(),
            autoplay: true,
            controls: true,
            loop_: true,
            muted: true,
            ..VideoPlayerProps::default()
        })
        .render_to_html();
        for name in ["autoplay", "controls", "loop", "muted"] {
            assert!(
                html.contains(&format!(" {name}=\"\"")),
                "missing presence form for {name}: {html}"
            );
            assert!(
                !html.contains(&format!("{name}=\"{name}\"")),
                "raw-identifier form for {name}: {html}"
            );
        }
        let html = VideoPlayer(VideoPlayerProps {
            src: "a.mp4".to_string(),
            controls: false,
            ..VideoPlayerProps::default()
        })
        .render_to_html();
        for name in ["autoplay", "controls", "loop", "muted"] {
            assert!(
                !html.contains(name),
                "{name} must be omitted when false: {html}"
            );
        }
    }
}
