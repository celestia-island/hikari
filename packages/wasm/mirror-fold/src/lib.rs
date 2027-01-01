//! hikari-wasm-mirror-fold — the mirror components' fold bridge (slice 1).
//!
//! Wraps the hikari_components Rust mirror's interactive fold family so a
//! browser runtime can drive it without a tairitsu host: render one
//! instance's HTML, flip a node in the controlled fold state, re-render.
//! Slice 1 carries the JSON tree (the W283 user-reported component); the
//! WIT contract is additive, so later slices add components without
//! breaking the world id.
//!
//! The render path is the SAME code the docs fences execute —
//! `JsonTree(props).render_to_html()` over hikari_components — so the wasm
//! bridge cannot drift from the canonical renderer: there is no second
//! implementation, only this one, running on the other side of the WIT
//! boundary.

#[cfg(target_family = "wasm")]
mod bindings {
    // The generated Guest dispatch expands to one many-argument function;
    // wit_bindgen's shape is the contract, not a smell.
    #![allow(clippy::too_many_arguments)]

    use super::MirrorFold;

    wit_bindgen::generate!({
        path: "wit",
        world: "mirror-fold",
    });
    export!(MirrorFold);
}

use hikari_components::display::json_tree::{JsonTree, JsonTreeProps, json_try_parse_container};

/// Render one JSON-tree instance from the WIT record.
///
/// `expanded` == empty seeds the Vue initial set (root + direct
/// containers) via the mirror's own `json_initial_expanded`; a non-empty
/// list is the controlled expanded set verbatim.
pub fn render_json_tree(text: &str, max_depth: u32, expanded: &[u64]) -> Result<String, String> {
    if text.is_empty() {
        return Err("props.text is empty".to_string());
    }
    let parsed = json_try_parse_container(text)
        .ok_or_else(|| "props.text is not a JSON container (object or array)".to_string())?;
    // The mirror model numbers nodes in usize; the WIT contract carries
    // u64 (the boundary conversion, W354).
    let expanded_ids = if expanded.is_empty() {
        None
    } else {
        Some(
            expanded
                .iter()
                .map(|id| *id as usize)
                .collect::<Vec<usize>>(),
        )
    };
    let vnode = JsonTree(JsonTreeProps {
        text: text.to_string(),
        value: Some(parsed),
        max_depth: max_depth as usize,
        expanded: expanded_ids,
        ..Default::default()
    });
    Ok(vnode.render_to_html())
}

/// Flip one node in the expanded set (WIT `toggle-json-tree`).
pub fn toggle_json_tree(
    text: &str,
    max_depth: u32,
    state_expanded: &[u64],
    node_id: u64,
) -> Result<Vec<u64>, String> {
    if text.is_empty() {
        return Err("props.text is empty".to_string());
    }
    // The node id must belong to this tree: parse and walk the model so a
    // bogus id cannot smuggle an arbitrary fold state past the caller.
    let parsed = json_try_parse_container(text)
        .ok_or_else(|| "props.text is not a JSON container (object or array)".to_string())?;
    let root = hikari_components::display::json_tree::json_tree(&parsed, max_depth as usize)
        .ok_or_else(|| "props.text is not a JSON container (object or array)".to_string())?;
    fn walk(node: &hikari_components::display::json_tree::JsonNode, ids: &mut Vec<u64>) {
        ids.push(node.id as u64);
        for child in &node.children {
            walk(child, ids);
        }
    }
    let mut all_ids = Vec::new();
    walk(&root, &mut all_ids);
    if !all_ids.contains(&node_id) {
        return Err(format!("node id {node_id} is not part of this tree"));
    }
    // Symmetric with node_id (W377 S3-2): every carried state member must
    // also belong to this tree, so a stale id cannot smuggle a fold state
    // that the rendered tree cannot represent.
    for id in state_expanded {
        if !all_ids.contains(id) {
            return Err(format!("state member {id} is not part of this tree"));
        }
    }

    let node_id_usize = node_id as usize;
    let mut next = state_expanded
        .iter()
        .map(|id| *id as usize)
        .collect::<Vec<usize>>();
    if let Some(pos) = next.iter().position(|id| *id == node_id_usize) {
        next.remove(pos);
    } else {
        next.push(node_id_usize);
    }
    Ok(next.into_iter().map(|id| id as u64).collect())
}

// FACTS (restated after the W373 adv review disproved the earlier
// "unreachable" argument — W377 S2-2):
//
// WHY THE SYMBOL EXISTS HERE: tairitsu_web's wit_platform declares
// `unsafe extern "C" { fn tairitsu_component_bootstrap(); }` and rust-lld
// refuses the wasip2 link while it is undefined. An empty definition
// satisfies the linker for this static-render component.
//
// WHO CAN CALL IT: the component EXPORTS tairitsu's full browser world —
// `jco wit` on the built artifact shows tairitsu-browser:full/lifecycle
// @0.2.0 among the exports, because hikari_components' dependency chain
// pulls the whole tairitsu web platform in (W377 S3-1: the export face is
// wider than the declared WIT world; narrowing it needs a build-model
// change in hikari_components and is tracked as a follow-up, not done
// here). A host that follows the tairitsu convention and calls
// lifecycle.start() therefore reaches this function.
//
// WHAT HAPPENS IF CALLED: this deliberately TRAPS (wasm unreachable). The
// real bootstrap initialises the tairitsu environment that this
// static-render bridge never sets up; silently skipping it would leave
// half-initialised state for every later tairitsu call. Failing loudly is
// the honest behaviour — drive the WIT exports (render-json-tree /
// toggle-json-tree) instead. If a later slice needs the real lifecycle,
// the stub must become a genuine import provided by the embedding
// runtime, not a local definition.
#[cfg(target_family = "wasm")]
#[unsafe(no_mangle)]
pub extern "C" fn tairitsu_component_bootstrap() {
    panic!(
        "tairitsu lifecycle is not supported by the mirror-fold static-render bridge; drive the WIT exports (render-json-tree / toggle-json-tree) instead"
    );
}

