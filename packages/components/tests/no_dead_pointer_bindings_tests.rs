//! Dead-binding guard for the wasm32-wasip2 event channel (ledger L88).
//!
//! **Updated for tairitsu 0.5.24.** The glue now type-dispatches the `pointer*`
//! family and `wheel` on top of the mouse / keyboard / focus / input families:
//! `packages/web/src/wit_platform.rs` reads the event back through the
//! `pointer-event` / `wheel-event` getter interfaces and builds a real
//! `PointerEvent` / `WheelEvent` (celestia-island/tairitsu#104). A
//! `PointerEvent` handler now runs, so binding `onpointerdown` /
//! `on_pointermove` / `onwheel` is supported. That includes the two bindings
//! this guard used to allowlist: they were dead only because of the wire, so
//! they are live now.
//!
//! Still untyped: `touch*`, `drag*`, `drop` and every other DOM event falls
//! through to `onGenericEvent(listenerId, eventHandle, eventType)`, which
//! carries the type string and a live handle but NO data. A handler that asks
//! for `TouchEvent` / `DragEvent` never matches its downcast and silently never
//! runs.
//!
//! That failure is INVISIBLE: it does not fail to compile, it does not fail at
//! runtime, it just makes an interaction inert on a real device. A Rust
//! component that binds one of those families therefore looks correct in review
//! and in CI. These two shapes are the whole trap:
//!
//!   1. a builder call — `.on_touchstart(..)`, `.on_dragover(..)`;
//!   2. an rsx attribute — `ontouchstart: ..`, `ondragstart: ..`,
//!      `ondrop: ..` (with a value, or in the bare shorthand form).
//!
//! Binding the POINTER family (`onpointerdown` / `on_pointermove` /
//! `on_pointerup`) is the default spelling for a gesture; the mouse family
//! stays typed and legitimate for a mouse-only seam (`click`, hover pairs).
//! The `thread_local` + `buttons == 0` release edge remains how a drag ends
//! when its release lands outside the element (there is no document/window
//! listener seam — `tairitsu_vdom::DomOps` is element-scoped — and no
//! component-side pointer capture either).
//!
//! A hit is not necessarily a bug to fix in this crate: the two shapes are also
//! the honest spelling of an interaction that genuinely cannot be preserved
//! (a file `drop` needs `DataTransfer`, a pinch needs distinct pointer ids).
//! Those cases must be DELETED or explicitly allowlisted below with a reason —
//! never left bound-but-dead.
//!
//! ONE PRESS IDENTITY IS NOT ENOUGH. A surface that folds a press into a
//! single registry slot must key that slot by `PointerEvent::pointer_id`
//! **plus** `button`, never by `pointer_id` alone. `pointer_id` identifies the
//! CONTACT, not the button: every button of one mouse reports the same id, so
//! a `pointer_id`-only match is strictly weaker than matching `button` and two
//! concurrent contacts (a touch pinch) collapse into one entry — the second
//! finger overwrites the first, and the pinch machine never sees a second
//! pointer. The binding pins in `scene/node_canvas.rs` and `scene/board_3d.rs`
//! cover the id half; the `button` half rides the same tuple.
//! comment-gate-ok: module prose describing the two-contacts assertions in
//! `scene/node_canvas.rs` tests below; their `MUT:` notes carry the anchors.
//!
//! The OTHER half of the same rule, and the one this file was missing until
//! now: a gesture surface must not be bound to the mouse family when the
//! pointer family is available. The two guards are complements —
//!
//!   * `no_dead_pointer_touch_drag_bindings_outside_the_allowlist` catches a
//!     binding whose payload never arrives (it can never run);
//!     comment-gate-ok: prose naming that test's own negative controls; the
//!     guard's positive controls live inside the test and are their own pin.
//!   * `the_gesture_surfaces_bind_the_pointer_family` catches a gesture that
//!     RUNS but only for a mouse (touch and pen produce no `mousemove`
//!     sequence, so the surface is inert on a touch screen).
//!     comment-gate-ok: prose describing what that test asserts below; the
//!     behaviour is the assertion itself, and the `MUT:` anchor sits inside
//!     that test's body, inside its own `assert!` message block.
//!
//! The second one is a POSITIVE assertion over an explicit file list: each
//! listed file must carry a pointer-family binding AND must not carry a
//! `mousedown` / `mousemove` / `mouseup` binding. `wheel`, `dblclick`,
//! `contextmenu` and the hover pair (`mouseenter` / `mouseleave`, plus
//! `click`) are NOT part of the gesture chain and are deliberately out of
//! scope — they stay on the mouse family where the surface reads them.

