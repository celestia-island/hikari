//! # Hikari Icon Builder
//!
//! Build-time icon selection and packaging system.
//!
//! This module provides on-demand icon compilation, allowing projects to select
//! specific icons to include in the final binary, reducing WASM size and compilation time.
//!
//! ## Usage in build.rs
//!
//! ```rust,ignore
//! use hikari_builder::icons::{build_selected_icons, IconSelection};
//!
//! fn main() {
//!     let selection = IconSelection::ByName(vec![
//!         "moon-waning-crescent".into(),
//!         "sun".into(),
//!     ]);
//!
//!     build_selected_icons(&IconConfig {
//!         selection,
//!         output_file: "src/generated/icons.rs".into(),
//!         ..Default::default()
//!     }).expect("Failed to build icons");
//! }
//! ```

pub mod auto_discovery;
mod svg_parser;

use std::collections::{BTreeMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};

use anyhow::{Context, Result, anyhow};
pub use svg_parser::{IconData, PathData, PathElement, SvgElem, SvgElement, SvgIcon};

/// Icon style variant (filled / outline), retained from the MDI era; lucide
/// ships one stroke set per name and the archive ignores this axis.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum MdiStyle {
    /// Filled style (default, no suffix)
    Filled,
    /// Outline style (has -outline suffix)
    Outline,
}

impl MdiStyle {
    /// Get the file suffix for this style
    pub fn suffix(self) -> &'static str {
        match self {
            MdiStyle::Filled => "",
            MdiStyle::Outline => "-outline",
        }
    }
}

/// Icon selection strategy
#[derive(Clone, Debug)]
pub enum IconSelection {
    /// Select specific icons by name
    ByName(Vec<String>),
    /// Select all icons (not recommended due to size)
    All,
}

impl IconSelection {
    /// Create a selection by specific icon names
    pub fn names<I, S>(names: I) -> Self
    where
        I: IntoIterator<Item = S>,
        S: Into<String>,
    {
        IconSelection::ByName(names.into_iter().map(|s| s.into()).collect())
    }
}

/// Icon build configuration
pub struct IconConfig {
    /// Which icons to include
    pub selection: IconSelection,

    /// Which styles to include (for MDI icons that have both)
    pub styles: Vec<MdiStyle>,

    /// Output file path for generated Rust code
    pub output_file: PathBuf,
}

impl Default for IconConfig {
    fn default() -> Self {
        Self {
            selection: IconSelection::ByName(vec![]),
            styles: vec![MdiStyle::Filled, MdiStyle::Outline],
            output_file: "src/generated/mdi_selected.rs".into(),
        }
    }
}

/// Builder for IconConfig
pub struct IconConfigBuilder {
    config: IconConfig,
}

impl IconConfigBuilder {
    /// Create a new builder with default configuration
    pub fn new() -> Self {
        Self {
            config: IconConfig::default(),
        }
    }

    /// Set the icon selection
    pub fn selection(mut self, selection: IconSelection) -> Self {
        self.config.selection = selection;
        self
    }

    /// Select specific icons by name
    pub fn names<I, S>(self, names: I) -> Self
    where
        I: IntoIterator<Item = S>,
        S: Into<String>,
    {
        self.selection(IconSelection::names(names))
    }

    /// Set which styles to include
    pub fn styles(mut self, styles: Vec<MdiStyle>) -> Self {
        self.config.styles = styles;
        self
    }

    /// Set the output file path
    pub fn output(mut self, path: impl AsRef<Path>) -> Self {
        self.config.output_file = path.as_ref().to_path_buf();
        self
    }

    /// Build the configuration
    pub fn build(self) -> IconConfig {
        self.config
    }
}

impl Default for IconConfigBuilder {
    fn default() -> Self {
        Self::new()
    }
}

