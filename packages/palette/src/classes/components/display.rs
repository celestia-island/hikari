//! Display component classes (Card, Badge, Tag, etc.)

use serde::{Deserialize, Serialize};

use crate::classes::UtilityClass;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum GlowClass {
    Glow,
    GlowWrapper,
    GlowWrapperBlock,
    GlowBlurNone,
    GlowBlurLight,
    GlowBlurMedium,
    GlowBlurHeavy,
    GlowGhost,
    GlowPrimary,
    GlowSecondary,
    GlowDanger,
    GlowSuccess,
    GlowDim,
    GlowSoft,
    GlowBright,
}

impl UtilityClass for GlowClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            GlowClass::Glow => "glow",
            GlowClass::GlowWrapper => "glow-wrapper",
            GlowClass::GlowWrapperBlock => "glow-wrapper-block",
            GlowClass::GlowBlurNone => "glow-blur-none",
            GlowClass::GlowBlurLight => "glow-blur-light",
            GlowClass::GlowBlurMedium => "glow-blur-medium",
            GlowClass::GlowBlurHeavy => "glow-blur-heavy",
            GlowClass::GlowGhost => "glow-ghost",
            GlowClass::GlowPrimary => "glow-primary",
            GlowClass::GlowSecondary => "glow-secondary",
            GlowClass::GlowDanger => "glow-danger",
            GlowClass::GlowSuccess => "glow-success",
            GlowClass::GlowDim => "glow-dim",
            GlowClass::GlowSoft => "glow-soft",
            GlowClass::GlowBright => "glow-bright",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TagClass {
    Tag,
    Default,
    Primary,
    Success,
    Warning,
    Danger,
    Info,
    Close,
}

impl UtilityClass for TagClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            TagClass::Tag => "tag",
            TagClass::Default => "tag-default",
            TagClass::Primary => "tag-primary",
            TagClass::Success => "tag-success",
            TagClass::Warning => "tag-warning",
            TagClass::Danger => "tag-danger",
            TagClass::Info => "tag-info",
            TagClass::Close => "tag-close",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ImageClass {
    ImageContainer,
    Image,
    Logo,
    ImagePlaceholder,
    ImageSkeleton,
    ImageIconPlaceholder,
}

impl UtilityClass for ImageClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            ImageClass::ImageContainer => "image-container",
            ImageClass::Image => "image",
            ImageClass::Logo => "logo",
            ImageClass::ImagePlaceholder => "image-placeholder",
            ImageClass::ImageSkeleton => "image-skeleton",
            ImageClass::ImageIconPlaceholder => "image-icon-placeholder",
        }
    }
}