use std::path::{Path, PathBuf};

/// Files that may still carry a dead binding, each with the reason it is
/// allowed. An entry is a DEBT marker, not a licence: when the upstream glue
/// starts typing the family, delete the row. The guard fails on unlisted hits,
/// not on unused rows.
///
/// Both former rows are gone with tairitsu 0.5.24. `feedback/tooltip.rs`'s
/// `onpointerdown` touch/pen handover (it discriminates via
/// `PointerEvent::pointer_type`) and `layout/face_shell.rs`'s
/// `onpointerenter/leave/move` rail hover machine were kept pointer-typed
/// precisely because the mouse wire could not synthesise a non-mouse pointer
/// type — the host now ships that typed dispatch, so they are live bindings and
/// need no debt marker.
const ALLOWED: &[(&str, &str)] = &[];

/// The rsx attribute / builder name prefixes the glue cannot deliver typed.
/// `pointer` left this list in tairitsu 0.5.24; `drop` is its own name (not a
/// `drag*` prefix) and rides the same data-less channel, so it belongs to the
/// same trap: an `ondrop:` binding can only ever be a `DragEvent` handler that
/// never fires.
const POISONED_FAMILIES: [&str; 3] = ["touch", "drag", "drop"];

/// The gesture surfaces that MUST be bound to the pointer family, relative to
/// `src/`. The member list is the wave brief's: the graph board (the template
/// this rule was written from, which already carried its own in-crate mirror
/// assertion `board_binds_the_pointer_family_not_the_mouse_family`), the other
/// seven `scene/` gesture surfaces, and the media slider's seek track.
///
/// An entry is a CLAIM about the file, not a snapshot: deleting a file (or
/// dropping its gesture) has to prune the row, which
/// `every_pointer_surface_entry_names_a_real_file` enforces.
const POINTER_GESTURE_SURFACES: [&str; 9] = [
    "scene/board.rs",
    "scene/board_3d.rs",
    "scene/draggable_grid.rs",
    "scene/draggable_list.rs",
    "scene/kanban.rs",
    "scene/minimap.rs",
    "scene/minimap_3d.rs",
    "scene/node_canvas.rs",
    "display/media_slider.rs",
];

/// Every spelling of a `down` / `move` / `up` binding on a gesture family.
/// The list is deliberately exhaustive over both shapes (builder + rsx
/// attribute) so the check is a plain substring search instead of a parser:
/// a false NEGATIVE is what this guard exists to prevent, and the false
/// POSITIVE risk is bounded by the files being hand-listed.
const POINTER_BINDINGS: [&str; 9] = [
    "on_event(\"pointerdown\"",
    "on_event(\"pointermove\"",
    "on_event(\"pointerup\"",
    "onpointerdown",
    "onpointermove",
    "onpointerup",
    "on_pointerdown",
    "on_pointermove",
    "on_pointerup",
];

/// The mouse family's counterparts of [`POINTER_BINDINGS`] — the shapes a
/// gesture surface must NOT carry. `click` / `dblclick` / `contextmenu` /
/// `mouseenter` / `mouseleave` / `wheel` are absent on purpose (prose above).
const MOUSE_GESTURE_BINDINGS: [&str; 9] = [
    "on_event(\"mousedown\"",
    "on_event(\"mousemove\"",
    "on_event(\"mouseup\"",
    "onmousedown",
    "onmousemove",
    "onmouseup",
    "on_mousedown",
    "on_mousemove",
    "on_mouseup",
];

fn source_root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("src")
        .canonicalize()
        .expect("the crate's src/ directory must exist next to Cargo.toml")
}

/// Every `.rs` file under `src/`, relative to `src/`, in a stable order.
fn rust_sources(dir: &Path, base: &Path, out: &mut Vec<(String, PathBuf)>) {
    let entries = std::fs::read_dir(dir).unwrap_or_else(|e| panic!("read {}: {e}", dir.display()));
    for entry in entries {
        let entry = entry.expect("readable dir entry");
        let path = entry.path();
        if path.is_dir() {
            rust_sources(&path, base, out);
        } else if path.extension().is_some_and(|ext| ext == "rs") {
            let rel = path
                .strip_prefix(base)
                .expect("path lives under src/")
                .to_string_lossy()
                .replace('\\', "/");
            out.push((rel, path));
        }
    }
}

