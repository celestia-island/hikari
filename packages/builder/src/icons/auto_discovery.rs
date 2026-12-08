//! Auto-discovery of icon usage in workspace source code
//!
//! This module scans the workspace for all `MdiIcon` usage and automatically
//! generates a selection list for the build system.
//!
//! The selection is expressed in `MdiIcon` **Display strings** — the keys the
//! packed lucide archive carries, and the only strings `get()` is ever called
//! with. Two patterns are read: `MdiIcon::<Variant>` usages (under
//! `packages/components/src`, `examples/`, `apps/`), resolved through the
//! enum's `Display` impl, and the `mdi::<Shortcut>` helpers of
//! `hikari_icons`, resolved through [`MDI_SHORTCUTS`]. The enum's own Display
//! impl is read too, so the default set covers every member even in a
//! workspace whose sources use none of them.

use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;

use anyhow::{Context, Result};

/// Scanned icon usage information
#[derive(Debug, Clone)]
pub struct IconUsage {
    /// Icons found in use statements like `MdiIcon::Magnify`
    pub icons: HashSet<String>,
    /// File locations where each icon is used
    pub locations: HashMap<String, Vec<String>>,
}

/// Scan the workspace for MdiIcon usage
pub fn scan_icon_usage(workspace_root: &Path) -> Result<IconUsage> {
    let mut icons = HashSet::new();
    let mut locations: HashMap<String, Vec<String>> = HashMap::new();

    // Common package directories to scan
    let scan_dirs = vec![
        workspace_root.join("packages/components/src"),
        workspace_root.join("examples"),
        workspace_root.join("apps"),
    ];

    for scan_dir in &scan_dirs {
        if !scan_dir.exists() {
            continue;
        }

        // Recursively scan for .rs files
        scan_directory(scan_dir, &mut icons, &mut locations)?;
    }

    // Also read the enum's Display impl, so the set covers every member even
    // when the scanned sources use none of them.
    let mdi_minimal_path = workspace_root.join("packages/icons/src/mdi_minimal.rs");
    if mdi_minimal_path.exists() {
        extract_enum_variants(&mdi_minimal_path, &mut icons)?;
    } else {
        icons.extend(variant_displays().values().cloned());
    }

    Ok(IconUsage { icons, locations })
}

/// The `mdi::` shortcut helpers of `hikari_icons` and the Display string each
/// one renders. A shortcut that is not listed stays with the legacy
/// camel-to-kebab guess below; the exported shortcuts are pinned by
/// `shortcut_table_matches_icons_crate` in this module's tests.
pub(crate) const MDI_SHORTCUTS: &[(&str, &str)] = &[
    ("Moon", "moon-waning-crescent"),
    ("Sun", "white-balance-sunny"),
    ("Settings", "cog"),
    ("Account", "account"),
    ("Home", "home"),
    ("Search", "magnify"),
    ("Close", "close"),
    ("Check", "check"),
    ("Menu", "menu"),
    ("Bell", "bell-outline"),
    ("Star", "star"),
    ("Heart", "heart"),
    ("Calendar", "calendar"),
    ("Clock", "clock-outline"),
    ("ChevronLeft", "chevron-left"),
    ("ChevronRight", "chevron-right"),
    ("ChevronUp", "chevron-up"),
    ("ChevronDown", "chevron-down"),
    ("User", "account"),
    ("AccountGroup", "account-group"),
    ("X", "close"),
    ("Award", "trophy-award"),
    ("Book", "book"),
    ("Badge", "alert"),
];

/// Recursively scan directory for Rust files
fn scan_directory(
    dir: &Path,
    icons: &mut HashSet<String>,
    locations: &mut HashMap<String, Vec<String>>,
) -> Result<()> {
    let entries =
        fs::read_dir(dir).with_context(|| format!("Failed to read directory: {:?}", dir))?;

    for entry in entries {
        let entry = entry?;
        let path = entry.path();

        if path.is_dir() {
            // Skip target directory
            if path.file_name().is_some_and(|n| n == "target") {
                continue;
            }
            scan_directory(&path, icons, locations)?;
        } else if path.extension().is_some_and(|e| e == "rs") {
            scan_file(&path, icons, locations)?;
        }
    }

    Ok(())
}

