// packages/components/src/layout/action_bar.rs
//
// The action-bar slot palette and its render order — the Rust counterpart of
// Vue's `packages/vue/src/composables/useActionBar.ts` (`SLOT_RANK` +
// `orderActionRegistrations`, lines 84-155).
//
// This module ships NO component and NO sheet: it is the ordering FACILITY the
// layout family's action clusters consult, so a host composing an
// `AdminHeader` cluster (or any other cluster) pins the grammar's order in one
// place instead of re-deriving it per page. Vue expresses the grammar as a
// runtime-provided reactive bar; tairitsu has no `provide`/`inject` for an
// additive registration list (and `use_signal` / `use_state` are unavailable —
// ledger L48), so the Rust form is the PURE half: the slice→render-order
// projection a host calls while building its cluster. The registration channel
// itself stays the host's (`AdminHeaderProps::header_actions` is its seat
// today).
//
// The grammar's normative home is `docs/<locale>/design/page-chrome.md`
// ("The canonical slots"); `SLOT_RANK` in `useActionBar.ts` is its runtime
// mirror. This file is the Rust mirror of that mirror — when Vue adds a
// canonical purpose it adds the enum key AND the rank there, and the two
// changes here follow it.
//
// ── Vue comparator, transcribed line for line ──────────────────────────
//
// `orderActionRegistrations` (useActionBar.ts:149-155) is:
//
//     const canonical = regs
//       .filter((r) => r.slot in SLOT_RANK)
//       .sort((a, b) => SLOT_RANK[a.slot] - SLOT_RANK[b.slot] || a.seq - b.seq);
//     const customs = regs
//       .filter((r) => !(r.slot in SLOT_RANK))
//       .sort((a, b) => b.seq - a.seq);
//     return [...canonical, ...customs];
//
// Three semantic points a from-scratch port gets wrong, named here so the
// code below can be read against them (the ordering section further down adds
// a fourth: slots are NOT a single-key sort):
//
//   1. CUSTOMS ARE NOT "REGISTRATION ORDER". The canonical arm sorts by `seq`
//      ASCENDING; the customs arm sorts by `b.seq - a.seq`, i.e. DESCENDING —
//      the right-to-left stuffing rule ("the zone's right edge takes the
//      FIRST-registered custom", useActionBar.ts:74-78). A stable sort over
//      "{rank, then registration order}" reproduces neither: it would leave
//      customs in registration order, the exact mirror image of the grammar.
//   2. THE SECONDARY KEY IS `seq`, NOT the array position. `seq` is the bar's
//      per-provider monotonic counter (useActionBar.ts:163-166), unique across
//      every scope sharing the bar. Both arms therefore break ties on a TOTAL
//      order, so the comparator's result is fully determined by the data and
//      JS's sort stability never enters the answer. The Rust port keeps that
//      property (it sorts indices by `(primary, seq)`) instead of leaning on
//      `sort_by`'s stability for a case the Vue side does not create.
//   3. MEMBERSHIP IS `slot in SLOT_RANK`, and the retired Refresh slot is NOT
//      in it. `PageActionSlot.Refresh` survives only as a deprecated enum
//      member "so a stale registration names something" — it has no rank, so a
//      leftover registration sorts WITH the customs (useActionBar.ts:128-129).
//      Refresh is therefore deliberately absent from [`PageActionSlot::rank`],
//      and [`page_action_slot_rank`] returns `None` for its wire spelling.
//
// ── how a host orders things (and the trap that is NOT a shortcut) ──────
//
// `page_action_render_order` is THE ordering entry point: it splits the
// canonical and custom arms and sorts each the way Vue does.
//
// `slots.sort()` on a `[PageActionSlot]` is also sound — the variant order
// never ranks a later variant lower and the derived `Ord` is load-bearing for
// exactly that — but since `Create` and `Primary` share rank 0 it only
// yields the MONOTONIC order (not the `seq` tie-break a shared seat needs), and
// it only covers canonical slots, so it cannot order a mixed cluster.
//
// What does NOT work, and must not be offered as sugar, is
// `regs.sort_by_key(|r| page_action_slot_rank(&r.slot))` — or the same idea on a
// bare `&[&str]`. Two separate defects, both measured:
//
//   1. On a `&[&str]` the function pointer is not a valid key function at all:
//      `sort_by_key` wants `for<'a> fn(&'a &_) -> _`, while the function is
//      `fn(&str) -> Option<usize>` — E0631, it does not compile. The closure
//      form `|s| page_action_slot_rank(s)` compiles.
//   2. Either form sorts `Option` by `Ord`, and `None < Some(_)`. Customs would
//      land in FRONT of the canonical zone — the exact opposite of the grammar
//      ("customs ride AFTER the canonical ranks"). A `usize::MAX` key mapping
//      would fix the position, but a bare slice carries no `seq`, so the
//      stuffing rule (descending `seq` among customs) still cannot be honoured
//      there. Hence no sugar: the ordering needs the registration records.