fn is_doc_line(line: &str) -> bool {
    // `//`, `///` and `//!` lines are prose — the delta notes in the headers
    // discuss these very shapes, so scanning them would flag documentation.
    line.trim_start().starts_with("//")
}

/// The identifier that immediately follows `on` at `idx`, if any.
fn ident_from(text: &str, idx: usize) -> String {
    text[idx..]
        .chars()
        .take_while(|c| c.is_ascii_alphanumeric() || *c == '_')
        .collect()
}

fn poisoned_family(ident: &str) -> bool {
    // `gotpointercapture` / `lostpointercapture` used to need a special case
    // here; they are part of the `pointer*` family the host now types
    // (tairitsu 0.5.24), so a plain prefix match is the whole rule.
    POISONED_FAMILIES
        .iter()
        .any(|family| ident.starts_with(family))
}

/// Classify a code line: `Some("builder")` for `.on_pointer*(` style calls,
/// `Some("rsx attribute")` for `onpointerdown:` / `ondragstart,` style
/// attributes, `None` when the line is clean.
fn dead_binding_kind(line: &str) -> Option<&'static str> {
    if is_doc_line(line) {
        return None;
    }
    let bytes = line.as_bytes();

    // Shape 1: `.on_pointerdown(`, `.on_touchstart(` … (a method call).
    let mut from = 0usize;
    while let Some(offset) = line[from..].find(".on_") {
        let at = from + offset;
        let ident = ident_from(line, at + 4); // skip the ".on_" prefix
        if poisoned_family(&ident) {
            let rest = &line[at + 4 + ident.len()..];
            // Allow whitespace between the method name and the paren.
            if rest.trim_start().starts_with('(') {
                return Some("builder");
            }
        }
        from = at + 4;
        if from >= bytes.len() {
            break;
        }
    }

    // Shape 2: an rsx attribute `onpointerdown: …` / shorthand `ondragstart,`.
    // The `on` must start a token: line start, or right after one of the
    // delimiters rsx uses between attributes.
    let mut search = 0usize;
    while let Some(offset) = line[search..].find("on") {
        let at = search + offset;
        let prev = if at == 0 {
            None
        } else {
            line[..at].chars().next_back()
        };
        let token_start = match prev {
            None => true,
            Some(c) => c.is_whitespace() || matches!(c, '{' | ',' | '(' | '[' | ';'),
        };
        if token_start {
            let ident = ident_from(line, at);
            if ident.len() > 2 && poisoned_family(&ident[2..]) {
                let rest = line[at + ident.len()..].trim_start();
                if rest.starts_with(':') || rest.starts_with(',') || rest.starts_with('}') {
                    return Some("rsx attribute");
                }
            }
        }
        search = at + 2;
        if search >= bytes.len() {
            break;
        }
    }

    None
}

/// The BUILDER SHAPE SPLIT ACROSS LINES: `.on_pointerdown` closing a line with
/// the argument list opening on the next one.
///
/// `rustfmt` wraps a long closure exactly this way, so a strictly line-scoped
/// scan would let a real binding through — and this is the shape an author is
/// most likely to produce when they paste a long handler.
fn split_builder(lines: &[&str], index: usize) -> Option<&'static str> {
    let line = lines.get(index)?;
    if is_doc_line(line) {
        return None;
    }
    let trimmed = line.trim_end();
    let at = trimmed.rfind(".on_")?;
    let ident = ident_from(trimmed, at + 4);
    if ident.is_empty() || !poisoned_family(&ident) {
        return None;
    }
    if at + 4 + ident.len() != trimmed.len() {
        // Something else follows the method name on this line: that is the
        // single-line shape's job, not this one.
        return None;
    }
    // The argument list has to open on one of the next few non-blank lines.
    for candidate in lines.iter().skip(index + 1).take(3) {
        let candidate = candidate.trim_start();
        if candidate.is_empty() {
            continue;
        }
        return candidate
            .starts_with('(')
            .then_some("builder (call split over lines)");
    }
    None
}

