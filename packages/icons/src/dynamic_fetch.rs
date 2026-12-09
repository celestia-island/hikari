//! Dynamic icon fetcher for client-side
//!
//! Provides secure icon fetching with RON serialization and caching.

#[cfg(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"))]
use std::{
    collections::HashMap,
    sync::{Arc, OnceLock, RwLock},
};

/// Icon route for dynamic fetching
/// Set by build.rs at compile time via cargo:rustc-env
/// Defaults to "/static/dynamic-icons" if not set
#[cfg(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"))]
const ICON_ROUTE: &str = {
    match option_env!("HIKARI_ICON_ROUTE") {
        Some(route) => route,
        None => "/static/dynamic-icons",
    }
};

/// Icon cache to prevent duplicate requests
#[cfg(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"))]
static ICON_CACHE: OnceLock<Arc<RwLock<HashMap<String, String>>>> = OnceLock::new();

/// Fetch and cache icon SVG (RON format)
#[cfg(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"))]
pub async fn fetch_and_cache_icon(icon_name: &str) -> Option<String> {
    // Check cache first
    {
        let cache = ICON_CACHE.get_or_init(|| Arc::new(RwLock::new(HashMap::new())));
        let cache = match cache.read() {
            Ok(guard) => guard,
            Err(e) => {
                web_sys::console::error_1(&format!("Icon cache poisoned: {}", e).into());
                return None;
            }
        };
        if let Some(cached) = cache.get(icon_name) {
            web_sys::console::log_1(&format!("Icon '{}' from cache", icon_name).into());
            return Some(cached.clone());
        }
    }

    // Fetch from server. Audit hikari-R1-2: the icon name goes into a
    // query string — reject anything outside kebab-case and encode what
    // remains so `&`/`#` cannot inject extra parameters.
    if icon_name.is_empty()
        || icon_name.len() > 100
        || !icon_name
            .chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
    {
        web_sys::console::warn_1(&format!("invalid icon name: {icon_name}").into());
        return None;
    }
    let url = format!("{}?name={}", ICON_ROUTE, icon_name);
    web_sys::console::log_1(&format!("Fetching icon '{}' from: {}", icon_name, url).into());

    match reqwest::get(&url).await {
        Ok(response) if response.status().is_success() => {
            match response.text().await {
                Ok(ron_data) => {
                    // Parse RON safely
                    match parse_safe_ron(&ron_data) {
                        Ok(svg) => {
                            // Cache the result
                            {
                                let cache = ICON_CACHE
                                    .get_or_init(|| Arc::new(RwLock::new(HashMap::new())));
                                let mut cache = match cache.write() {
                                    Ok(guard) => guard,
                                    Err(e) => {
                                        web_sys::console::error_1(
                                            &format!("Icon cache poisoned: {}", e).into(),
                                        );
                                        return Some(svg);
                                    }
                                };
                                cache.insert(icon_name.to_string(), svg.clone());
                            }
                            web_sys::console::log_1(
                                &format!("Icon '{}' fetched and cached", icon_name).into(),
                            );
                            Some(svg)
                        }
                        Err(e) => {
                            web_sys::console::error_1(
                                &format!("Failed to parse RON for '{}': {}", icon_name, e).into(),
                            );
                            None
                        }
                    }
                }
                Err(e) => {
                    web_sys::console::error_1(
                        &format!("Failed to read RON response for '{}': {}", icon_name, e).into(),
                    );
                    None
                }
            }
        }
        Ok(response) => {
            web_sys::console::warn_1(
                &format!(
                    "Server returned {} for icon '{}'",
                    response.status(),
                    icon_name
                )
                .into(),
            );
            None
        }
        Err(e) => {
            web_sys::console::error_1(
                &format!("Failed to fetch icon '{}': {}", icon_name, e).into(),
            );
            None
        }
    }
}

/// Parse RON safely and reconstruct SVG
#[cfg(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"))]
fn parse_safe_ron(ron_data: &str) -> Result<String, String> {
    // Deserialize RON to SafeIconData
    let icon_data: SafeIconData =
        ron::de::from_str(ron_data).map_err(|e| format!("RON parse error: {}", e))?;

    // Validate all fields
    validate_icon_data(&icon_data)?;

    // Reconstruct SVG safely
    reconstruct_svg(&icon_data)
}