/// The canonical top-right cluster slots (Vue: `PageActionSlot`,
/// useActionBar.ts:84-111) — a page's button declares its PURPOSE, and the
/// cluster renders canonical slots by rank regardless of the order they were
/// registered in.
///
/// Variant order IS the rank order — `Create` and `Primary` share rank 0, so
/// the order is MONOTONIC rather than strict: `Create` = `Primary` < `Filter`
/// < `Search` < `Window`. That is what makes the derived `Ord` agree with
/// [`Self::rank`] (never ranking a later variant lower); keep the declaration
/// order and the rank table moving together. The shared seat is the grammar's
/// (2026-12-12: a page's primary NON-create action takes the create's left
/// edge); a page declares one or the other, and when both arrive anyway the
/// render order breaks the tie on `seq`, exactly as Vue's `(rank, seq)` key does.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum PageActionSlot {
    /// The page's primary create action (the plus).
    Create,
    /// The page's primary NON-create action (connect / open a session / run):
    /// a solid, labelled button with the page's own glyph, in the create's
    /// seat. Vue: `PageActionSlot.Primary`, same rank as `Create`.
    Primary,
    /// The page's filter trigger.
    Filter,
    /// The page's search trigger (the list scaffold's keyword panel).
    Search,
    /// A page's secondary-window opener: an icon button that opens a window or
    /// panel holding content the page must NOT expand inline.
    Window,
}

impl PageActionSlot {
    /// The slot's canonical rank — lower renders further LEFT
    /// (Vue's `SLOT_RANK`, useActionBar.ts:121-131).
    ///
    /// Returns a bare `usize`, not an `Option`: every `PageActionSlot` variant
    /// IS canonical and therefore always ranked. The retired Refresh slot has no
    /// variant on purpose (module note, point 3) — it can only arrive as a
    /// wire STRING, and that path goes through [`page_action_slot_rank`], whose
    /// `Option` carries the retired-Refresh and custom absences. The two
    /// spellings are deliberately different types so the "no rank" case lives
    /// where it can actually happen.
    pub fn rank(self) -> usize {
        match self {
            PageActionSlot::Create => 0,
            PageActionSlot::Primary => 0,
            PageActionSlot::Filter => 1,
            PageActionSlot::Search => 2,
            PageActionSlot::Window => 3,
        }
    }

    /// The slot's wire spelling — the string Vue's `PageActionSlot` map carries
    /// and the one a host writes into a registration record.
    pub fn as_str(self) -> &'static str {
        match self {
            PageActionSlot::Create => "create",
            PageActionSlot::Primary => "primary",
            PageActionSlot::Filter => "filter",
            PageActionSlot::Search => "search",
            PageActionSlot::Window => "window",
        }
    }

    /// The wire spelling of the RETIRED refresh slot (Vue:
    /// `PageActionSlot.Refresh`, useActionBar.ts:101-104). Shipped as a constant
    /// rather than a variant because the slot has no rank: a registration that
    /// still names it is a leftover and sorts with the customs. A host holding
    /// a stale `"refresh"` string can keep naming it through this constant
    /// instead of hard-coding the literal.
    pub const RETIRED_REFRESH: &'static str = "refresh";
}