/// Scan a single Rust file for MdiIcon usage
fn scan_file(
    file_path: &Path,
    icons: &mut HashSet<String>,
    locations: &mut HashMap<String, Vec<String>>,
) -> Result<()> {
    let content = fs::read_to_string(file_path)
        .with_context(|| format!("Failed to read file: {:?}", file_path))?;

    // Pattern 1: MdiIcon::<Variant> — resolved to the enum's Display string.
    let variant_pattern = regex::Regex::new(r"MdiIcon::([A-Za-z0-9_]+)")?;
    let mut wanted_variants: Vec<String> = Vec::new();
    for cap in variant_pattern.captures_iter(&content) {
        if let Some(variant) = cap.get(1) {
            wanted_variants.push(variant.as_str().to_owned());
        }
    }
    // Pattern 2: mdi::<Shortcut> helper functions.
    let shortcut_pattern = regex::Regex::new(r"mdi::([A-Za-z0-9_]+)\s*\(")?;
    for cap in shortcut_pattern.captures_iter(&content) {
        if let Some(shortcut) = cap.get(1)
            && let Some(display) = MDI_SHORTCUTS
                .iter()
                .find(|(name, _)| *name == shortcut.as_str())
                .map(|(_, variant)| *variant)
        {
            let display = display.to_owned();
            locations
                .entry(display.clone())
                .or_default()
                .push(format!("{:?}", file_path));
            icons.insert(display);
        }
    }

    for variant in wanted_variants {
        let display = variant_displays()
            .get(&variant)
            .cloned()
            .unwrap_or_else(|| camel_to_kebab(&variant));
        let location = format!("{:?}", file_path);
        locations.entry(display.clone()).or_default().push(location);
        icons.insert(display);
    }

    Ok(())
}

/// `variant → Display string`, parsed once from the enum's `Display` impl.
///
/// Memoised per process: the scan visits every source file, and re-reading the
/// enum for each of them would dominate the build script's runtime.
fn variant_displays() -> &'static HashMap<String, String> {
    static DISPLAYS: OnceLock<HashMap<String, String>> = OnceLock::new();
    DISPLAYS.get_or_init(|| {
        let manifest_dir = std::env::var("CARGO_MANIFEST_DIR").unwrap_or_default();
        let mut candidates = Vec::new();
        let mut current = PathBuf::from(&manifest_dir);
        loop {
            candidates.push(current.join("packages/icons/src/mdi_minimal.rs"));
            match current.parent() {
                Some(parent) if parent != current => current = parent.to_path_buf(),
                _ => break,
            }
        }
        for candidate in candidates {
            if let Ok(content) = fs::read_to_string(&candidate) {
                let mut map = HashMap::new();
                collect_display_pairs(&content, &mut map);
                return map;
            }
        }
        HashMap::new()
    })
}

/// Parse `Variant => write!(f, "display")` lines into `variant → display`.
fn collect_display_pairs(content: &str, out: &mut HashMap<String, String>) {
    let mut in_display_impl = false;
    for line in content.lines() {
        let trimmed = line.trim();
        if trimmed.contains("impl std::fmt::Display for MdiIcon") {
            in_display_impl = true;
            continue;
        }
        if !in_display_impl {
            continue;
        }
        if trimmed == "}" {
            in_display_impl = false;
            continue;
        }
        let Some((lhs, rhs)) = trimmed.split_once("=>") else {
            continue;
        };
        let Some(variant) = lhs.trim().strip_prefix("MdiIcon::") else {
            continue;
        };
        if let Some(display) = extract_icon_from_display(rhs) {
            out.insert(variant.to_owned(), display);
        }
    }
}

/// Add every Display string of the enum to `icons` — the default set covers
/// all members, so a build that auto-discovers nothing still ships them.
fn extract_enum_variants(file_path: &Path, icons: &mut HashSet<String>) -> Result<()> {
    let content = fs::read_to_string(file_path)
        .with_context(|| format!("Failed to read file: {:?}", file_path))?;
    let mut pairs = HashMap::new();
    collect_display_pairs(&content, &mut pairs);
    icons.extend(pairs.into_values());
    Ok(())
}

/// Extract icon name from a Display impl line
fn extract_icon_from_display(line: &str) -> Option<String> {
    // Pattern: write!(f, "chevron-left")
    if let Some(start) = line.find("write!(f, \"") {
        let remaining = &line[start + 11..];
        if let Some(end) = remaining.find("\")") {
            return Some(remaining[..end].to_string());
        }
    }
    None
}

/// Convert CamelCase to kebab-case
/// Example: ChevronLeft -> chevron-left
fn camel_to_kebab(camel: &str) -> String {
    let mut kebab = String::new();
    let mut prev_was_lower = false;

    for (i, c) in camel.chars().enumerate() {
        if c.is_uppercase() {
            if i > 0
                && (prev_was_lower
                    || (i + 1 < camel.len()
                        && camel
                            .chars()
                            .nth(i + 1)
                            .is_some_and(|next| next.is_lowercase())))
            {
                kebab.push('-');
            }
            kebab.extend(c.to_lowercase());
            prev_was_lower = false;
        } else {
            kebab.push(c);
            prev_was_lower = true;
        }
    }

    kebab
}

/// Generate a build.rs-friendly selection vector
pub fn generate_selection(usage: &IconUsage) -> Vec<String> {
    let mut icons: Vec<_> = usage.icons.iter().cloned().collect();
    icons.sort();
    icons
}

