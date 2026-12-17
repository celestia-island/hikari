//! The packed archive (`packages/icons/resources/lucide_icons.dat`) must make
//! icon data available even when the development-time `icons/lucide/*.svg`
//! tree is absent — i.e. in every fresh clone and crates.io build.
//!
//! What the archive carries: a Display-string key, an optional view box and
//! the glyph's SVG child elements. There is no MDI-style `path` any more, so
//! the check is "every element is a self-contained tag with attributes" and
//! "at least one element carries geometry".

#[test]
fn packed_archive_provides_core_icons() {
    for name in [
        "check",
        "close",
        "content-copy",
        "magnify",
        "translate",
        "chevron-down",
        "arrow-up",
    ] {
        let data = hikari_icons::get(name).unwrap_or_else(|| panic!("icon '{name}' missing"));
        assert!(
            !data.elements.is_empty(),
            "icon '{name}' carries no elements — the archive must ship geometry"
        );
        assert!(
            data.path.is_none() && data.paths.is_empty(),
            "icon '{name}' must not carry MDI path fields — its geometry is `elements`"
        );
        let mut draws = false;
        for element in data.elements {
            assert!(!element.tag.is_empty(), "icon '{name}' has an empty tag");
            if element
                .attributes
                .iter()
                .any(|(key, value)| !value.is_empty() && matches!(*key, "d" | "points" | "cx"))
            {
                draws = true;
            }
        }
        assert!(draws, "icon '{name}' has no drawing attribute");
    }
}

#[test]
fn unknown_icons_still_return_none() {
    assert!(hikari_icons::get("definitely-not-an-icon").is_none());
}

/// Every `MdiIcon` Display string resolves: the archive packs all 94 (the 96
/// variants collapse two pairs onto one Display string each). A glyph that
/// silently stops resolving is exactly the failure this archive format is
/// meant to make impossible to miss.
/// MUT:changing a Display string (e.g. `GripVertical` -> a misspelled name)
/// reddens this test — verified by the round-2 mutation lane.
#[test]
fn every_mdi_display_string_resolves() {
    use hikari_icons::MdiIcon;

    let variants = [
        MdiIcon::ChevronLeft,
        MdiIcon::ChevronRight,
        MdiIcon::ChevronUp,
        MdiIcon::ChevronDown,
        MdiIcon::ChevronDoubleRight,
        MdiIcon::ArrowRight,
        MdiIcon::ArrowUp,
        MdiIcon::Menu,
        MdiIcon::Close,
        MdiIcon::Magnify,
        MdiIcon::MagnifyPlus,
        MdiIcon::Cog,
        MdiIcon::Check,
        MdiIcon::ContentCopy,
        MdiIcon::GestureTap,
        MdiIcon::Translate,
        MdiIcon::Microphone,
        MdiIcon::Play,
        MdiIcon::Pause,
        MdiIcon::Stop,
        MdiIcon::VolumeHigh,
        MdiIcon::VolumeMute,
        MdiIcon::Fullscreen,
        MdiIcon::FullscreenExit,
        MdiIcon::FormatBold,
        MdiIcon::FormatItalic,
        MdiIcon::FormatUnderline,
        MdiIcon::FormatAlignLeft,
        MdiIcon::FormatAlignCenter,
        MdiIcon::FormatAlignRight,
        MdiIcon::FormatListNumbered,
        MdiIcon::FormatListBulleted,
        MdiIcon::Alert,
        MdiIcon::AlertTriangle,
        MdiIcon::Information,
        MdiIcon::Help,
        MdiIcon::Bell,
        MdiIcon::BellOutline,
        MdiIcon::Mail,
        MdiIcon::Chat,
        MdiIcon::MessageSquare,
        MdiIcon::DotsHorizontal,
        MdiIcon::GripVertical,
        MdiIcon::Palette,
        MdiIcon::AutoFix,
        MdiIcon::LightningBolt,
        MdiIcon::Package,
        MdiIcon::Home,
        MdiIcon::Image,
        MdiIcon::ViewColumn,
        MdiIcon::ViewDashboard,
        MdiIcon::CubeOutline,
        MdiIcon::Account,
        MdiIcon::User,
        MdiIcon::AccountGroup,
        MdiIcon::Book,
        MdiIcon::Star,
        MdiIcon::Heart,
        MdiIcon::Calendar,
        MdiIcon::ClockOutline,
        MdiIcon::TextBoxEdit,
        MdiIcon::TextBox,
        MdiIcon::CreditCard,
        MdiIcon::Graph,
        MdiIcon::Cursor,
        MdiIcon::Tag,
        MdiIcon::Pencil,
        MdiIcon::Circle,
        MdiIcon::CheckboxMarked,
        MdiIcon::CheckboxMarkedCircle,
        MdiIcon::ToggleSwitch,
        MdiIcon::Minus,
        MdiIcon::Plus,
        MdiIcon::Table,
        MdiIcon::Tree,
        MdiIcon::SourceBranch,
        MdiIcon::Layers,
        MdiIcon::List,
        MdiIcon::Upload,
        MdiIcon::Panel,
        MdiIcon::Maximize2,
        MdiIcon::ChevronsUpDown,
        MdiIcon::Tune,
        MdiIcon::Pulse,
        MdiIcon::Loading,
        MdiIcon::Code,
        MdiIcon::FileEdit,
        MdiIcon::Music,
        MdiIcon::TrophyAward,
        MdiIcon::Marker,
        MdiIcon::SwapHorizontal,
        MdiIcon::ArrowExpandHorizontal,
        MdiIcon::ChartTimeline,
        MdiIcon::BookOpen,
        MdiIcon::MoonWaningCrescent,
        MdiIcon::WhiteBalanceSunny,
    ];
    assert_eq!(variants.len(), 96, "the enum ships 96 variants");

    let mut displays = std::collections::BTreeSet::new();
    for variant in variants {
        let display = variant.to_string();
        displays.insert(display.clone());
        let data = hikari_icons::get(&display)
            .unwrap_or_else(|| panic!("MdiIcon::{variant:?} ('{display}') does not resolve"));
        assert!(
            !data.elements.is_empty(),
            "MdiIcon::{variant:?} ('{display}') resolves to an empty glyph"
        );
    }
    assert_eq!(displays.len(), 94, "two Display strings are shared");
}