#[cfg(target_family = "wasm")]
struct MirrorFold;

#[cfg(target_family = "wasm")]
impl bindings::Guest for MirrorFold {
    fn render_json_tree(
        props: bindings::celestia::hikari_mirror_fold::types::JsonTreeProps,
    ) -> Result<String, String> {
        crate::render_json_tree(&props.text, props.max_depth, &props.expanded)
    }

    fn toggle_json_tree(
        props: bindings::celestia::hikari_mirror_fold::types::JsonTreeProps,
        state: bindings::celestia::hikari_mirror_fold::types::FoldState,
        node_id: u64,
    ) -> Result<bindings::celestia::hikari_mirror_fold::types::FoldState, String> {
        let expanded =
            crate::toggle_json_tree(&props.text, props.max_depth, &state.expanded, node_id)?;
        Ok(bindings::celestia::hikari_mirror_fold::types::FoldState { expanded })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const PAYLOAD: &str =
        "{\"regions\":[\"fra\",\"nrt\",\"iad\"],\"limits\":{\"rps\":1200,\"burst\":60}}";

    #[test]
    fn render_returns_the_native_fold_html() {
        let html = render_json_tree(PAYLOAD, 8, &[]).expect("renders");
        // Native details/summary fold marks (the #2215 contract).
        assert!(html.contains("<details"), "{html}");
        assert!(html.contains("<summary"), "{html}");
        assert!(html.contains("Array(3)"), "{html}");
        assert!(html.contains("regions"), "{html}");
        // Initial expanded set: root + direct containers.
        assert!(html.contains(" open=\"\""), "{html}");
    }

    #[test]
    fn render_honours_the_controlled_expanded_set() {
        // Post-order ids for this payload: fra=0, nrt=1, iad=2, regions=3,
        // rps=4, burst=5, limits=6, root=7.
        // Root + regions expanded: regions shows its open badge. The state
        // carrier is the native open attribute only (the merged #2217 kept
        // no data-open on details).
        let html = render_json_tree(PAYLOAD, 8, &[7, 3]).expect("renders");
        assert!(html.contains(" open=\"\""), "{html}");
        assert!(html.contains("Array(3)"), "{html}");
        // Regions collapsed again: the preview replaces the badge and the
        // open markers disappear.
        let folded = render_json_tree(PAYLOAD, 8, &[7]).expect("renders");
        assert!(folded.contains("\"fra\", \"nrt\", \"iad\""), "{folded}");
        assert!(!folded.contains("Array(3)"), "{folded}");
        // Fully closed: no open markers anywhere.
        let closed = render_json_tree(PAYLOAD, 8, &[99]).expect("renders");
        assert!(!closed.contains(" open=\"\""), "{closed}");
    }

    #[test]
    fn toggle_flips_membership_and_validates_the_node() {
        assert_eq!(
            toggle_json_tree(PAYLOAD, 8, &[], 0).unwrap(),
            vec![0],
            "a new id joins the expanded set"
        );
        assert!(
            toggle_json_tree(PAYLOAD, 8, &[0], 0).unwrap().is_empty(),
            "toggling twice flips back out"
        );
        // A CONTAINER id flips too (W378 S3-2: the root, post-order id 7).
        assert_eq!(
            toggle_json_tree(PAYLOAD, 8, &[], 7).unwrap(),
            vec![7],
            "the root container joins the expanded set"
        );
        assert!(
            toggle_json_tree(PAYLOAD, 8, &[], 999).is_err(),
            "bogus ids are refused"
        );
        // Symmetric with node_id (W377 S3-2): a state member outside the
        // tree is refused exactly like a bogus node id.
        assert!(
            toggle_json_tree(PAYLOAD, 8, &[777], 0).is_err(),
            "bogus state members are refused"
        );
        assert!(
            render_json_tree("", 8, &[]).is_err(),
            "empty payload refused"
        );
    }

    #[test]
    fn render_max_depth_truncates_the_tree() {
        // W378 S3-1: max_depth gates tree CONSTRUCTION — deeper containers
        // render without their children. Payload: 0=[1=[2=[3=[4=[5=[6]]]]]]
        // (ids 0..=6 post-order; only the root container).
        let deep = "[1,[2,[3,[4,[5,[6]]]]]]";
        let full = render_json_tree(deep, 8, &[0]).expect("renders");
        let truncated = render_json_tree(deep, 1, &[0]).expect("renders");
        // The full render walks to the deepest leaf.
        assert!(full.contains(">6<"), "the depth-6 leaf renders: {full}");
        // max_depth = 1 stops after the root container's own children.
        assert!(
            truncated.len() < full.len(),
            "the truncated render is strictly smaller: {} vs {}",
            truncated.len(),
            full.len()
        );
        assert!(
            !truncated.contains(">4<"),
            "depth-4 content must not render at max_depth 1: {truncated}"
        );
    }
}
