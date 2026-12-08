//! Icon helper for non-rsx! contexts (VElement builder pattern).
//!
//! Provides [`icon_vnode`] to render a lucide glyph as an inline-SVG VNode,
//! for components that build their DOM imperatively via `VElement` rather
//! than declaratively via `rsx!`.

use tairitsu_vdom::{VElement, VNode, VText};

/// Render a glyph as an inline `<svg>` VNode.
///
/// The frame is lucide's `defaultAttributes` set, i.e. the same frame
/// [`crate::utils::icon::lucide_svg_markup`] builds: `fill="none"
/// stroke="currentColor"` over the icon's element body. A lucide glyph is a
/// stroke drawing — a `fill="currentColor"` frame would paint nothing at all.
/// `name` is an `MdiIcon` Display string. Returns an empty text node when the
/// name is not packed.
pub fn icon_vnode(name: &str, size: u32) -> VNode {
    let Some(data) = hikari_icons::get(name) else {
        return VNode::Text(VText::new(""));
    };
    let mut body = String::new();
    for element in data.elements {
        body.push('<');
        body.push_str(element.tag);
        for &(key, value) in element.attributes {
            body.push_str(&format!(" {key}=\"{value}\""));
        }
        body.push_str("/>");
    }
    if body.is_empty() {
        return VNode::Text(VText::new(""));
    }
    let view_box = data.view_box.unwrap_or("0 0 24 24");
    let svg = format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="{view_box}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{body}</svg>"#
    );
    VNode::Element(Box::new(
        VElement::new("span")
            .class("hk-icon-inline")
            .attr(
                "style",
                format!("display:inline-flex;align-items:center;width:{size}px;height:{size}px"),
            )
            .attr("aria-hidden", "true")
            .dangerous_inner_html(&svg),
    ))
}