/// Build selected icons into a Rust module
///
/// This function:
/// 1. Resolves the selection strategy to a set of icon names
/// 2. Reads the SVG content for each selected icon
/// 3. Generates a Rust module with icon data
/// 4. Writes the output to the configured file
pub fn build_selected_icons(config: &IconConfig) -> Result<()> {
    println!("Building selected icons...");

    // Find workspace root
    let workspace_root = find_workspace_root()?;

    // Resolve selection
    let selected = match &config.selection {
        IconSelection::ByName(names) => names.iter().cloned().collect::<HashSet<_>>(),
        IconSelection::All => {
            // Scan all available icons
            scan_available_icons(&workspace_root)?
        }
    };

    if selected.is_empty() {
        println!("No icons selected!");
        return Ok(());
    }

    println!("   Selected {} icons", selected.len());

    // Generate Rust module
    let rust_code = generate_icon_module(&selected, &workspace_root)?;

    // Write output
    let output_path = &config.output_file;
    if let Some(parent) = output_path.parent() {
        fs::create_dir_all(parent)?;
    }

    fs::write(output_path, rust_code)?;

    // Debug: Show generated file size
    if let Ok(metadata) = std::fs::metadata(output_path) {
        println!("   Generated file size: {} bytes", metadata.len());
    }

    println!("   Output: {:?}", output_path);
    println!("Icon build complete!");

    Ok(())
}