/// Every dead-binding finding in `lines`, as `(1-based line, shape)`.
fn dead_findings(lines: &[&str]) -> Vec<(usize, &'static str)> {
    let mut findings = Vec::new();
    for index in 0..lines.len() {
        if let Some(kind) = dead_binding_kind(lines[index]) {
            findings.push((index + 1, kind));
            continue;
        }
        if let Some(kind) = split_builder(lines, index) {
            findings.push((index + 1, kind));
        }
    }
    findings
}

#[test]
fn no_dead_pointer_touch_drag_bindings_outside_the_allowlist() {
    let base = source_root();
    let mut files: Vec<(String, PathBuf)> = Vec::new();
    rust_sources(&base, &base, &mut files);
    files.sort();
    assert!(
        files.len() > 50,
        "the src/ walk found only {} files — the guard is not looking at the tree",
        files.len()
    );

    let allowed: Vec<&str> = ALLOWED.iter().map(|(path, _)| *path).collect();
    let mut violations: Vec<String> = Vec::new();
    for (rel, path) in &files {
        if allowed.contains(&rel.as_str()) {
            continue;
        }
        let source = std::fs::read_to_string(path)
            .unwrap_or_else(|e| panic!("read {}: {e}", path.display()));
        let lines: Vec<&str> = source.lines().collect();
        for (line_no, kind) in dead_findings(&lines) {
            violations.push(format!(
                "  packages/components/src/{rel}:{line_no}: {kind} never fires on wasm32-wasip2 (L88)\n      {}",
                lines[line_no - 1].trim()
            ));
        }
    }

    assert!(
        violations.is_empty(),
        "\n{} dead pointer/touch/drag binding(s) found. For the flagged family, \
         the wire delivers no usable payload, so a typed handler compiles but its \
         downcast never matches and the handler never runs (ledger L88's \
         untyped-dispatch window; the pointer family and wheel are typed since \
         tairitsu 0.5.24 and are legitimate spellings now).\n\n{}\n\nFix: bind a \
         family whose payload the wire delivers — the mouse family \
         (`onmousedown`/`onmousemove`/`onmouseup`/`onmouseenter`/`onmouseleave` \
         with a `MouseEvent` parameter), or the typed pointer family for a \
         gesture that needs pointer identity — and end drags from `buttons == 0` \
         on the next move. If the behaviour genuinely cannot be preserved, DELETE \
         the binding and document the delta in the file header. Only a file that \
         another track actively owns may be added to ALLOWED, with its reason.\n",
        violations.len(),
        violations.join("\n")
    );
}

/// The code lines that mention `needle` — documentation excluded, exactly like
/// [`dead_binding_kind`]: the deltas in the headers DISCUSS these very spellings,
/// so a prose hit is not a binding.
fn binding_lines<'a>(lines: &[&'a str], needle: &str) -> Vec<(usize, &'a str)> {
    lines
        .iter()
        .enumerate()
        .filter(|(_, line)| !is_doc_line(line) && line.contains(needle))
        .map(|(index, line)| (index + 1, line.trim()))
        .collect()
}

