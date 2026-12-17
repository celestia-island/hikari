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
                // Native boolean attributes in Vue's presence form — see
                // HkAudioPlayer.tsx, which binds the same flags as native attrs.
                autoplay: boolean_attr(props.autoplay),
                controls: boolean_attr(props.controls),
                "loop": boolean_attr(props.loop_),
                muted: boolean_attr(props.muted),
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

#[cfg(test)]
mod tests {
    use super::*;

    /// Same presence-form contract as the video player; Vue reference
    /// `HkAudioPlayer.tsx`, which binds `autoplay` / `controls` / `loop` /
    /// `muted` as native attributes.
    #[test]
    fn audio_boolean_attributes_use_the_presence_form() {
        let html = AudioPlayer(AudioPlayerProps {
            src: "a.mp3".to_string(),
            autoplay: true,
            controls: true,
            loop_: true,
            muted: true,
            ..AudioPlayerProps::default()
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
        // The false leg: a raw `bool` would emit `autoplay="false"`, which HTML
        // reads as present — the attribute must be omitted instead.
        let html = AudioPlayer(AudioPlayerProps {
            src: "a.mp3".to_string(),
            controls: false,
            ..AudioPlayerProps::default()
        })
        .render_to_html();
        for name in ["autoplay", "controls", "loop", "muted"] {
            assert!(
                !html.contains(name),
                "{name} must be omitted when false (a raw bool would write `{name}=\"false\"`, which HTML reads as present): {html}"
            );
        }
    }
}
