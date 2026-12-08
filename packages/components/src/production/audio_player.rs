// packages/components/src/production/audio_player.rs
// Audio player component

use hikari_palette::classes::{AudioPlayerClass, ClassesBuilder, UtilityClass};

use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct AudioPlayerComponent;

#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum AudioPlayerSize {
    #[default]
    Medium,
    Small,
    Large,
}

/// Props for the AudioPlayer component
#[define_props]
pub struct AudioPlayerProps {
    pub src: String,
    pub title: Option<String>,
    pub artist: Option<String>,
    pub cover: Option<String>,
    #[default(false)]
    pub autoplay: bool,
    #[default(true)]
    pub controls: bool,
    #[default(false)]
    pub loop_: bool,
    #[default(false)]
    pub muted: bool,
    pub size: AudioPlayerSize,
    #[default(String::default())]
    pub class: String,
    #[default(String::default())]
    pub style: String,
}

#[component]
pub fn AudioPlayer(props: AudioPlayerProps) -> Element {
    let size_class = match props.size {
        AudioPlayerSize::Small => AudioPlayerClass::Sm,
        AudioPlayerSize::Medium => AudioPlayerClass::Md,
        AudioPlayerSize::Large => AudioPlayerClass::Lg,
    };

    let container_classes = ClassesBuilder::new()
        .add(AudioPlayerClass::Container)
        .add(size_class)
        .add_raw(&props.class)
        .build();

    rsx! {
        div { class: container_classes, style: props.style,

            // Cover and info section
            div { class: AudioPlayerClass::Header.as_class(),
                if let Some(cover) = &props.cover {
                    div { class: AudioPlayerClass::Cover.as_class(),
                        img {
                            src: cover,
                            alt: props.title.as_deref().unwrap_or("Audio cover"),
                            class: AudioPlayerClass::CoverImage.as_class(),
                        }
                    }
                }

                div { class: AudioPlayerClass::Info.as_class(),
                    if let Some(title) = &props.title {
                        div { class: AudioPlayerClass::Title.as_class(), "{title}" }
                    }
                    if let Some(artist) = &props.artist {
                        div { class: AudioPlayerClass::Artist.as_class(), "{artist}" }
                    }
                }
            }

            // Audio element with native controls
            audio {
                class: AudioPlayerClass::Audio.as_class(),
                src: props.src,
                autoplay: props.autoplay,
                controls: props.controls,
                r#loop: props.loop_,
                muted: props.muted,
            }
        }
    }
}

impl StyledComponent for AudioPlayerComponent {
    fn styles() -> &'static str {
        // The sheet compiles the vendored HkAudioPlayer.scss mirror (the
        // empty_state.rs form) — the same rules the inline string carried,
        // verified per selector against the Rust geometry before the
        // wiring (21/21, order and declarations included).
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkAudioPlayer.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "audio-player"
    }
}