/// Print usage report for debugging
pub fn print_usage_report(usage: &IconUsage) {
    println!("Icon Auto-Discovery Report");
    println!("   Total unique icons found: {}", usage.icons.len());
    println!();

    if usage.icons.is_empty() {
        println!("   No icon usage detected in workspace.");
    } else {
        println!("   Icons discovered:");
        let mut sorted_icons: Vec<_> = usage.icons.iter().collect();
        sorted_icons.sort();

        for icon in sorted_icons {
            if let Some(locs) = usage.locations.get(icon) {
                println!("     - {} ({} uses)", icon, locs.len());
            }
        }
    }
    println!();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_camel_to_kebab() {
        assert_eq!(camel_to_kebab("ChevronLeft"), "chevron-left");
        assert_eq!(camel_to_kebab("MoonWaningCrescent"), "moon-waning-crescent");
        assert_eq!(camel_to_kebab("WhiteBalanceSunny"), "white-balance-sunny");
        assert_eq!(camel_to_kebab("ViewColumn"), "view-column");
        assert_eq!(camel_to_kebab("TextBoxEdit"), "text-box-edit");
    }

    #[test]
    fn test_extract_icon_from_display() {
        assert_eq!(
            extract_icon_from_display("MdiIcon::ChevronLeft => write!(f, \"chevron-left\"),"),
            Some("chevron-left".to_string())
        );
        assert_eq!(
            extract_icon_from_display(
                "MdiIcon::MoonWaningCrescent => write!(f, \"moon-waning-crescent\"),"
            ),
            Some("moon-waning-crescent".to_string())
        );
        assert_eq!(extract_icon_from_display("random text"), None);
    }

    /// A Display line maps variant → Display string (the packed key), and the
    /// function is total over the enum's own source.
    #[test]
    fn display_pairs_are_variant_to_display() {
        let source = r#"
impl std::fmt::Display for MdiIcon {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            MdiIcon::List => write!(f, "format-list-bulleted"),
            MdiIcon::Panel => write!(f, "dock-window"),
        }
    }
}
"#;
        let mut pairs = HashMap::new();
        collect_display_pairs(source, &mut pairs);
        assert_eq!(
            pairs.get("List").map(String::as_str),
            Some("format-list-bulleted")
        );
        assert_eq!(pairs.get("Panel").map(String::as_str), Some("dock-window"));
        assert_eq!(pairs.len(), 2);
    }

    /// `List` and `FormatListBulleted` share one Display string; the enum
    /// parse must therefore yield 95 variants over 93 Display strings, and no
    /// key may be a variant kebab (`format-list-bulleted` is the shared one,
    /// `list` never appears).
    #[test]
    fn enum_parses_to_the_display_set() {
        let displays = variant_displays();
        assert_eq!(displays.len(), 95, "every variant maps to a Display string");
        let distinct: HashSet<_> = displays.values().cloned().collect();
        assert_eq!(distinct.len(), 93, "two Display strings are shared");
        assert_eq!(
            displays.get("List").map(String::as_str),
            Some("format-list-bulleted")
        );
        assert_eq!(displays.get("User").map(String::as_str), Some("account"));
    }

    /// Every shortcut in [`MDI_SHORTCUTS`] names a Display string the enum
    /// actually has — a renamed member would otherwise silently drop its
    /// glyph from the selection.
    #[test]
    fn shortcut_table_names_real_display_strings() {
        let displays: HashSet<_> = variant_displays().values().cloned().collect();
        for (shortcut, display) in MDI_SHORTCUTS {
            assert!(
                displays.contains(*display),
                "shortcut {shortcut} names '{display}', which is not a MdiIcon Display string"
            );
        }
    }

    /// Every shortcut the `mdi::` module exports has a row in
    /// [`MDI_SHORTCUTS`] — the table is how a shortcut gets packed.
    #[test]
    fn shortcut_table_covers_the_icons_crate_exports() {
        let manifest_dir = std::env::var("CARGO_MANIFEST_DIR").unwrap();
        let lib = fs::read_to_string(PathBuf::from(&manifest_dir).join("../icons/src/lib.rs"))
            .expect("hikari-icons lib.rs is a sibling package");
        let mut exported = Vec::new();
        for line in lib.lines() {
            let trimmed = line.trim();
            if let Some(rest) = trimmed.strip_prefix("icon_shortcut!(")
                && let Some((name, _)) = rest.split_once(',')
            {
                exported.push(name.trim().to_owned());
            }
        }
        assert_eq!(exported.len(), MDI_SHORTCUTS.len(), "{exported:?}");
        for name in exported {
            assert!(
                MDI_SHORTCUTS.iter().any(|(shortcut, _)| *shortcut == name),
                "shortcut `{name}` has no MDI_SHORTCUTS row"
            );
        }
    }
}