/// The rank of a wire SLOT spelling — Vue's `slot in SLOT_RANK`, so the
/// deliberate absences are data rather than an accident of a `match` arm:
///
///   * `None` for the retired Refresh spelling
///     ([`PageActionSlot::RETIRED_REFRESH`]) — "it has no rank, so it renders
///     with the customs" (useActionBar.ts:101-104);
///   * `None` for any other spelling — a CUSTOM slot.
///
/// Both `None`s are what the grammar treats the same way, which is why this is
/// one `Option` rather than a three-way enum.
///
/// This function is a CLASSIFICATION, not a sort key, and there is no legal
/// `sort_by_key` key over a bare string slice. `None` is the LEAST value in
/// `Ord`, so `slots.sort_by_key(page_action_slot_rank)` would file every custom
/// (and every retired-Refresh leftover) in FRONT of the canonical zone — the
/// exact opposite of "customs ride AFTER the canonical ranks". Passing the
/// function pointer directly does not even compile on a `&[&str]` (E0631: the
/// key function must take `&Self`). Ordering goes through
/// [`page_action_render_order`], which splits the arms and also has the `seq` a
/// bare slice lacks — the stuffing rule cannot be recovered from the rank
/// alone.
pub fn page_action_slot_rank(slot: &str) -> Option<usize> {
    match slot {
        "create" => Some(PageActionSlot::Create.rank()),
        "primary" => Some(PageActionSlot::Primary.rank()),
        "filter" => Some(PageActionSlot::Filter.rank()),
        "search" => Some(PageActionSlot::Search.rank()),
        "window" => Some(PageActionSlot::Window.rank()),
        _ => None,
    }
}

/// One action-bar registration (Vue: `ActionBarRegistration`,
/// useActionBar.ts:134-141): the declared slot plus its registration
/// sequence number.
///
/// `seq` is the bar's per-provider monotonic counter, NOT the registration's
/// array position. The distinction matters wherever registrations from
/// different scopes compose: the Vue counter lives on the bar
/// ("one counter for every scope sharing this bar"), and this type inherits
/// that contract — a host numbering registrations per piece must keep the
/// number globally monotonic, or the stuffing rule's comparison loses its
/// footing.
///
/// `seq`'s two jobs differ by arm: a CANONICAL slot is keyed by `(rank, seq)`,
/// so `seq` acts only as an INTRA-rank tiebreak; a CUSTOM slot has no rank and
/// is ordered by `seq` ALONE (descending — see
/// [`page_action_render_order`]).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PageActionRegistration {
    /// The button's purpose: a canonical [`PageActionSlot`] spelling, the
    /// retired refresh spelling, or a custom string.
    pub slot: String,
    /// The registration sequence (Vue: `seq`).
    pub seq: u64,
}

/// Sort registrations into RENDER ORDER, as INDICES into the input slice.
///
/// Returns `Vec<usize>` rather than a sorted `Vec<PageActionRegistration>` for
/// the reason the family's other order helpers do (`minimap_3d_gizmo_draw_order`
/// returns indices too): the caller usually holds the payload — VNodes, hosted
/// elements — beside the registration record, and cloning that payload to
/// reorder it would be the expensive half of this call. The caller reads
/// `order.into_iter().map(|i| &regs[i])`.
///
/// Semantics, transcribed from `orderActionRegistrations`
/// (useActionBar.ts:149-155 — see the module note for the three traps):
///
///   * canonical slots (a slot with a rank) come first, ascending by rank;
///     same-rank entries break on ascending `seq`;
///   * customs (no rank — INCLUDING a leftover refresh spelling) come after
///     them, DESCENDING by `seq` — the right-to-left stuffing rule, so the
///     first-registered custom holds the zone's right edge;
///   * the canonical zone therefore never moves, and customs never interleave
///     with it.
///
/// An empty slice yields an empty order; a single element yields `[0]`
/// whatever its slot.
pub fn page_action_render_order(regs: &[PageActionRegistration]) -> Vec<usize> {
    let mut canonical: Vec<usize> = Vec::new();
    let mut customs: Vec<usize> = Vec::new();
    for (index, reg) in regs.iter().enumerate() {
        if page_action_slot_rank(&reg.slot).is_some() {
            canonical.push(index);
        } else {
            customs.push(index);
        }
    }
    // The Vue arm is `.sort((a, b) => RANK[a] - RANK[b] || a.seq - b.seq)`: the
    // rank first, then the sequence ASCENDING. Sorting indices by that key pair
    // reproduces it exactly; `seq` being unique in a well-formed bar means no
    // comparison reaches a tie, and `sort_by`'s stability covers a malformed one
    // (two registrations sharing a `seq` keep their input order, which is the
    // only self-consistent reading).
    canonical.sort_by(|a, b| {
        let left = &regs[*a];
        let right = &regs[*b];
        let left_rank = page_action_slot_rank(&left.slot).unwrap_or(usize::MAX);
        let right_rank = page_action_slot_rank(&right.slot).unwrap_or(usize::MAX);
        left_rank
            .cmp(&right_rank)
            .then_with(|| left.seq.cmp(&right.seq))
    });
    // The Vue arm is `.sort((a, b) => b.seq - a.seq)`: DESCENDING — the mirror
    // image of the canonical arm. This is the stuffing rule, not a slip.
    customs.sort_by(|a, b| regs[*b].seq.cmp(&regs[*a].seq));

    let mut order = canonical;
    order.extend(customs);
    order
}