/// The pointer spelling that must stay OUT of a listed gesture surface: the
/// same `down` / `move` / `up` triple the dead-binding guard rejects for the
/// `touch` / `drag` families. `wheel` is NOT in it (a wheel is not a gesture
/// step), and neither are `dblclick` / `contextmenu` / the hover pair.
#[test]
fn the_gesture_surfaces_bind_the_pointer_family() {
    let base = source_root();
    let mut failures: Vec<String> = Vec::new();

    for rel in POINTER_GESTURE_SURFACES {
        let path = base.join(rel);
        let source = std::fs::read_to_string(&path).unwrap_or_else(|e| {
            panic!(
                "packages/components/src/{rel} must exist — it is a claimed pointer \
                 gesture surface ({e})"
            )
        });
        let lines: Vec<&str> = source.lines().collect();

        let mut pointer_hits: Vec<(String, usize)> = Vec::new();
        for needle in POINTER_BINDINGS {
            for (line_no, _) in binding_lines(&lines, needle) {
                pointer_hits.push(((*needle).to_string(), line_no));
            }
        }
        if pointer_hits.is_empty() {
            failures.push(format!(
                "  packages/components/src/{rel}: binds NO pointer-family gesture \
                 (`pointerdown` / `pointermove` / `pointerup`)"
            ));
        }

        for needle in MOUSE_GESTURE_BINDINGS {
            for (line_no, text) in binding_lines(&lines, needle) {
                failures.push(format!(
                    "  packages/components/src/{rel}:{line_no}: binds `{needle}`, which \
                     the pointer family replaced for a gesture surface\n      {text}"
                ));
            }
        }
    }

    // MUT: flip any one of a listed file's `pointerdown` / `pointermove` /
    // MUT: `pointerup` bindings back to the mouse family (e.g. kanban's card
    // MUT: `.on_pointerdown(` → `.on_mousedown(`) — this test must go RED and
    // MUT: name that file. MUT: the guard reads the file list above, so a
    // MUT: file that silently keeps a mouse binding while CLAIMING a pointer
    // MUT: gesture is exactly what it is for.
    assert!(
        failures.is_empty(),
        "\n{} gesture surface(s) are not bound to the pointer family:\n\n{}\n\n\
         The pointer family is the typed, live channel on wasm32-wasip2 (tairitsu \
         0.5.24+ dispatches `PointerEvent` with real payloads). A surface bound to \
         `mousedown` / `mousemove` / `mouseup` still WORKS for a mouse, which is \
         why review and CI never notice — but touch and pen produce no `mousemove` \
         sequence, so the gesture is inert on a touch screen. Bind \
         `on_pointerdown` / `.on_pointerdown(..)` etc. and read a `PointerEvent` \
         (a superset of `MouseEvent`: `client_x` / `client_y` / `button` / \
         `buttons` keep their names). `wheel`, `dblclick`, `contextmenu` and the \
         hover pair stay on the mouse family and are out of this guard's scope.\n",
        failures.len(),
        failures.join("\n")
    );
}

/// The hover pair a gesture surface deliberately keeps on the mouse family.
///
/// `scene/draggable_grid.rs`, `scene/draggable_list.rs` and `scene/kanban.rs`
/// bind no `pointermove`; their entry/leave hit tests are HOVER reads (the
/// browser's own hit test), not gesture steps, so moving them to
/// `pointerenter` / `pointerleave` would change WHEN they fire and would leave
/// the press/release chain without its `mouseenter` partner. The same holds
/// for the board's `mouseleave` hover report and the two minimap cards' leave
/// edge. This is a
/// positive assertion in the other direction from
/// [`the_gesture_surfaces_bind_the_pointer_family`]: these files must still
/// carry their hover binding, and it must still be the mouse one.
///
/// MUT: move a lane/row/cell hover to `on_pointerenter` (or delete it) → this
/// MUT: test fails naming the file.
#[test]
fn the_hover_reads_stay_on_the_mouse_family() {
    let base = source_root();
    // (file, the hover binding that must be present). The entry/leave hit
    // tests of the sortables, the board's hover report, and the two minimap
    // cards' "the button is already up" leave edge — all HOVER reads, all
    // staying on the mouse family while their gesture chain moved to pointer.
    let expected: [(&str, &str); 7] = [
        ("scene/draggable_grid.rs", "on_mouseenter"),
        ("scene/draggable_list.rs", "on_mouseenter"),
        ("scene/kanban.rs", "on_mouseenter"),
        ("scene/kanban.rs", "on_mouseleave"),
        ("scene/minimap.rs", "on_mouseleave"),
        ("scene/minimap_3d.rs", "on_mouseleave"),
        ("scene/board_3d.rs", "on_mouseleave"),
    ];
    let mut failures: Vec<String> = Vec::new();
    for (rel, binding) in expected {
        let path = base.join(rel);
        let source = std::fs::read_to_string(&path)
            .unwrap_or_else(|e| panic!("packages/components/src/{rel} must exist ({e})"));
        let lines: Vec<&str> = source.lines().collect();
        if binding_lines(&lines, binding).is_empty() {
            failures.push(format!(
                "  packages/components/src/{rel}: lost its `{binding}` — the hover hit test \
                 is not a gesture step and must stay on the mouse family"
            ));
        }
        // The same element must not ALSO grow a pointer-family hover binding.
        let pointer_twin = binding.replace("on_mouse", "on_pointer");
        for (line_no, text) in binding_lines(&lines, &pointer_twin) {
            failures.push(format!(
                "  packages/components/src/{rel}:{line_no}: binds `{pointer_twin}` — the \
                 hover pair stays on the mouse family (see the module note)\n      {text}"
            ));
        }
    }
    assert!(
        failures.is_empty(),
        "\n{} hover read(s) moved off the mouse family:\n\n{}\n",
        failures.len(),
        failures.join("\n")
    );
}