/// Find workspace root by looking for Cargo.toml with [workspace]
fn find_workspace_root() -> Result<PathBuf> {
    let mut current = std::env::var("CARGO_MANIFEST_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("."));

    loop {
        let cargo_toml = current.join("Cargo.toml");
        if cargo_toml.exists()
            && let Ok(content) = fs::read_to_string(&cargo_toml)
            && content.contains("[workspace]")
        {
            return Ok(current);
        }

        match current.parent() {
            Some(parent) if parent != current => {
                current = parent.to_path_buf();
            }
            _ => {
                return Err(anyhow!("Workspace root not found"));
            }
        }
    }
}

/// Scan for available icons in the development `icons/lucide/` directory
/// (names are lucide names, not `MdiIcon` Display strings).
pub fn scan_available_icons(workspace_root: &Path) -> Result<HashSet<String>> {
    let icons_dir = workspace_root.join(LUCIDE_SVG_DIR_REL);
    let mut icons = HashSet::new();

    if !icons_dir.exists() {
        return Err(anyhow!(
            "Icons directory not found: {:?}. Run 'just fetch-icons' (scripts/icons/fetch_lucide_icons.py) first.",
            icons_dir
        ));
    }

    for entry in fs::read_dir(&icons_dir)
        .with_context(|| format!("Failed to read icons directory: {:?}", icons_dir))?
    {
        let entry = entry?;
        let path = entry.path();

        if path.extension().and_then(|s| s.to_str()) == Some("svg")
            && let Some(file_name) = path.file_stem().and_then(|s| s.to_str())
        {
            icons.insert(file_name.to_string());
        }
    }

    Ok(icons)
}

/// Read and parse SVG content from file
fn read_svg_content(workspace_root: &Path, icon_name: &str) -> Result<String> {
    let svg_path = workspace_root.join(format!("{LUCIDE_SVG_DIR_REL}/{icon_name}.svg"));

    if !svg_path.exists() {
        return Err(anyhow!("SVG file not found: {:?}", svg_path));
    }

    fs::read_to_string(&svg_path).with_context(|| format!("Failed to read SVG: {:?}", svg_path))
}

/// Development checkout of the lucide SVG tree, relative to the workspace
/// root (populated by `scripts/icons/fetch_lucide_icons.py`).
pub const LUCIDE_SVG_DIR_REL: &str = "icons/lucide";

/// Location of the packed icon archive inside the hikari workspace.
pub const PACKED_ARCHIVE_REL: &str = "packages/icons/resources/lucide_icons.dat";

/// One icon record from the packed `lucide_icons.dat` archive.
#[derive(Clone, Debug, PartialEq)]
pub struct PackedIcon {
    /// The `<svg>` view box; `None` means the SVG default (`0 0 24 24`).
    pub view_box: Option<[f32; 4]>,
    /// The glyph body: one entry per SVG child element, attributes in the
    /// archive's (sorted) order.
    pub elements: Vec<PackedElement>,
}

/// One SVG child element of a packed icon.
#[derive(Clone, Debug, PartialEq)]
pub struct PackedElement {
    pub tag: String,
    pub attributes: Vec<(String, String)>,
}

/// Magic of the archive this reader understands. The previous format,
/// `MDI1`, is gone: a stale archive fails HERE, loudly, instead of being read
/// as garbage.
const LUC1_MAGIC: &[u8; 4] = b"LUC1";

/// Read the gzip-compressed `LUC1` archive produced by
/// `scripts/icons/pack_lucide_data.py`. Records are keyed by the `MdiIcon`
/// `Display` string, because that is the only name `get()` is ever called
/// with. The archive is committed inside the hikari-icons crate so fresh
/// clones and crates.io consumers can build icon data without the
/// development-time `icons/lucide/*.svg` tree.
///
/// Wire format (little endian, all integers unsigned):
///
/// ```text
/// "LUC1" | count u16
/// per icon:  name_len u8 | name
///            elem_count u16
///            per element: tag_len u8 | tag
///                         attr_count u8
///                         per attribute: key_len u8 | key
///                                        val_len u16 | val
///            view_box u8 (1 = present, 0 = default) | 4 × f32 when present
/// ```
pub fn read_packed_icons(path: &Path) -> Result<BTreeMap<String, PackedIcon>> {
    use std::io::Read as _;

    let compressed =
        fs::read(path).with_context(|| format!("Failed to read packed icon archive: {path:?}"))?;
    let mut raw = Vec::new();
    flate2::read::GzDecoder::new(&compressed[..])
        .read_to_end(&mut raw)
        .context("Failed to decompress packed icon archive")?;
    if raw.len() < 6 || &raw[..4] != LUC1_MAGIC {
        return Err(anyhow!(
            "Bad packed icon archive magic in {path:?} — expected LUC1; \
             run scripts/icons/pack_lucide_data.py to regenerate it"
        ));
    }
    let count = u16::from_le_bytes([raw[4], raw[5]]) as usize;
    let mut cursor = Cursor {
        raw: &raw,
        pos: 6,
        path,
    };
    let mut out = BTreeMap::new();
    for _ in 0..count {
        let name = cursor.string_u8("icon name")?;
        let elem_count = cursor.u16("element count")? as usize;
        let mut elements = Vec::with_capacity(elem_count);
        for _ in 0..elem_count {
            let tag = cursor.string_u8("element tag")?;
            let attr_count = cursor.byte("attribute count")? as usize;
            let mut attributes = Vec::with_capacity(attr_count);
            for _ in 0..attr_count {
                let key = cursor.string_u8("attribute key")?;
                let value = cursor.string_u16("attribute value")?;
                attributes.push((key, value));
            }
            elements.push(PackedElement { tag, attributes });
        }
        let view_box = match cursor.byte("viewBox marker")? {
            0 => None,
            1 => {
                let bytes = cursor.take(16, "viewBox")?;
                let mut view_box = [0f32; 4];
                for (slot, chunk) in view_box.iter_mut().zip(bytes.as_chunks::<4>().0) {
                    *slot = f32::from_le_bytes([chunk[0], chunk[1], chunk[2], chunk[3]]);
                }
                Some(view_box)
            }
            marker => return Err(anyhow!("Unknown viewBox marker {marker} in {path:?}")),
        };
        out.insert(name, PackedIcon { view_box, elements });
    }
    Ok(out)
}

/// A bounds-checked read cursor over the decompressed archive.
struct Cursor<'a> {
    raw: &'a [u8],
    pos: usize,
    path: &'a Path,
}