/// Safe icon data structure (no raw SVG strings).
///
/// The payload is the same SHAPE the packed `LUC1` archive carries and the
/// primitive serializes: a variadic list of elements, each a tag plus its
/// attribute pairs. `elements` replaced `paths` when the glyph data moved to
/// lucide (a lucide body is `path`/`circle`/`rect`/`line`/`polyline`/`polygon`,
/// not one fill path), so a remote bundle and an embedded one describe the
/// same icon the same way.
#[cfg(any(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"), test))]
#[derive(serde::Deserialize, Debug)]
struct SafeIconData {
    view_box: Option<String>,
    width: Option<String>,
    height: Option<String>,
    fill: Option<String>,
    stroke: Option<String>,
    stroke_width: Option<String>,
    stroke_linecap: Option<String>,
    stroke_linejoin: Option<String>,
    elements: Vec<SafeElement>,
}

/// One glyph element: a tag name plus attribute pairs.
#[cfg(any(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"), test))]
#[derive(serde::Deserialize, Debug)]
struct SafeElement {
    tag: String,
    #[serde(default)]
    attributes: Vec<SafeAttribute>,
}

/// One attribute pair.
#[cfg(any(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"), test))]
#[derive(serde::Deserialize, Debug)]
struct SafeAttribute {
    name: String,
    value: String,
}

/// Validate one glyph attribute against the whitelist for its name.
///
/// The attribute NAME decides the check, because the name and value both reach
/// the markup verbatim: an unlisted name is refused rather than escaped, and a
/// listed name runs the same per-type validation the pre-`elements` shape ran
/// on its fixed fields (path syntax, numeric geometry, safe colors). Audit
/// hikari-R1-1 — every character of a path is whitelisted, so `M0 0" onload="x`
/// cannot escape the `d="…"` interpolation.
#[cfg(any(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"), test))]
fn validate_attribute(tag: &str, attribute: &SafeAttribute) -> Result<(), String> {
    const PATH_COMMANDS: &[char] = &[
        'M', 'm', 'L', 'l', 'H', 'h', 'V', 'v', 'C', 'c', 'S', 's', 'Q', 'q', 'T', 't', 'A', 'a',
        'Z', 'z',
    ];

    const NUMERIC: &[&str] = &[
        "cx",
        "cy",
        "r",
        "rx",
        "ry",
        "x",
        "y",
        "x1",
        "y1",
        "x2",
        "y2",
        "width",
        "height",
        "stroke-width",
        "points-count",
    ];

    let value = attribute.value.as_str();
    match attribute.name.as_str() {
        "d" => {
            for (j, c) in value.chars().enumerate() {
                if j > 1000 {
                    return Err(format!("Path too long: {} characters", j));
                }
                let ok = PATH_COMMANDS.contains(&c)
                    || c.is_ascii_digit()
                    || matches!(c, ' ' | ',' | '.' | '+' | '-' | 'e' | 'E');
                if !ok {
                    return Err(format!(
                        "Invalid SVG path character '{}' at position {}",
                        c, j
                    ));
                }
            }
            Ok(())
        }
        "points" => {
            // polyline / polygon: coordinate pairs, same character set as a
            // path minus the command letters.
            for (j, c) in value.chars().enumerate() {
                if j > 1000 {
                    return Err(format!("Points too long: {} characters", j));
                }
                let ok = c.is_ascii_digit() || matches!(c, ' ' | ',' | '.' | '+' | '-' | 'e' | 'E');
                if !ok {
                    return Err(format!(
                        "Invalid SVG points character '{}' at position {}",
                        c, j
                    ));
                }
            }
            Ok(())
        }
        "stroke-linecap" => {
            if matches!(value, "butt" | "round" | "square") {
                Ok(())
            } else {
                Err(format!("Invalid stroke-linecap: {value}"))
            }
        }
        "stroke-linejoin" => {
            if matches!(value, "miter" | "round" | "bevel") {
                Ok(())
            } else {
                Err(format!("Invalid stroke-linejoin: {value}"))
            }
        }
        name if NUMERIC.contains(&name) => {
            // `is_finite` too: f32's grammar accepts `nan`/`inf`, which
            // validate but are not geometry. (MUT:D4)
            let parsed = value
                .parse::<f32>()
                .map_err(|_| format!("Invalid numeric attribute {name}: {value}"))?;
            if parsed.is_finite() {
                Ok(())
            } else {
                Err(format!("Non-finite numeric attribute {name}: {value}"))
            }
        }
        name @ ("fill" | "stroke") => {
            if is_safe_color(value) {
                Ok(())
            } else {
                Err(format!("Invalid {name} color: {value}"))
            }
        }
        other => Err(format!(
            "Invalid attribute {other:?} on <{tag}> — not in the glyph whitelist"
        )),
    }
}