/// A listed surface has to be a real file, so pruning a component cannot leave
/// a row that quietly asserts nothing.
#[test]
fn every_pointer_surface_entry_names_a_real_file() {
    let base = source_root();
    for rel in POINTER_GESTURE_SURFACES {
        let path = base.join(rel);
        assert!(
            path.is_file(),
            "the pointer-surface list names `{rel}`, which is not a file under \
             packages/components/src/ — prune the row or fix its spelling"
        );
    }
    assert_eq!(
        POINTER_GESTURE_SURFACES.len(),
        9,
        "the list covers the graph board plus the seven other scene gesture \
         surfaces and the media slider; a size change needs its own review"
    );
}

/// Positive controls for the two needle lists: the spellings the guard must
/// catch, and the hover / wheel spellings it must leave alone.
///
/// comment-gate-ok: this prose summarises the assertions the very next
/// statements make (the pointer needles must match these lines, the mouse
/// gesture needles must match those, and the hover / wheel spellings must
/// match neither list); the assertions themselves carry the behaviour.
#[test]
fn the_pointer_surface_guard_recognises_both_shapes() {
    let code = [
        "        .on_pointerdown(move |event: PointerEvent| {});",
        "    root = root.on_pointerup(handler);",
        "            onpointermove: handler,",
        "    root.on_event(\"pointerdown\", move |event| {});",
        "            onmousedown: move |_event: MouseEvent| minimap_mark_chrome_press(),",
        "    root = root.on_mouseup(handler);",
        "    root = root.on_event(\"mousemove\", handler);",
    ];
    // A pointer binding (any shape) must be found on the pointer lines and
    // nowhere else.
    for (index, line) in code.iter().enumerate().take(4) {
        assert!(
            POINTER_BINDINGS
                .iter()
                .any(|needle| line.contains(*needle) && !is_doc_line(line)),
            "line {index} must register as a pointer binding: {line}"
        );
    }
    for (index, line) in code.iter().enumerate().skip(4) {
        assert!(
            MOUSE_GESTURE_BINDINGS
                .iter()
                .any(|needle| line.contains(*needle)),
            "line {index} must register as a mouse gesture binding: {line}"
        );
        assert!(
            !POINTER_BINDINGS.iter().any(|needle| line.contains(*needle)),
            "line {index} must NOT register as a pointer binding: {line}"
        );
    }

    // Out of scope, both as a code line and as prose: a hover pair, a wheel and
    // a context menu are not gesture steps.
    for line in [
        "        section = section.on_mouseenter(move |_event: MouseEvent| {",
        "    row = row.on_mouseleave(move |_event: MouseEvent| {});",
        "    root = root.on_wheel(move |event: WheelEvent| {});",
        "    el = el.on_dblclick(move |_event: MouseEvent| {});",
        "    el = el.on_event(\"contextmenu\", handler);",
    ] {
        assert!(
            !MOUSE_GESTURE_BINDINGS
                .iter()
                .any(|needle| line.contains(*needle)),
            "`{line}` must stay out of the mouse-gesture list"
        );
    }

    // Prose is not a binding on either side.
    let prose = [
        "// The file used to bind `.on_mousedown(` here.",
        "//     root = root.on_pointerup(handler);",
    ];
    let lines: Vec<&str> = prose.to_vec();
    for needle in MOUSE_GESTURE_BINDINGS.iter().chain(POINTER_BINDINGS.iter()) {
        assert!(
            binding_lines(&lines, needle).is_empty(),
            "documentation must not register `{needle}` as a binding"
        );
    }
}

#[test]
fn every_allowlist_entry_states_a_reason_and_names_a_real_file() {
    let base = source_root();
    for (rel, reason) in ALLOWED {
        assert!(
            !reason.trim().is_empty(),
            "allowlist row for `{rel}` must state why the dead binding is tolerated"
        );
        assert!(
            reason.len() > 30,
            "allowlist row for `{rel}` needs a real reason, not a placeholder: {reason:?}"
        );
        let path = base.join(rel);
        assert!(
            path.is_file(),
            "allowlist row for `{rel}` points at a file that no longer exists — prune the row"
        );
    }
}