#[cfg(test)]
mod tests {
    use super::*;

    fn reg(slot: &str, seq: u64) -> PageActionRegistration {
        PageActionRegistration {
            slot: slot.to_string(),
            seq,
        }
    }

    /// The slots of a slice in render order — the shape the Vue pin asserts.
    fn order_of(regs: &[PageActionRegistration]) -> Vec<String> {
        page_action_render_order(regs)
            .into_iter()
            .map(|index| regs[index].slot.clone())
            .collect()
    }

    // ── the rank table ───────────────────────────────────────────────────

    #[test]
    fn canonical_ranks_match_the_vue_slot_rank_table() {
        // MUT:rank-table-reordered
        // Vue SLOT_RANK (useActionBar.ts:121-131): Create=0 Primary=0 Filter=1
        // Search=2 Window=3.
        assert_eq!(PageActionSlot::Create.rank(), 0);
        assert_eq!(PageActionSlot::Primary.rank(), 0);
        assert_eq!(PageActionSlot::Filter.rank(), 1);
        assert_eq!(PageActionSlot::Search.rank(), 2);
        assert_eq!(PageActionSlot::Window.rank(), 3);
    }

    #[test]
    fn the_wire_spellings_are_the_vue_enum_values() {
        assert_eq!(PageActionSlot::Create.as_str(), "create");
        assert_eq!(PageActionSlot::Primary.as_str(), "primary");
        assert_eq!(PageActionSlot::Filter.as_str(), "filter");
        assert_eq!(PageActionSlot::Search.as_str(), "search");
        assert_eq!(PageActionSlot::Window.as_str(), "window");
        assert_eq!(PageActionSlot::RETIRED_REFRESH, "refresh");
        // The rank lookup and the enum agree for every canonical variant.
        for slot in [
            PageActionSlot::Create,
            PageActionSlot::Primary,
            PageActionSlot::Filter,
            PageActionSlot::Search,
            PageActionSlot::Window,
        ] {
            assert_eq!(page_action_slot_rank(slot.as_str()), Some(slot.rank()));
        }
    }

    #[test]
    fn the_slot_lookup_is_an_exact_match_not_a_prefix_or_case_fold() {
        // MUT:slot-lookup-prefix-matches
        // MUT:slot-lookup-case-folded
        // Vue's membership test is `slot in SLOT_RANK`, i.e. exact string
        // equality against the object keys. A `starts_with` lookup would
        // promote a page's own "create-draft" custom to the Create rank, and a
        // case-folded lookup would promote "Filter" — both silently displace
        // the canonical zone, which the grammar forbids.
        assert_eq!(page_action_slot_rank("create"), Some(0));
        for near_miss in [
            "create-extra",
            "create_draft",
            "creates",
            "Create",
            "CREATE",
            "Filter",
            "filtered",
            " search",
            "search ",
            "windows",
            "window-pane",
            "refreshed",
            "Refresh",
        ] {
            assert_eq!(
                page_action_slot_rank(near_miss),
                None,
                "{near_miss:?} must stay a custom slot"
            );
        }
    }

    #[test]
    fn the_declaration_order_never_ranks_a_later_variant_lower() {
        // `slots.sort()` on the enum is the family's sugar form; it is only
        // honest while the variants are declared in rank order.
        let mut slots = [
            PageActionSlot::Window,
            PageActionSlot::Primary,
            PageActionSlot::Create,
            PageActionSlot::Search,
            PageActionSlot::Filter,
        ];
        slots.sort();
        // The two rank-0 seats sort by declaration (create first) — the
        // sugar form stays usable, it just cannot express the seq tie-break
        // a mixed bar needs (that is page_action_render_order's job).
        assert_eq!(
            slots,
            [
                PageActionSlot::Create,
                PageActionSlot::Primary,
                PageActionSlot::Filter,
                PageActionSlot::Search,
                PageActionSlot::Window,
            ]
        );
    }