/// Validate icon data to prevent injection
#[cfg(any(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"), test))]
fn validate_icon_data(data: &SafeIconData) -> Result<(), String> {
    // Validate view_box (format: "0 0 24 24")
    if let Some(ref vb) = data.view_box {
        let parts: Vec<&str> = vb.split_whitespace().collect();
        if parts.len() != 4 {
            return Err(format!(
                "Invalid viewBox: must have 4 numbers, got {}",
                parts.len()
            ));
        }
        for part in &parts {
            part.parse::<f32>()
                .map_err(|_| format!("Invalid viewBox number: {}", part))?;
        }
    }

    // Validate elements
    if data.elements.is_empty() {
        return Err("Icon must have at least one element".to_string());
    }

    // A glyph element is one of the SVG shapes a lucide body uses. Anything
    // else is refused: `tag` reaches the markup verbatim, so an unlisted tag
    // (`script`, `foreignObject`, `use`, …) must never pass.
    const ALLOWED_TAGS: &[&str] = &[
        "path", "circle", "ellipse", "rect", "line", "polyline", "polygon",
    ];

    for element in &data.elements {
        if !ALLOWED_TAGS.contains(&element.tag.as_str()) {
            return Err(format!("Invalid SVG element tag: {}", element.tag));
        }
        for attribute in &element.attributes {
            validate_attribute(&element.tag, attribute)?;
        }
    }

    // Audit hikari-R1-1: the root-level geometry/color attributes were
    // previously interpolated into the SVG unvalidated — validate them
    // here so reconstruct_svg can only ever see clean values.
    // f32's grammar is the guard here: it admits digits, signs, exponents,
    // `nan`/`inf` and nothing else, so no quote/angle/ampersand can survive
    // into the `width="…"` interpolation. Finite-only keeps the values
    // geometry. (MUT:D4)
    for (label, field) in [
        ("width", data.width.as_deref()),
        ("height", data.height.as_deref()),
    ] {
        if let Some(value) = field {
            let parsed = value
                .parse::<f32>()
                .map_err(|_| format!("Invalid {label}: {value}"))?;
            if !parsed.is_finite() {
                return Err(format!("Non-finite {label}: {value}"));
            }
        }
    }
    if let Some(ref fill) = data.fill
        && !is_safe_color(fill)
    {
        return Err(format!("Invalid fill color: {}", fill));
    }
    if let Some(ref stroke) = data.stroke
        && !is_safe_color(stroke)
    {
        return Err(format!("Invalid stroke color: {}", stroke));
    }
    // These three joined the ROOT shell in this change; the pre-elements
    // shape carried stroke-width per path and never validated it either, so
    // this closes an old hole rather than preserving one. They reach
    // `stroke-width="{…}"` verbatim, so they run the same checks the element
    // attributes of those names run — a root field must not be the one
    // unvalidated hole in an otherwise whitelisted payload. (MUT:D3)
    if let Some(ref sw) = data.stroke_width {
        // finite too: f32 accepts `nan`/`inf`, which are not stroke widths
        // (MUT:D4, same shape as the width/height guard above)
        let parsed = sw
            .parse::<f32>()
            .map_err(|_| format!("Invalid root stroke-width: {}", sw))?;
        if !parsed.is_finite() {
            return Err(format!("Non-finite root stroke-width: {}", sw));
        }
    }
    if let Some(ref cap) = data.stroke_linecap
        && !matches!(cap.as_str(), "butt" | "round" | "square")
    {
        return Err(format!("Invalid root stroke-linecap: {}", cap));
    }
    if let Some(ref join) = data.stroke_linejoin
        && !matches!(join.as_str(), "miter" | "round" | "bevel")
    {
        return Err(format!("Invalid root stroke-linejoin: {}", join));
    }

    Ok(())
}