impl Cursor<'_> {
    fn take(&mut self, len: usize, what: &str) -> Result<&[u8]> {
        let end = self
            .pos
            .checked_add(len)
            .ok_or_else(|| anyhow!("Truncated packed icon archive in {:?}", self.path))?;
        let slice = self.raw.get(self.pos..end).ok_or_else(|| {
            anyhow!(
                "Truncated packed icon archive in {:?} ({what} at {})",
                self.path,
                self.pos
            )
        })?;
        self.pos = end;
        Ok(slice)
    }

    fn byte(&mut self, what: &str) -> Result<u8> {
        Ok(self.take(1, what)?[0])
    }

    fn u16(&mut self, what: &str) -> Result<u16> {
        let bytes = self.take(2, what)?;
        Ok(u16::from_le_bytes([bytes[0], bytes[1]]))
    }

    fn string_u8(&mut self, what: &str) -> Result<String> {
        let len = self.byte(what)? as usize;
        self.utf8(len, what)
    }

    fn string_u16(&mut self, what: &str) -> Result<String> {
        let len = self.u16(what)? as usize;
        self.utf8(len, what)
    }

    fn utf8(&mut self, len: usize, what: &str) -> Result<String> {
        let path = self.path;
        let bytes = self.take(len, what)?;
        Ok(std::str::from_utf8(bytes)
            .with_context(|| format!("Non-UTF-8 {what} in {path:?}"))?
            .to_owned())
    }
}

/// Convert a packed record into the emit tuple the module generator uses.
fn packed_icon(
    name: &str,
    packed: &BTreeMap<String, PackedIcon>,
) -> Option<(String, String, SvgIcon)> {
    let p = packed.get(name)?;
    Some((
        const_name(name),
        name.to_owned(),
        SvgIcon {
            view_box: p.view_box.map(|vb| {
                format!(
                    "{} {} {} {}",
                    trim_float(vb[0]),
                    trim_float(vb[1]),
                    trim_float(vb[2]),
                    trim_float(vb[3])
                )
            }),
            width: None,
            height: None,
            path: None,
            paths: Vec::new(),
            elements: p
                .elements
                .iter()
                .map(|element| SvgElement {
                    tag: element.tag.clone(),
                    attributes: element.attributes.iter().cloned().collect(),
                })
                .collect(),
        },
    ))
}

/// The generated const name for an icon key (`alert-outline` →
/// `ALERT_OUTLINE`). Display strings are ASCII kebab-case, so this is a
/// total conversion — unlike `replace('-', "_").to_uppercase()` on a name
/// that also carries `_`/spaces.
fn const_name(name: &str) -> String {
    let mut out = String::with_capacity(name.len());
    for ch in name.chars() {
        match ch {
            'a'..='z' | 'A'..='Z' | '0'..='9' => out.extend(ch.to_uppercase()),
            _ => out.push('_'),
        }
    }
    out
}

/// `24.0` → `24`, `0.5` → `0.5` — a view box reads as the numbers the SVG
/// would have carried, not as float noise.
fn trim_float(value: f32) -> String {
    if value.fract() == 0.0 && value.abs() < 1e7 {
        format!("{}", value as i64)
    } else {
        format!("{value}")
    }
}

/// Module header: banner comment plus the shared type definitions.
fn module_header(selected_count: usize) -> String {
    let mut output = String::new();

    // Header
    output.push_str("// Auto-generated by hikari_builder::icons\n");
    output.push_str("// DO NOT EDIT - This file is generated at build time\n");
    output.push_str("//\n");
    output.push_str("// Total selected icons: ");
    output.push_str(&selected_count.to_string());
    output.push_str("\n\n");

    // Type definitions
    output.push_str("/// Path data for generating Rust constants\n");
    output.push_str("#[derive(Copy, Clone, Debug)]\n");
    output.push_str("pub struct PathData {\n");
    output.push_str("    pub d: Option<&'static str>,\n");
    output.push_str("    pub fill: Option<&'static str>,\n");
    output.push_str("    pub stroke: Option<&'static str>,\n");
    output.push_str("    pub stroke_width: Option<&'static str>,\n");
    output.push_str("    pub stroke_linecap: Option<&'static str>,\n");
    output.push_str("    pub stroke_linejoin: Option<&'static str>,\n");
    output.push_str("    pub transform: Option<&'static str>,\n");
    output.push_str("}\n\n");

    output.push_str("/// SVG element for generating Rust constants\n");
    output.push_str("#[derive(Copy, Clone, Debug)]\n");
    output.push_str("pub struct SvgElem {\n");
    output.push_str("    pub tag: &'static str,\n");
    output.push_str("    pub attributes: &'static [(&'static str, &'static str)],\n");
    output.push_str("}\n\n");

    output.push_str("/// Icon data for generating Rust constants\n");
    output.push_str("#[derive(Copy, Clone, Debug)]\n");
    output.push_str("pub struct IconData {\n");
    output.push_str("    pub view_box: Option<&'static str>,\n");
    output.push_str("    pub width: Option<&'static str>,\n");
    output.push_str("    pub height: Option<&'static str>,\n");
    output.push_str("    pub path: Option<&'static str>,\n");
    output.push_str("    pub paths: &'static [PathData],\n");
    output.push_str("    pub elements: &'static [SvgElem],\n");
    output.push_str("}\n\n");

    output
}

