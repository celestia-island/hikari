// packages/components/src/display/tag.rs
// Tag component

use hikari_palette::classes::{
    AlignItems, ClassesBuilder, Display, Flex, Gap, TagClass, UtilityClass,
};

use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct TagComponent;

/// Tag variant determining visual style
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum TagVariant {
    #[default]
    Default,
    Primary,
    Success,
    Warning,
    Danger,
    Info,
}

#[define_props]
pub struct TagProps {
    pub variant: TagVariant,
    pub closable: bool,
    pub on_close: Option<EventHandler<MouseEvent>>,
    pub class: String,
    pub style: String,
    pub children: Element,
}

#[component]
pub fn Tag(props: TagProps) -> Element {
    let variant_class = match props.variant {
        TagVariant::Default => TagClass::Default,
        TagVariant::Primary => TagClass::Primary,
        TagVariant::Success => TagClass::Success,
        TagVariant::Warning => TagClass::Warning,
        TagVariant::Danger => TagClass::Danger,
        TagVariant::Info => TagClass::Info,
    };

    let tag_classes = ClassesBuilder::new()
        .add(Display::InlineFlex)
        .add(Flex::Flex1)
        .add(AlignItems::Center)
        .add(Gap::Gap2)
        .add(TagClass::Tag)
        .add(variant_class)
        .add_raw(&props.class)
        .build();

    rsx! {
        span { class: tag_classes, style: props.style,

            {props.children}

            if props.closable {
                // Vue's chip × is the STANDARD icon button at the S16 rung
                // (`HkTag.tsx`: `<HkIconButton class="hk-tag-close" size={16}
                // variant="ghost">` with `{{ icon: () => <X/> }}`), so its box
                // (16px) and the glyph's (12px — `--hi-icon-button-icon-size:
                // var(--hi-icon-size-xs)` on the S16 rung) both come from that
                // component's sheet. The mirror builds the same cell here
                // because this is the legacy Rust chip: `button.hk-tag-close`
                // keeps the seat class the sheet's `.hk-tag-close` rule pads,
                // and the glyph carries NO size of its own — the ladder owns
                // it (see the StyledComponent impl below, which ships the
                // icon-button rules for exactly this control).
                button {
                    "type": "button",
                    class: format!("{} hk-icon-button-16", TagClass::Close.as_class()),
                    onclick: move |e| {
                        if let Some(ref on_close) = props.on_close {
                            on_close.call(e);
                        }
                    },
                    span {
                        class: "hk-icon-button-icon",
                        HkIcon {
                            icon: MdiIcon::Close,
                            size: GlyphSize::Exact(12),
                            mechanism: GlyphMechanism::ParentCss,
                            glyph_box: GlyphBox::Svg,
                            svg_attr_host: false,
                        }
                    }
                }
            }
        }
    }
}

