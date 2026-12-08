//! # Hikari Icons
//!
//! Lucide glyph data for the Tairitsu framework: the closed [`MdiIcon`] enum
//! (its name is API surface — the variants are the semantic keys) over the
//! lucide geometry the packed `LUC1` archive carries.
//!
//! The drawn shapes are lucide's (ISC — see `THIRD-PARTY-NOTICES`), not
//! Material Design Icons'. Each `MdiIcon` Display string names one lucide
//! glyph through `scripts/icons/lucide_map.py`, and `get()` is keyed by that
//! Display string.
//!
//! ## Usage
//!
//! ```rust,ignore
//! use hikari_icons::{Icon, MdiIcon};
//!
//! rsx! {
//!     Icon { icon: MdiIcon::MoonWaningCrescent, size: 24, class: "text-primary" }
//! }
//! ```
//!
//! ## Icon Shortcuts
//!
//! ```rust,ignore
//! use hikari_icons::mdi;
//!
//! rsx! {
//!     mdi::Moon("w-6 h-6".to_string())
//! }
//! ```

pub mod mdi_minimal;

/// Runtime icon fetching (wasm + `dynamic-fetch = true` in workspace metadata).
///
/// When the consuming workspace sets
/// `[workspace.metadata.hikari.icons].dynamic-fetch = true`, the build script
/// emits `cargo:rustc-cfg=hikari_icons_dynamic_fetch`. On wasm32 builds this
/// module fetches icons over HTTP (RON-encoded, validated, cached); on every
/// other configuration `fetch_and_cache_icon` is a no-op stub returning `None`,
/// so calling it is always safe regardless of build target.
pub mod dynamic_fetch;
pub use dynamic_fetch::fetch_and_cache_icon;
// Re-export MDI icon enum
pub use mdi_minimal::MdiIcon;
#[cfg(feature = "tairitsu")]
use tairitsu_macros::{define_props, rsx};
#[cfg(feature = "tairitsu")]
use tairitsu_vdom::VNode as Element;

// Re-export icon data types. The selected-icon data is generated at build time
// into OUT_DIR (see build.rs) and included here, so no `src/generated/*` needs
// to exist on disk for `cargo fmt` / a fresh checkout to succeed. The module
// file keeps the `mdi_selected.rs` name it has always had: it is `<out_dir>`-local,
// and the enum it feeds is still `MdiIcon`.
pub mod mdi_selected {
    #![allow(non_camel_case_types, non_snake_case, dead_code)]
    include!(concat!(env!("OUT_DIR"), "/mdi_selected.rs"));
}
pub use mdi_selected::{IconData, PathData, SvgElem, get};

/// The fallback glyph: lucide's `circle-question-mark`, drawn with the same
/// lucide frame [`build_svg!`] emits — so the fallback is a shape of the same
/// icon language rather than an MDI fill path (which under `fill="none"`
/// would draw nothing at all).
///
/// Reachability: `get()` resolves all 95 `MdiIcon` variants in the packaged
/// build, so this is reached only when a consumer narrowed
/// `[workspace.metadata.hikari.icons] set` and the selected member was left
/// out of the embedded set.
#[allow(dead_code)]
const DEFAULT_SVG: &str = r#"<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>"#;

/// Icon reference wrapper
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash)]
pub struct IconRef(pub MdiIcon);

impl From<MdiIcon> for IconRef {
    fn from(icon: MdiIcon) -> Self {
        IconRef(icon)
    }
}

impl IconRef {
    /// Get the icon name as a string
    pub fn name(&self) -> String {
        self.0.to_string()
    }
}

