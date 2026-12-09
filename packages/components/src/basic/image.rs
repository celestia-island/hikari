// hikari-components/src/basic/image.rs
//! Brand logo image.
//!
//! The generic `Image` component (fit modes, loading placeholder, responsive
//! wrapper) is retired — the 2026-12 no-caller sweep found zero users and the
//! parity ruling removes both sides. What stays is [`Logo`], the one face the
//! `logo-rust.md` teaching page renders; its classes still live in
//! `styles/components/image.scss`.

use hikari_palette::classes::{ClassesBuilder, ImageClass};

use crate::prelude::*;
use crate::style_builder::{CssProperty, StyleStringBuilder};

#[component]
pub fn Logo(
    src: String,

    #[props(default = "Logo".to_string())] alt: String,

    #[props(default = 40)] height: u32,

    #[props(default = 160)] max_width: u32,

    #[props(default)] class: String,
) -> Element {
    let style = StyleStringBuilder::new()
        .add_px(CssProperty::Height, height)
        .add_px(CssProperty::MaxWidth, max_width)
        .add(CssProperty::Width, "auto")
        .add(CssProperty::ObjectFit, "contain")
        .build_clean();

    let classes = ClassesBuilder::new()
        .add(ImageClass::Logo)
        .add_raw(&class)
        .build();

    rsx! {
        img {
            class: classes,
            src,
            alt,
            style,
        }
    }
}