/// Generate Rust code for selected icons from the development `icons/lucide/*.svg`
/// tree, falling back to the packed archive for names the tree lacks.
fn generate_icon_module(selected_icons: &HashSet<String>, workspace_root: &Path) -> Result<String> {
    let mut output = module_header(selected_icons.len());

    // Development checkouts read icons/lucide/*.svg from the workspace; a name
    // the tree lacks (or a crates.io build, which has no tree at all) comes
    // from the packed archive committed inside the hikari-icons crate.
    let mut sorted_icons: Vec<_> = selected_icons.iter().collect();
    sorted_icons.sort();

    let packed = read_packed_icons(&workspace_root.join(PACKED_ARCHIVE_REL)).ok();

    let mut icon_data: Vec<(String, String, SvgIcon)> = Vec::new();
    for icon_name in &sorted_icons {
        let parsed = read_svg_content(workspace_root, icon_name)
            .ok()
            .and_then(|svg| svg_parser::parse_svg(&svg).ok());
        let entry = match parsed {
            Some(icon) => Some((const_name(icon_name), (**icon_name).clone(), icon)),
            None => packed.as_ref().and_then(|db| packed_icon(icon_name, db)),
        };
        match entry {
            Some(e) => icon_data.push(e),
            None => eprintln!(
                "No SVG or packed data for '{}' — run scripts/icons/pack_lucide_data.py",
                icon_name
            ),
        }
    }

    if icon_data.is_empty() {
        eprintln!(
            "No icon data was generated! Selected {} icons but parsed 0.",
            sorted_icons.len()
        );
    }

    emit_data_and_get(&mut output, &icon_data);
    Ok(output)
}

/// Append the `data` module with one const per icon and the `get()` matcher.
fn emit_data_and_get(output: &mut String, icon_data: &[(String, String, SvgIcon)]) {
    // Generate structured data
    output.push_str("/// Structured icon data\n");
    output.push_str("pub mod data {\n");
    if !icon_data.is_empty() {
        output.push_str("    use super::{IconData, SvgElem};\n");
    }
    output.push('\n');

    for (const_name, icon_name, icon) in icon_data {
        output.push_str("    /// Icon data for '");
        output.push_str(icon_name);
        output.push_str("'\n");
        output.push_str("    pub const ");
        output.push_str(const_name);
        output.push_str(": IconData = IconData {\n");

        // view_box
        output.push_str("        view_box: ");
        match &icon.view_box {
            Some(vb) => {
                output.push_str("Some(\"");
                output.push_str(vb);
                output.push_str("\"),\n");
            }
            None => output.push_str("Some(\"0 0 24 24\"),\n"),
        }

        // width / height: the shell decides; no icon carries its own.
        output.push_str("        width: ");
        push_option_lit(output, icon.width.as_deref());
        output.push_str("        height: ");
        push_option_lit(output, icon.height.as_deref());

        // path / paths: the MDI lineage of the field set, always empty for a
        // lucide icon — its geometry is all in `elements`.
        output.push_str("        path: ");
        push_option_lit(output, icon.path.as_deref());
        output.push_str("        paths: &[],\n");

        // elements
        output.push_str("        elements: &[");
        if icon.elements.is_empty() {
            output.push_str("],\n");
        } else {
            for element in &icon.elements {
                output.push_str("\n            SvgElem { tag: \"");
                output.push_str(&escape_rust(&element.tag));
                output.push_str("\", attributes: &[");
                // A deterministic attribute order (sorted key) keeps the
                // generated file byte-stable across builds.
                let mut attributes: Vec<(&String, &String)> = element.attributes.iter().collect();
                attributes.sort_by(|a, b| a.0.cmp(b.0));
                for (key, value) in attributes {
                    output.push_str("(\"");
                    output.push_str(&escape_rust(key));
                    output.push_str("\", \"");
                    output.push_str(&escape_rust(value));
                    output.push_str("\"), ");
                }
                output.push_str("] },");
            }
            output.push_str("\n        ],\n");
        }

        output.push_str("    };\n");
    }

    output.push_str("}\n\n");

    // Get function
    output.push_str("/// Get icon data by name\n");
    output.push_str("pub fn get(name: &str) -> Option<&'static IconData> {\n");
    output.push_str("    match name {\n");

    for (const_name, icon_name, _) in icon_data {
        output.push_str("        \"");
        output.push_str(icon_name);
        output.push_str("\" => Some(&data::");
        output.push_str(const_name);
        output.push_str("),\n");
    }

    output.push_str("        _ => None,\n");
    output.push_str("    }\n");
    output.push_str("}\n");
}