/// Build the lucide SVG frame for one [`IconData`]: lucide's `defaultAttributes`
/// set in its order, then the icon's elements as `<tag key="value"/>`.
///
/// The frame is a STROKE frame (`fill="none" stroke="currentColor"`), and the
/// body carries geometry only — the same serialization
/// `hk_components::utils::icon::lucide_svg_markup` wraps around the packed
/// body, so a glyph has one shape across both surfaces.
#[macro_export]
macro_rules! build_svg {
    ($icon_data:expr) => {{
        let data = $icon_data;
        let mut svg = String::from(
            r#"<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">"#,
        );
        for element in data.elements {
            svg.push('<');
            svg.push_str(element.tag);
            for &(key, value) in element.attributes {
                svg.push_str(&format!(" {key}=\"{value}\""));
            }
            svg.push_str("/>");
        }
        svg.push_str("</svg>");
        svg
    }};
}

// ------
// Tairitsu Icon Component
// ------

#[cfg(feature = "tairitsu")]
#[define_props]
pub struct IconProps {
    #[default(MdiIcon::Help)]
    pub icon: MdiIcon,
    #[default(String::new())]
    pub class: String,
    #[default(24)]
    pub size: u32,
    #[default(String::new())]
    pub color: String,
}

#[cfg(feature = "tairitsu")]
#[allow(non_snake_case)]
pub fn Icon(props: IconProps) -> Element {
    let icon_ref = IconRef(props.icon);
    let icon_name = icon_ref.name();
    let icon_data_opt = get(&icon_name);

    let final_svg = if let Some(icon_data) = icon_data_opt {
        build_svg!(icon_data)
    } else {
        String::from(DEFAULT_SVG)
    };

    let full_style = if props.color.is_empty() {
        format!("width:{}px;height:{}px;", props.size, props.size)
    } else {
        format!(
            "width:{}px;height:{}px;color:{};",
            props.size, props.size, props.color
        )
    };

    let full_class = format!("hk-icon {}", props.class);

    rsx! {
        div {
            class: full_class,
            style: full_style,
            dangerous_inner_html: final_svg,
        }
    }
}

// ------
// MDI Icon Shortcuts
// ------

#[cfg(feature = "tairitsu")]
#[allow(non_snake_case)]
pub mod mdi {
    use super::*;

    macro_rules! icon_shortcut {
        ($name:ident, $icon:expr) => {
            pub fn $name(class: String) -> Element {
                Icon(IconProps {
                    icon: $icon,
                    class,
                    ..Default::default()
                })
            }
        };
    }

    icon_shortcut!(Moon, MdiIcon::MoonWaningCrescent);
    icon_shortcut!(Sun, MdiIcon::WhiteBalanceSunny);
    icon_shortcut!(Settings, MdiIcon::Cog);
    icon_shortcut!(Account, MdiIcon::Account);
    icon_shortcut!(Home, MdiIcon::Home);
    icon_shortcut!(Search, MdiIcon::Magnify);
    icon_shortcut!(Close, MdiIcon::Close);
    icon_shortcut!(Check, MdiIcon::Check);
    icon_shortcut!(Menu, MdiIcon::Menu);
    icon_shortcut!(Bell, MdiIcon::BellOutline);
    icon_shortcut!(Star, MdiIcon::Star);
    icon_shortcut!(Heart, MdiIcon::Heart);
    icon_shortcut!(Calendar, MdiIcon::Calendar);
    icon_shortcut!(Clock, MdiIcon::ClockOutline);
    icon_shortcut!(ChevronLeft, MdiIcon::ChevronLeft);
    icon_shortcut!(ChevronRight, MdiIcon::ChevronRight);
    icon_shortcut!(ChevronUp, MdiIcon::ChevronUp);
    icon_shortcut!(ChevronDown, MdiIcon::ChevronDown);
    icon_shortcut!(User, MdiIcon::Account);
    icon_shortcut!(AccountGroup, MdiIcon::AccountGroup);
    icon_shortcut!(X, MdiIcon::Close);
    icon_shortcut!(Award, MdiIcon::TrophyAward);
    icon_shortcut!(Book, MdiIcon::Book);
    icon_shortcut!(Badge, MdiIcon::Alert);
}
