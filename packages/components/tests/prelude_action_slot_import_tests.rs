//! The documented import line must be enough to spell every props field.
//!
//! MUT:prelude-reexport-dropped — MEASURED EVIDENCE — `AdminHeaderProps::header_action_slots` shipped with
//! its field type (`PageActionRegistration`) reachable only by full path
//! (`hikari_components::layout::action_bar::PageActionRegistration`), while
//! every `admin-header.md` (9 locales) tells the host to write:
//!
//!     use hikari_components::*;          // AdminHeader, AdminHeaderProps, …
//!     use hikari_components::prelude::*; // rsx!, VNode, Element, …
//!
//! With those two lines and nothing else, that spelling failed to compile:
//! E0422 (`cannot find struct … PageActionRegistration`) on the field type,
//! E0433 on `PageActionSlot`, E0425 on `page_action_slot_rank` — three
//! errors, one per name the prelude did not carry. The Layout section of
//! `prelude.rs` re-exported `*Props` only, so a field's TYPE was invisible to
//! exactly the imports the docs hand out.
//!
//! This file is that host program, kept as a test so the import line cannot
//! drift away from the field it has to express again. It asserts nothing at
//! runtime — compiling it IS the assertion, and `scripts/component_api.py`
//! regenerates the doc table from the same struct, so a new un-preluded
//! field type fails here before it reaches a page.
//!
//! The build is deliberately import-narrow: `prelude::*` alone supplies
//! `rsx!`, `VNode`/`Element`, the props struct and the slot vocabulary. Adding
//! a `use hikari_components::layout::…` line here would reintroduce the
//! defect this file exists to catch. comment-gate-ok: the compile-level probe IS the mutation — deleting the prelude re-export turns this file red with three E04xx errors (verified twice by reviewers), so the anchor above names the arm and no separate mutant exists.

use hikari_components::prelude::*;

/// The canonical slots, as a host declares them — by the prelude's names.
fn registration(slot: PageActionSlot, seq: u64) -> PageActionRegistration {
    PageActionRegistration {
        slot: slot.as_str().to_string(),
        seq,
    }
}

#[test]
fn the_documented_import_line_spells_the_header_action_slots_field() {
    // Every canonical slot is nameable, and the rank lookup is too — the pair
    // the field's doc points a host at.
    assert_eq!(page_action_slot_rank("create"), Some(0));
    assert_eq!(page_action_slot_rank("window"), Some(3));

    let props = AdminHeaderProps {
        header_action_slots: vec![
            (
                registration(PageActionSlot::Window, 1),
                VNode::Text(VText::new("w")),
            ),
            (
                registration(PageActionSlot::Create, 0),
                VNode::Text(VText::new("c")),
            ),
        ],
        ..Default::default()
    };

    // The records order, the elements are the rows — `page_action_render_order`
    // is the prelude's entry point for exactly this pairing.
    let regs: Vec<PageActionRegistration> = props
        .header_action_slots
        .iter()
        .map(|(reg, _)| reg.clone())
        .collect();
    assert_eq!(page_action_render_order(&regs), vec![1, 0]);
    assert_eq!(props.header_action_slots.len(), 2);

    // The untagged wire strings stay reachable without an import of their own.
    assert_eq!(PageActionSlot::RETIRED_REFRESH, "refresh");
}