    #[test]
    fn the_primary_slot_shares_the_create_seat_and_sorts_left_of_the_rest() {
        // The Rust mirror of useActionBar.test.ts "seats the primary action
        // at the create's left edge": without the rank, "primary" is a
        // custom and stuffs RIGHT of the window.
        // MUT:primary-rank-dropped
        let regs = [
            reg("window", 0),
            reg("primary", 1),
            reg("custom-x", 2),
            reg("search", 3),
            reg("filter", 4),
        ];
        assert_eq!(
            order_of(&regs),
            vec!["primary", "filter", "search", "window", "custom-x"]
        );
        assert_eq!(page_action_slot_rank("primary"), Some(0));
        // Near-misses stay customs.
        assert_eq!(page_action_slot_rank("Primary"), None);
        assert_eq!(page_action_slot_rank("primary-action"), None);
    }

    #[test]
    fn the_derived_ord_never_ranks_a_later_variant_lower() {
        // With two rank-0 variants the order is monotonic, not strict: the
        // derived `Ord` must agree with `rank` wherever it compares.
        let all = [
            PageActionSlot::Create,
            PageActionSlot::Primary,
            PageActionSlot::Filter,
            PageActionSlot::Search,
            PageActionSlot::Window,
        ];
        for left in all {
            for right in all {
                if left < right {
                    assert!(left.rank() <= right.rank(), "{left:?} < {right:?}");
                }
                if left == right {
                    assert_eq!(left.rank(), right.rank());
                }
            }
        }
        assert!(PageActionSlot::Create < PageActionSlot::Primary);
        assert_eq!(
            PageActionSlot::Create.rank(),
            PageActionSlot::Primary.rank()
        );
    }

    #[test]
    fn the_retired_refresh_slot_has_no_rank_and_customs_are_customs() {
        // Vue: `Refresh` is a deprecated member with NO SLOT_RANK entry
        // (useActionBar.ts:128-129) — a leftover, not chrome.
        // MUT:refresh-rank-restored
        assert_eq!(page_action_slot_rank(PageActionSlot::RETIRED_REFRESH), None);
        assert_eq!(page_action_slot_rank("refresh"), None);
        // Any other spelling is a custom slot.
        assert_eq!(page_action_slot_rank("custom-x"), None);
        assert_eq!(page_action_slot_rank(""), None);
    }

    #[test]
    fn the_retired_refresh_spelling_is_a_custom_not_a_canonical() {
        // The retired spelling must land in the CUSTOMS zone and obey the
        // stuffing rule with them — not behind the canonical zone as a
        // rank-less tail of it. Registered between two customs it takes its
        // `seq` place among them.
        let regs = [
            reg("first", 1),
            reg(PageActionSlot::RETIRED_REFRESH, 2),
            reg("second", 3),
        ];
        assert_eq!(order_of(&regs), vec!["second", "refresh", "first"]);
    }

    // ── the canonical arm ───────────────────────────────────────────────

    #[test]
    fn orders_the_canonical_slots_by_rank_regardless_of_registration_order() {
        // MUT:rank-table-reordered
        // The Vue pin's first case (useActionBar.test.ts, "orders the canonical
        // slots by rank regardless of registration order").
        let regs = [
            reg("refresh", 0),
            reg("custom-x", 1),
            reg("filter", 2),
            reg("create", 3),
        ];
        assert_eq!(
            order_of(&regs),
            vec!["create", "filter", "custom-x", "refresh"]
        );
    }

    #[test]
    fn ranks_window_right_of_search_left_of_customs() {
        // MUT:window-rank-dropped MUT:refresh-rank-restored
        // The Vue pin's second case, which pins the whole ladder including the
        // retired refresh slot riding with the customs. Both markers match the
        // Vue case's own pair (useActionBar.test.ts:589): dropping the window
        // rank moves the ladder, restoring a rank for the retired refresh slot
        // pulls the leftover out of the customs zone — this case sees either.
        let regs = [
            reg("window", 0),
            reg("refresh", 1),
            reg("search", 2),
            reg("custom-x", 3),
            reg("filter", 4),
            reg("create", 5),
        ];
        assert_eq!(
            order_of(&regs),
            vec![
                "create", "filter", "search", "window", "custom-x", "refresh"
            ]
        );
    }