#[test]
fn the_guard_recognises_both_shapes_and_ignores_documentation() {
    // Positive controls: the two shapes, including the shorthand attribute form
    // and the whitespace-before-paren builder form. The examples are `touch` /
    // `drag` now: `pointer*` stopped being poison in tairitsu 0.5.24.
    assert!(
        dead_binding_kind(".on_touchstart(handler)").is_some(),
        "builder"
    );
    assert!(
        dead_binding_kind("    .on_touchmove (handler)").is_some(),
        "spaced builder"
    );
    assert!(
        dead_binding_kind(".on_touchend(move |e: TouchEvent| {").is_some(),
        "touch builder"
    );
    assert!(
        dead_binding_kind("root = root.on_dragover(h)").is_some(),
        "drag builder"
    );
    assert!(
        dead_binding_kind("ontouchstart: move |e| {}").is_some(),
        "rsx attr"
    );
    assert!(
        dead_binding_kind("            ondragleave: handler,").is_some(),
        "indented rsx attr"
    );
    assert!(
        dead_binding_kind("        ondragstart,").is_some(),
        "shorthand rsx attr"
    );
    assert!(
        dead_binding_kind("                ondrop: on_drop,").is_some(),
        "drop attr"
    );
    assert!(
        dead_binding_kind("        ondrop,").is_some(),
        "shorthand drop attr"
    );
    // `pointer*` and its capture pair are typed since tairitsu 0.5.24.
    assert!(
        dead_binding_kind("        onlostpointercapture: h").is_none(),
        "capture attr is live now"
    );
    assert!(
        dead_binding_kind(".on_pointerdown(move |e: PointerEvent| {").is_none(),
        "pointer builder is live now"
    );
    assert!(
        dead_binding_kind("onpointerdown: move |e: PointerEvent| {}").is_none(),
        "pointer rsx attr is live now"
    );
    assert!(
        dead_binding_kind("onwheel: move |e: WheelEvent| {}").is_none(),
        "wheel rsx attr is live"
    );

    // Negative controls: live mouse bindings, the generic register, and prose.
    assert!(
        dead_binding_kind("onmousedown: handler,").is_none(),
        "mouse attr is live"
    );
    assert!(
        dead_binding_kind(".on_mouseenter(move |e: MouseEvent| {").is_none(),
        "mouse builder"
    );
    assert!(
        dead_binding_kind(".on_event(\"pointercancel\", h)").is_none(),
        "generic register"
    );
    assert!(
        dead_binding_kind("onclick: move |_e: MouseEvent| {}").is_none(),
        "click"
    );
    assert!(
        dead_binding_kind("// the `on_pointer_*` props keep their Vue names").is_none(),
        "documentation must not trip the guard"
    );
    assert!(
        dead_binding_kind("//     `onpointerdown` never fires here (L88)").is_none(),
        "documentation must not trip the guard"
    );
}

#[test]
fn the_guard_catches_a_builder_call_split_over_lines() {
    // `rustfmt` wraps a long handler between the method name and its argument
    // list, which is the shape a strictly line-scoped scan missed.
    let split = [
        "    root = root.on_touchstart",
        "        (move |event: TouchEvent| {",
        "            drag = true;",
        "        });",
    ];
    assert_eq!(
        dead_findings(&split),
        vec![(1, "builder (call split over lines)")],
        "a wrapped `.on_touchstart` call must still be caught"
    );

    // A blank line between the name and the paren keeps the same meaning.
    let split_blank = ["    .on_touchstart", "", "        (handler)"];
    assert_eq!(
        dead_findings(&split_blank),
        vec![(1, "builder (call split over lines)")]
    );

    // Negative controls: the live mouse equivalent, and a poisoned NAME that is
    // not being called (a bare field / prose), must stay clean.
    let live = [
        "    root = root.on_mousedown",
        "        (move |e: MouseEvent| {})",
    ];
    assert!(dead_findings(&live).is_empty(), "mouse builder is live");
    let not_a_call = [
        "    let on_pointer_down = props.on_pointer_down.clone();",
        "",
    ];
    assert!(
        dead_findings(&not_a_call).is_empty(),
        "copying a pointer-typed PROP is not a binding"
    );
}