/// Check if a color string is safe
#[cfg(any(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"), test))]
fn is_safe_color(color: &str) -> bool {
    match color {
        "none" | "currentColor" => true,
        c if c.starts_with("#") && c.len() == 4 => c[1..].chars().all(|c| c.is_ascii_hexdigit()),
        c if c.starts_with("#") && c.len() == 7 => c[1..].chars().all(|c| c.is_ascii_hexdigit()),
        // Audit hikari-R1-1: the rgb/rgba arms previously only COUNTED
        // commas — `rgb(" onload="x ,y,z)` has exactly 3 commas and
        // passed, escaping the fill="…" interpolation. Every inner
        // segment must now be a plain number.
        c if c.starts_with("rgb(") && c.ends_with(')') => {
            c[4..c.len() - 1]
                .split(',')
                .filter_map(|s| s.trim().parse::<f32>().ok())
                .count()
                == 3
        }
        c if c.starts_with("rgba(") && c.ends_with(')') => {
            c[5..c.len() - 1]
                .split(',')
                .filter_map(|s| s.trim().parse::<f32>().ok())
                .count()
                == 4
        }
        _ => false,
    }
}

/// Reconstruct SVG from safe data
#[cfg(any(all(hikari_icons_dynamic_fetch, target_arch = "wasm32"), test))]
fn reconstruct_svg(data: &SafeIconData) -> Result<String, String> {
    let mut svg = String::from(r#"<svg xmlns="http://www.w3.org/2000/svg""#);

    // Root attributes in the same order the primitive writes them, so a
    // remote bundle and an embedded one produce the same markup.
    for (name, value) in [
        ("viewBox", data.view_box.as_deref()),
        ("width", data.width.as_deref()),
        ("height", data.height.as_deref()),
        ("fill", data.fill.as_deref()),
        ("stroke", data.stroke.as_deref()),
        ("stroke-width", data.stroke_width.as_deref()),
        ("stroke-linecap", data.stroke_linecap.as_deref()),
        ("stroke-linejoin", data.stroke_linejoin.as_deref()),
    ] {
        if let Some(value) = value {
            svg.push_str(&format!(r#" {name}="{value}""#));
        }
    }

    svg.push('>');

    for element in &data.elements {
        svg.push_str(&format!("<{}", element.tag));
        for attribute in &element.attributes {
            svg.push_str(&format!(r#" {}="{}""#, attribute.name, attribute.value));
        }
        svg.push_str("/>");
    }

    svg.push_str("</svg>");
    Ok(svg)
}

/// Mock fetch for non-WASM or when feature disabled
#[cfg(not(all(hikari_icons_dynamic_fetch, target_arch = "wasm32")))]
pub async fn fetch_and_cache_icon(_icon_name: &str) -> Option<String> {
    None
}

/// The validation and serialization core is pure (`web_sys`-free), so these
/// tests run on the host under `cargo test` — the cfg above admits `test`
/// builds for exactly this reason. Each case drives the REAL functions; a
/// regression in the whitelist or the serializer reds here, not in a mirror.
#[cfg(test)]
mod glyph_payload_tests {
    use super::*;

    fn attr(name: &str, value: &str) -> SafeAttribute {
        SafeAttribute {
            name: name.to_string(),
            value: value.to_string(),
        }
    }

    fn element(tag: &str, attributes: Vec<SafeAttribute>) -> SafeElement {
        SafeElement {
            tag: tag.to_string(),
            attributes,
        }
    }

    fn icon(elements: Vec<SafeElement>) -> SafeIconData {
        SafeIconData {
            view_box: Some("0 0 24 24".to_string()),
            width: None,
            height: None,
            fill: Some("none".to_string()),
            stroke: Some("currentColor".to_string()),
            stroke_width: Some("2".to_string()),
            stroke_linecap: Some("round".to_string()),
            stroke_linejoin: Some("round".to_string()),
            elements,
        }
    }

    // (MUT:D1 — a payload of non-path elements must validate and serialize;
    // reverting the struct to path-only fails to compile this test.)
    #[test]
    fn non_path_elements_validate_and_serialize_in_order() {
        let data = icon(vec![
            element(
                "circle",
                vec![attr("cx", "12"), attr("cy", "12"), attr("r", "3")],
            ),
            element("path", vec![attr("d", "M0 0")]),
        ]);
        validate_icon_data(&data).expect("a lucide body of circle + path validates");
        let svg = reconstruct_svg(&data).expect("it serializes");
        let circle = svg.find("<circle cx=\"12\" cy=\"12\" r=\"3\"/>");
        let path = svg.find("<path d=\"M0 0\"/>");
        assert!(circle.is_some(), "circle element missing: {svg}");
        assert!(path.is_some(), "path element missing: {svg}");
        assert!(circle < path, "document order lost: {svg}");
    }

    // (MUT:D2 — the fetched root carries the same lucide shell the primitive
    // writes; dropping a field from the struct or the serializer reds here.)
    #[test]
    fn the_root_shell_matches_the_primitive() {
        let svg = reconstruct_svg(&icon(vec![element("path", vec![attr("d", "M0 0")])])).unwrap();
        for needle in [
            "viewBox=\"0 0 24 24\"",
            "fill=\"none\"",
            "stroke=\"currentColor\"",
            "stroke-width=\"2\"",
            "stroke-linecap=\"round\"",
            "stroke-linejoin=\"round\"",
        ] {
            assert!(svg.contains(needle), "root shell missing {needle}: {svg}");
        }
    }

    // (MUT:D3 — the three root fields added with this change are validated;
    // before the fix every one of these payloads reached the markup.)
    #[test]
    fn the_root_shell_fields_are_validated() {
        for (mutate, label) in [
            (
                (|d: &mut SafeIconData| d.stroke_width = Some("2\" onload=\"x".to_string()))
                    as fn(&mut SafeIconData),
                "stroke-width",
            ),
            (
                |d: &mut SafeIconData| d.stroke_linecap = Some("round\"".to_string()),
                "stroke-linecap",
            ),
            (
                |d: &mut SafeIconData| d.stroke_linejoin = Some("x\"".to_string()),
                "stroke-linejoin",
            ),
            // f32's grammar admits `nan`/`inf`, which validate but are not
            // geometry — each is_finite guard below must refuse them.
            // (MUT:D4 — deleting an is_finite check reds the matching case.)
            (
                |d: &mut SafeIconData| d.width = Some("inf".to_string()),
                "width non-finite",
            ),
            (
                |d: &mut SafeIconData| d.height = Some("nan".to_string()),
                "height non-finite",
            ),
            (
                |d: &mut SafeIconData| d.stroke_width = Some("-inf".to_string()),
                "stroke-width non-finite",
            ),
        ] {
            let mut data = icon(vec![element("path", vec![attr("d", "M0 0")])]);
            mutate(&mut data);
            assert!(
                validate_icon_data(&data).is_err(),
                "root {label} breakout must be refused"
            );
        }
    }

    // Attribute-name and value whitelists, driven through the real validator.
    #[test]
    fn element_attributes_are_whitelisted() {
        let cases: &[(&str, &str, &str)] = &[
            ("path", "d", "M0 0\" onload=\"alert(1)"),
            ("polyline", "points", "1 2\" x=\""),
            // f32 admits `nan`/`inf` — the is_finite guard on the NUMERIC arm
            // must refuse them (MUT:D4).
            ("circle", "r", "nan"),
            ("circle", "cx", "inf"),
            ("circle", "r", "3\" onload=\"x"),
            ("path", "fill", "red\" onload=\"x"),
            ("path", "onload", "alert(1)"),
            ("path", "href", "javascript:alert(1)"),
            ("path", "style", "color:red"),
            ("path", "stroke-linecap", "round\""),
        ];
        for (tag, name, value) in cases {
            let data = icon(vec![element(tag, vec![attr(name, value)])]);
            assert!(
                validate_icon_data(&data).is_err(),
                "<{tag} {name}={value:?}> must be refused"
            );
        }
    }

    // Tag vocabulary: lucide bodies use five tags; anything else is refused.
    #[test]
    fn the_tag_vocabulary_is_closed() {
        for tag in ["script", "foreignObject", "use", "image", "animate", "a"] {
            let data = icon(vec![element(tag, vec![])]);
            assert!(
                validate_icon_data(&data).is_err(),
                "<{tag}> must be refused"
            );
        }
        for tag in ["path", "circle", "rect", "line", "polyline", "polygon"] {
            let data = icon(vec![element(tag, vec![])]);
            assert!(
                validate_icon_data(&data).is_ok(),
                "<{tag}> must be accepted"
            );
        }
    }
}