/// `Some("value")` or `None` on the emitter's current line.
fn push_option_lit(output: &mut String, value: Option<&str>) {
    match value {
        Some(value) => {
            output.push_str("Some(\"");
            output.push_str(&escape_rust(value));
            output.push_str("\"),\n");
        }
        None => output.push_str("None,\n"),
    }
}

/// Escape a string for a Rust string literal.
fn escape_rust(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for ch in value.chars() {
        match ch {
            '\\' => out.push_str("\\\\"),
            '"' => out.push_str("\\\""),
            _ => out.push(ch),
        }
    }
    out
}

/// Build an `mdi_selected.rs` module solely from the packed archive that
/// ships inside hikari-icons — used when no development `icons/lucide`
/// directory is available (every fresh clone, every crates.io build).
/// `names == None` (or an empty list) embeds every icon in the archive.
/// Returns the number embedded.
///
/// Selection is checked against the archive: a name nothing packs is
/// reported one by one, and if the selection yields nothing at all this is an
/// error rather than an empty module (a silent empty icon set is the failure
/// mode the build script must not have).
pub fn build_icons_from_packed(
    packed_path: &Path,
    names: Option<&[String]>,
    output_file: &Path,
) -> Result<usize> {
    let db = read_packed_icons(packed_path)?;
    let selected: Vec<String> = match names {
        Some(n) if !n.is_empty() => n.to_vec(),
        _ => db.keys().cloned().collect(),
    };

    // Build-time assertion: whatever selected the names (auto-discovery, the
    // workspace `set`, a caller) must land inside the packed key set. Keys are
    // `MdiIcon` Display strings; a selection built from variant names instead
    // would silently embed nothing.
    let missing: Vec<&String> = selected
        .iter()
        .filter(|name| !db.contains_key(*name))
        .collect();
    for name in &missing {
        eprintln!("Selected icon '{name}' is not a key in the packed archive {packed_path:?}");
    }
    if !selected.is_empty() && missing.len() == selected.len() {
        return Err(anyhow!(
            "Selected icons {:?} are none of them packed keys in {packed_path:?}",
            selected
        ));
    }

    let mut icon_data: Vec<(String, String, SvgIcon)> = Vec::new();
    for name in &selected {
        match packed_icon(name, &db) {
            Some(entry) => icon_data.push(entry),
            None => eprintln!("Packed archive has no icon named '{}'", name),
        }
    }
    icon_data.sort_by(|a, b| a.1.cmp(&b.1));

    let mut output = module_header(icon_data.len());
    emit_data_and_get(&mut output, &icon_data);

    if let Some(parent) = output_file.parent() {
        fs::create_dir_all(parent)?;
    }
    fs::write(output_file, output)?;

    Ok(icon_data.len())
}