/// The archive carries lucide geometry, not MDI geometry: `cog` is 14 children
/// (`settings`: one path + its centre circle, attributes intact), and a
/// `fill="currentColor"` appears only where lucide itself draws a solid dot —
/// the MDI fingerprint (every path filled) is gone.
#[test]
fn packed_geometry_is_lucide_not_mdi() {
    let cog = hikari_icons::get("cog").expect("cog is packed");
    assert_eq!(
        cog.elements.len(),
        2,
        "lucide's `settings` is a path + a circle"
    );
    assert_eq!(cog.elements[1].tag, "circle");
    assert_eq!(
        cog.elements[1].attributes,
        [("cx", "12"), ("cy", "12"), ("r", "3")],
        "the centre circle keeps lucide's attributes, sorted by key"
    );
    assert!(
        cog.elements[0]
            .attributes
            .iter()
            .any(|(key, value)| *key == "d" && value.starts_with("M9.671 4.136a2.34")),
        "the hexagon path is lucide's: {:?}",
        cog.elements[0].attributes
    );

    let solid_dots = |name: &str| -> usize {
        hikari_icons::get(name)
            .unwrap_or_else(|| panic!("{name} is packed"))
            .elements
            .iter()
            .filter(|element| {
                element
                    .attributes
                    .iter()
                    .any(|(key, value)| *key == "fill" && *value == "currentColor")
            })
            .count()
    };
    assert_eq!(solid_dots("palette"), 4, "palette.js fills four dots");
    assert_eq!(solid_dots("tag"), 1, "tag.js fills one dot");
    for stroke_only in ["cog", "check", "alert-outline", "close", "chevron-down"] {
        assert_eq!(
            solid_dots(stroke_only),
            0,
            "{stroke_only} is a pure stroke glyph — a filled element is MDI geometry"
        );
    }
}