impl StyledComponent for TagComponent {
    fn styles() -> &'static str {
        r#"
.hk-tag {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem 0.5rem;
    font-size: 0.75rem;
    font-weight: 500;
    line-height: 1;
    border-radius: var(--radius-sm, 4px);
    border: 1px solid transparent;
    transition: all 0.2s ease;
}

/* Status families ride the theme palette channels (2026-10-19 color
 * audit: these were a hardcoded tailwind-style palette — success/warning/
 * danger/info never followed a themed palette). info maps to the accent
 * slot, matching focus-brightness/glow's own info treatment. The color-mix
 * alphas keep the original visuals; fallbacks keep themeless rendering. */
.hk-tag-default {
    background-color: color-mix(in srgb, var(--hi-text-secondary, #6b7280) 10%, transparent);
    color: var(--hi-color-text-primary);
    border-color: color-mix(in srgb, var(--hi-text-secondary, #6b7280) 20%, transparent);
}

.hk-tag-default:hover {
    background-color: color-mix(in srgb, var(--hi-text-secondary, #6b7280) 20%, transparent);
}

.hk-tag-primary {
    background-color: color-mix(in srgb, var(--hi-color-primary, #3b82f6) 10%, transparent);
    color: var(--hi-color-primary);
    border-color: color-mix(in srgb, var(--hi-color-primary, #3b82f6) 30%, transparent);
}

.hk-tag-primary:hover {
    background-color: color-mix(in srgb, var(--hi-color-primary, #3b82f6) 20%, transparent);
    box-shadow: 0 0 8px color-mix(in srgb, var(--hi-color-primary, #3b82f6) 30%, transparent);
}

.hk-tag-success {
    background-color: color-mix(in srgb, var(--hi-success, #1f6530) 10%, transparent);
    color: var(--hi-success-fg, #1f6530);
    border-color: color-mix(in srgb, var(--hi-success, #1f6530) 30%, transparent);
}

.hk-tag-success:hover {
    background-color: color-mix(in srgb, var(--hi-success, #1f6530) 20%, transparent);
    box-shadow: 0 0 8px color-mix(in srgb, var(--hi-success, #1f6530) 30%, transparent);
}

.hk-tag-warning {
    background-color: color-mix(in srgb, var(--hi-warning, #894800) 10%, transparent);
    color: var(--hi-warning-fg, #894800);
    border-color: color-mix(in srgb, var(--hi-warning, #894800) 30%, transparent);
}

.hk-tag-warning:hover {
    background-color: color-mix(in srgb, var(--hi-warning, #894800) 20%, transparent);
    box-shadow: 0 0 8px color-mix(in srgb, var(--hi-warning, #894800) 30%, transparent);
}

.hk-tag-danger {
    background-color: color-mix(in srgb, var(--hi-danger, #a62937) 10%, transparent);
    color: var(--hi-danger-fg, #a62937);
    border-color: color-mix(in srgb, var(--hi-danger, #a62937) 30%, transparent);
}

.hk-tag-danger:hover {
    background-color: color-mix(in srgb, var(--hi-danger, #a62937) 20%, transparent);
    box-shadow: 0 0 8px color-mix(in srgb, var(--hi-danger, #a62937) 30%, transparent);
}

.hk-tag-info {
    background-color: color-mix(in srgb, var(--hi-info, #006274) 10%, transparent);
    color: var(--hi-info-fg, #006274);
    border-color: color-mix(in srgb, var(--hi-info, #006274) 30%, transparent);
}

.hk-tag-info:hover {
    background-color: color-mix(in srgb, var(--hi-info, #006274) 20%, transparent);
    box-shadow: 0 0 8px color-mix(in srgb, var(--hi-info, #006274) 30%, transparent);
}

.hk-tag-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    margin-left: 4px;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: 50%;
    color: inherit;
    font-size: 16px;
    line-height: 1;
    cursor: pointer;
    opacity: 0.6;
    transition: all 0.2s ease;
}

.hk-tag-close:hover {
    opacity: 1;
    background-color: rgba(0, 0, 0, 0.1);
}

/* The chip ✕ is the standard S16 icon button (see the render site): this chip
 * is the legacy Rust original, so it does not mount the mirrored component
 * and its sheet would otherwise never reach the control. These are the
 * mirror's OWN rules, copied verbatim from the vendored
 * `HkIconButtonVars.scss` / `HkIconButton.scss` — the size ladder plus the
 * slot cell — so the glyph draws at the same `--hi-icon-button-icon-size`
 * (`var(--hi-icon-size-xs)`, 12px) and moves with the theme that retunes it,
 * exactly as on the Vue side. `.hk-tag-close` (above) still owns the seat
 * padding and the hover ink. Drift guard:
 * `tests/hkicon_exact_channel_tests.rs` compares these declarations with
 * the vendored sheets. */
.hk-tag-close.hk-icon-button-16 {
    --hi-icon-button-size: 16px;
    --hi-icon-button-icon-size: var(--hi-icon-size-xs);
}

.hk-tag-close > .hk-icon-button-icon {
    width: var(--hi-icon-button-icon-size);
    height: var(--hi-icon-button-icon-size);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    line-height: 0;
}

.hk-tag-close > .hk-icon-button-icon > svg {
    width: var(--hi-icon-button-icon-size);
    height: var(--hi-icon-button-icon-size);
    display: block;
}
"#
    }

    fn name() -> &'static str {
        "tag"
    }
}
