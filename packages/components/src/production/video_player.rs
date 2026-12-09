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
                autoplay: props.autoplay,
                controls: props.controls,
                r#loop: props.loop_,
                muted: props.muted,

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