    #[test]
    fn breaks_same_rank_ties_on_ascending_sequence() {
        // Vue's canonical comparator ends `|| a.seq - b.seq`: two filters tie on
        // rank and order by seq ASCENDING, whatever order they arrived in.
        let regs = [reg("filter", 5), reg("filter", 2)];
        let seqs: Vec<u64> = page_action_render_order(&regs)
            .into_iter()
            .map(|index| regs[index].seq)
            .collect();
        assert_eq!(seqs, vec![2, 5]);
    }

    #[test]
    fn sorts_the_canonical_zone_by_rank_even_when_fully_reversed() {
        let regs = [
            reg("window", 0),
            reg("search", 1),
            reg("filter", 2),
            reg("create", 3),
        ];
        assert_eq!(
            order_of(&regs),
            vec!["create", "filter", "search", "window"]
        );
    }

    // ── the customs arm (the trap) ──────────────────────────────────────

    #[test]
    fn stuffs_customs_right_to_left_the_first_registered_is_rightmost() {
        // MUT:customs-registration-order
        // Vue pin: "stuffs customs right-to-left: the FIRST-registered custom is
        // rightmost". In render (left-to-right) order that READS reversed —
        // "third second first" — because the right edge takes the first arrival.
        // A stable sort in registration order would emit
        // ["create", "first", "second", "third"] and pass a careless pin.
        let regs = [
            reg("create", 0),
            reg("first", 1),
            reg("second", 2),
            reg("third", 3),
        ];
        assert_eq!(order_of(&regs), vec!["create", "third", "second", "first"]);
    }

    #[test]
    fn stuffs_customs_on_sequence_not_on_slice_position() {
        // `seq` is the bar's counter, so slice position is NOT evidence: customs
        // whose slice order disagrees with their sequence still stuff by seq.
        // A port that reversed the slice would pass the case above and fail
        // this one.
        let regs = [reg("early", 0), reg("late", 9)];
        assert_eq!(order_of(&regs), vec!["late", "early"]);
    }

    #[test]
    fn equal_sequences_among_customs_keep_their_input_order() {
        // A malformed bar (two registrations sharing a counter) is the ONLY way
        // the comparator reaches a tie; the stable sort then keeps the input
        // order, which is the only self-consistent reading.
        let regs = [reg("a", 7), reg("b", 7), reg("c", 7)];
        assert_eq!(order_of(&regs), vec!["a", "b", "c"]);
    }

    // ── the shapes the caller actually hits ─────────────────────────────

    #[test]
    fn an_empty_cluster_orders_to_nothing() {
        assert!(page_action_render_order(&[]).is_empty());
    }

    #[test]
    fn a_single_registration_orders_to_itself() {
        assert_eq!(page_action_render_order(&[reg("create", 0)]), vec![0]);
        assert_eq!(page_action_render_order(&[reg("custom-x", 0)]), vec![0]);
        assert_eq!(
            page_action_render_order(&[reg(PageActionSlot::RETIRED_REFRESH, 4)]),
            vec![0]
        );
    }

    #[test]
    fn a_customs_only_cluster_is_fully_stuffed() {
        let regs = [reg("first", 0), reg("second", 1), reg("third", 2)];
        assert_eq!(order_of(&regs), vec!["third", "second", "first"]);
    }

    #[test]
    fn the_order_is_a_permutation_of_the_input() {
        // No registration may be dropped or duplicated by the projection.
        let regs = [
            reg("create", 4),
            reg("custom-b", 1),
            reg("window", 0),
            reg("refresh", 2),
            reg("filter", 3),
            reg("custom-a", 5),
        ];
        // And the order itself is pinned: canonical by rank (create 4, filter 3,
        // window 0 — seq ties never bite across ranks), then the customs by
        // DESCENDING seq (custom-a 5, refresh 2, custom-b 1).
        assert_eq!(
            order_of(&regs),
            vec![
                "create", "filter", "window", "custom-a", "refresh", "custom-b"
            ]
        );
        let mut order = page_action_render_order(&regs);
        order.sort_unstable();
        assert_eq!(order, vec![0, 1, 2, 3, 4, 5]);
    }
}