/// Convenience function for building icons with a builder pattern
pub fn build_icons() -> IconConfigBuilder {
    IconConfigBuilder::new()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_icon_selection_names() {
        let selection = IconSelection::names(["moon", "sun"]);
        assert!(matches!(selection, IconSelection::ByName(_)));
    }

    #[test]
    fn test_mdi_style_suffix() {
        assert_eq!(MdiStyle::Filled.suffix(), "");
        assert_eq!(MdiStyle::Outline.suffix(), "-outline");
    }

    /// The committed archive is Display-keyed and its records carry elements —
    /// the contract `get()` relies on. Runs against the real file so a
    /// forgotten re-pack (or a regenerated archive keyed by variant names)
    /// fails here rather than in a consumer.
    #[test]
    fn committed_archive_is_display_keyed_luc1() {
        let workspace = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..");
        let archive = workspace.join(PACKED_ARCHIVE_REL);
        let packed = read_packed_icons(&archive).expect("the committed archive reads");

        // 93 distinct Display strings: Account/User and List/FormatListBulleted
        // each share one.
        assert_eq!(packed.len(), 93, "distinct Display-string keys");

        // Every Display string of the enum is a key, and every record carries
        // at least one element (no path-only record survives).
        let enum_source =
            fs::read_to_string(workspace.join("packages/icons/src/mdi_minimal.rs")).unwrap();
        let mut seen = HashSet::new();
        for line in enum_source.lines() {
            let Some(start) = line.find("write!(f, \"") else {
                continue;
            };
            let rest = &line[start + 11..];
            let Some(end) = rest.find("\")") else {
                continue;
            };
            let display = &rest[..end];
            if display.is_empty() {
                continue;
            }
            seen.insert(display.to_owned());
            let record = packed
                .get(display)
                .unwrap_or_else(|| panic!("no packed record for Display '{display}'"));
            assert!(
                !record.elements.is_empty(),
                "'{display}' has no elements — a LUC1 record must carry geometry"
            );
            assert!(
                record
                    .elements
                    .iter()
                    .all(|element| !element.tag.is_empty()),
                "'{display}' has an empty element tag"
            );
        }
        assert_eq!(seen.len(), 93, "distinct Display strings in the enum");
        let packed_keys: HashSet<&str> = packed.keys().map(String::as_str).collect();
        assert_eq!(
            seen.iter().map(String::as_str).collect::<HashSet<_>>(),
            packed_keys,
            "the enum's Display set and the archive's key set must be equal"
        );
    }

    /// A record packed from lucide's `settings` module (`cog`'s mapping
    /// target) keeps every attribute lucide sets except the Vue-only `key`, in
    /// sorted order, and its view box is the SVG default.
    #[test]
    fn cog_record_carries_lucide_geometry() {
        let workspace = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..");
        let packed = read_packed_icons(&workspace.join(PACKED_ARCHIVE_REL)).unwrap();
        let cog = packed.get("cog").expect("'cog' is a Display string");
        assert_eq!(cog.view_box, None, "lucide's default view box is implied");
        assert_eq!(cog.elements.len(), 2, "settings.js is a path + a circle");
        assert_eq!(cog.elements[0].tag, "path");
        assert_eq!(
            cog.elements[0]
                .attributes
                .iter()
                .map(|(key, _)| key.as_str())
                .collect::<Vec<_>>(),
            vec!["d"],
            "the spoke path carries only its `d`"
        );
        assert!(
            cog.elements[0]
                .attributes
                .iter()
                .any(|(key, value)| *key == "d" && value.starts_with("M9.671 4.136"))
        );
        assert_eq!(
            cog.elements[1].attributes,
            vec![
                ("cx".to_string(), "12".to_string()),
                ("cy".to_string(), "12".to_string()),
                ("r".to_string(), "3".to_string()),
            ],
            "the centre circle keeps lucide's radius"
        );
        assert!(
            cog.elements
                .iter()
                .flat_map(|element| element.attributes.iter())
                .all(|(key, _)| key != "key"),
            "the Vue reconciliation key must not be packed"
        );
        assert_eq!(cog.elements.last().unwrap().tag, "circle");
    }
}
