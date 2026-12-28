// hi-components/src/feedback/modal.rs
// Modal — mirror of the canonical Vue `HkModal` (the frame contract).
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkModal.scss`, vendored under
// `src/styles/vue-mirror/`), compiled with `no_hash` so the `.hk-modal*`
// class names are literal and identical in both forms. DOM contract
// (mirrors the Vue render output):
//
//   div.hk-modal-root                       (style: --hk-pad override)
//     div.hk-modal-overlay                  (mask; click closes if closable)
//     div.hk-modal-content [+content_class] (role=dialog aria-modal=true
//                                            style: max-width frame cap
//                                            + --hk-modal-shift-x/y;
//                                            [data-backdrop] with a slot)
//       div.hk-modal-backdrop?              (backdrop slot; aria-hidden)
//       div.hk-modal-header [.hk-modal-header--lead]
//         div.hk-modal-header-lead?         (header_lead slot)
//         h2.hk-modal-title                 (title / header slot)
//         div.hk-modal-header-meta?         (header_meta slot, after the title)
//         div.hk-modal-header-actions?      (header_actions slot)
//         button.hk-window-close.hk-modal-close  (closable; X icon)
//       div.hk-modal-subheader?             (header slot)
//       div.hk-modal-body
//         div.hk-modal-body-scroll.hk-scroll-pin-host
//           div.hk-modal-body-inner         (children)
//       div.hk-modal-footer [.hk-modal-footer--lead]
//         div.hk-modal-footer-lead?         (footer_lead slot)
//         <footer actions as buttons>       (footerActions)
//
// Width: named presets resolve exactly like Vue (`resolve_modal_width` +
// `modal_frame_max_width` viewport-gutter cap); arbitrary CSS max-widths
// pass through.
//
// The `backdrop` slot is the window-level material layer: it renders FIRST
// inside the frame and the frame carries `data-backdrop=""` while it is
// handed in. Both halves of that pair are load-bearing — `.hk-modal-backdrop`
// in the mirrored sheet paints the layer at `z-index: -1`, and
// `.hk-modal-content[data-backdrop] .hk-modal-body::before/::after` stops the
// body's gutter covers from painting solid bands over the artwork. The sheet
// is the Vue sheet (`HkModal.scss`, already delivered by `sync-vue-mirror`),
// so nothing here adds a rule.
//
// Drag (`draggable` + `shift_x`/`shift_y` + `on_drag_shift`) is CONTROLLED:
// the header's pointer chain publishes the shift and the host writes it back
// through `shift_x`/`shift_y`, which render as the `--hk-modal-shift-x` /
// `--hk-modal-shift-y` CSS variables the sheet's `translate` reads. Vue keeps
// the same numbers in a `ref` and writes them onto the frame element; here the
// frame is a pure function of the props, which keeps a host's state the single
// source of truth (the `board.rs` camera pattern).
//
// Behaviour deltas vs Vue (documented in the wave PR):
//   * No `<Teleport>`: tairitsu has no teleport primitive in this release,
//     so the surface renders in place with `position: fixed` (the sheet
//     already does that). Hosts must mount it outside transformed or
//     `contain`ed ancestors.
//   * No popup-manager z-band / back-guard / focus trap / size morph /
//     content hold / windowed virtualization / auto-follow: these Vue
//     behaviours are driven by DOM measurement, history and animation buses
//     that tairitsu does not expose yet. Esc and overlay-click close DO work
//     (portable event handlers); `afterLeave` has no equivalent because there
//     is no leave transition driver. The four flags those machines read
//     (`windowed`, `overscan_screens`, `auto_follow`, `back_guard`) are still
//     carried as fields so a host's own implementation reads the same names
//     Vue's props have — see each field's doc comment.
//   * No focus trap and no popup manager: tairitsu has no focus operation
//     (no `.focus()` on an element handle) in this release, so the trap is an
//     upstream gap, not a mirror choice. Escape is handled at the root (like
//     Vue), which needs the dialog to hold focus; without a focus trap the
//     host should wire Esc itself.
//   * Drag has NO `setPointerCapture` (`tairitsu_vdom` 0.6.x exposes no
//     capture API), so a release that lands OUTSIDE the frame never arrives as
//     this element's `pointerup`. The chain covers that in three places: the
//     header binds `pointerup` AND `pointercancel` (Vue binds the same
//     `onPointerUp` to both — see `onHeaderPointerUp`), and any later
//     `pointermove` carrying `buttons == 0` disarms the latch BEFORE it
//     publishes, so the next hover after an out-of-frame release retires the
//     drag instead of ghost-dragging the frame (T4 pins exactly that). A press
//     that arrives while a stale latch is still armed also re-arms from a
//     clean slate (`modal_press` REPLACES the entry, never merges with it).
//     The one window no binding can cover is a release outside the frame
//     after which the pointer is never moved again over the header — that
//     costs nothing, because nothing reads the latch until a move arrives.
//   * The mobile sheet branch is Vue RUNTIME: it detects `(max-width:
//     767px)` with `matchMedia` and mounts the sheet variant, and its
//     `<768px` block neutralizes the shift. The mirror cannot detect a
//     viewport, so `draggable` here ALWAYS binds the desktop header-handle
//     semantics; a host that lays the frame out as a sheet on small screens
//     must not pass `draggable: true` there (its own breakpoint is the only
//     place that knows).
//   * [D] Vue's header `pointerdown` runs
//     `(e.target as HTMLElement).closest("button, a, input, select,
//     textarea")` and returns before arming, so interactive chrome inside the
//     header (the ✕, a link, a picker) keeps its own pointer semantics. The
//     mirror does NOT run that gate. The capability side is not the reason —
//     `closest()` EXISTS in the browser-worlds WIT (`css.wit`); what is
//     missing is the vdom seam that would turn `PointerEvent::target`'s bare
//     `u64` back into an element handle with an ancestor chain. This is
//     "cannot be wired yet", not "the platform cannot do it".
//     CONSEQUENCE, stated plainly: on a `draggable: true` frame a press on an
//     interactive element inside the header BOTH fires that element's own
//     handler AND arms the drag. A host whose header carries interactive
//     chrome (a close button, header actions) therefore should not publish
//     `draggable: true` at all — the same opt-out shape
//     `scene/draggable_grid.rs` documents for its own missing `closest()`
//     guard ("a host that must keep those clicks simply does not publish
//     `dragging_key`"). The mirror cannot make that call for the host: it has
//     no way to see which subtree the pointer landed on.
//   * Reopening resets the shift in Vue (`watch(modelValue)`); here the host
//     owns the numbers, so it resets them by writing `shift_x`/`shift_y` back
//     to `Some(0.0)` / `None` when it opens the frame.
// Replaces the retired legacy imperative chain (use_modal / ModalController
// / ModalConfig / ModalContent / MaskMode / ModalPosition / ModalSize /
// calculate_position + the `.hk-modal-*` legacy sheet).

use std::cell::RefCell;
use std::collections::HashMap;

use hikari_i18n::t;
use hikari_icons::{Icon, MdiIcon};
use tairitsu_vdom::PointerEvent;

use crate::basic::{Button, ButtonSize, ButtonVariant};
use crate::prelude::*;
use crate::styled::StyledComponent;
use crate::utils::{HkPad, hk_pad_style};

pub struct ModalComponent;

// ── the drag latch (a per-instance registry, ledger L48) ────────────────

/// Vue keeps the armed drag in a `let dragStart` inside `setup`: one value
/// per MOUNTED component, dropped by the next `pointerdown`. tairitsu 0.5.x
/// has no per-instance component state (ledger L48: `use_signal` allocates a
/// fresh signal on every render and `use_state` shares ONE slot per component
/// TYPE), so the same value lives in a `thread_local!` registry keyed by the
/// host's instance key — the `scene/node_canvas.rs` pattern.
///
/// NON-reactive by design: the latch never drives rendering (the frame is a
/// pure function of `shift_x` / `shift_y`). It only records WHERE a press
/// started so a `pointermove` can publish `start + delta` instead of
/// re-reading the frame.
#[derive(Clone, Copy, Debug, PartialEq)]
struct ModalDragStart {
    /// The pointer's client X/Y when the press armed.
    px: f64,
    py: f64,
    /// The shift the press started FROM (the published `shift_x` / `shift_y`,
    /// or 0 when the host has not dragged yet) — Vue's `dragStart.x/y`.
    start_x: f64,
    start_y: f64,
}

thread_local! {
    /// Per-instance armed drag (Vue's `dragStart`; see [`ModalDragStart`]).
    static MODAL_DRAG_STARTS: RefCell<HashMap<String, ModalDragStart>> =
        RefCell::new(HashMap::new());
}

fn modal_with_drag<R>(f: impl FnOnce(&mut HashMap<String, ModalDragStart>) -> R) -> R {
    MODAL_DRAG_STARTS.with(|starts| f(&mut starts.borrow_mut()))
}

/// The armed drag for `key`, `None` while no press is held.
fn modal_drag_start(key: &str) -> Option<ModalDragStart> {
    if key.is_empty() {
        return None;
    }
    modal_with_drag(|starts| starts.get(key).copied())
}

/// Disarm `key` (Vue: `dragStart = null` on `pointermove`'s `buttons == 0`
/// arm, on `pointerup` and on a re-open).
fn modal_clear_drag(key: &str) {
    if key.is_empty() {
        return;
    }
    modal_with_drag(|starts| {
        starts.remove(key);
    });
}

/// Vue's `onHeaderPointerDown` up to (but excluding) the publish: only a
/// primary button on a `draggable` frame arms, and arming REPLACES any
/// previous latch (a press is the only way to start a gesture, so a press
/// that lands after a release the browser never delivered is handled from a
/// clean slate — the `board.rs` "a press with no gesture live resets the
/// slate first" rule).
///
/// `base` is the published shift the gesture starts from. Returns the armed
/// latch, or `None` when the press was rejected.
fn modal_press(
    key: &str,
    base_x: f64,
    base_y: f64,
    draggable: bool,
    event: &PointerEvent,
) -> Option<ModalDragStart> {
    // Vue's `draggable` / `button` gates, in Vue's order (the viewport
    // `matchMedia` gate and the interactive-chrome `closest()` gate are NOT
    // mirrored — see the header's two deltas).
    if !draggable {
        return None;
    }
    if event.button != 0 {
        return None;
    }
    // Vue calls `e.preventDefault()` HERE, in the body after the gates, so a
    // rejected press keeps the page's native text selection. It is a no-op on
    // a `PointerEvent::default()` handle and 0.6.x exposes no
    // `defaultPrevented()`, so it is a review-level pin (see the test block).
    event.prevent_default();
    let start = ModalDragStart {
        px: f64::from(event.client_x),
        py: f64::from(event.client_y),
        start_x: base_x,
        start_y: base_y,
    };
    modal_with_drag(|starts| {
        starts.insert(key.to_string(), start);
        start
    });
    Some(start)
}

/// Vue's `onHeaderPointerMove`: with a latch armed it publishes
/// `start + (client - press)`. Two arms disarm it instead of publishing —
/// `draggable` toggled off mid-drag, and `buttons == 0` (a hover with no
/// button held, which is how a release OUTSIDE the frame arrives; without
/// this arm a stale latch would ghost-drag the frame on the next move).
///
/// `None` means "publish nothing"; `Some((x, y))` is the shift to publish.
fn modal_move(key: &str, draggable: bool, event: &PointerEvent) -> Option<(f64, f64)> {
    let start = modal_drag_start(key)?;
    if !draggable || event.buttons == 0 {
        modal_clear_drag(key);
        return None;
    }
    Some((
        start.start_x + (f64::from(event.client_x) - start.px),
        start.start_y + (f64::from(event.client_y) - start.py),
    ))
}

/// The frame's `--hk-modal-shift-x` / `--hk-modal-shift-y` declarations, in
/// the sheet's own reading order. Only the axes the host published are
/// written: an absent axis falls back to the sheet's `var(..., 0px)`, which is
/// exactly what `applyShift()`'s `removeProperty` leaves behind in Vue.
fn modal_shift_css(shift_x: Option<f64>, shift_y: Option<f64>) -> String {
    let mut css = String::new();
    if let Some(x) = shift_x {
        css.push_str(&format!("--hk-modal-shift-x:{x}px;"));
    }
    if let Some(y) = shift_y {
        css.push_str(&format!("--hk-modal-shift-y:{y}px;"));
    }
    css
}

/// The close affordance's accessible name: the host's own string when it
/// passed one, the localized default otherwise (Vue:
/// `props.closeLabel || t("hikari::modal.close", "Close")`). Vue's `||` folds
/// an EMPTY string into the default too, and the mirror keeps that — a host
/// that resolves an i18n key to `""` still gets a named button rather than an
/// unnamed ✕.
pub fn modal_close_label(close_label: Option<&str>) -> String {
    match close_label {
        Some(label) if !label.is_empty() => label.to_string(),
        _ => t("hikari::modal.close", "Close"),
    }
}

/// Named width presets for the `width` prop (Vue: `MODAL_WIDTH_PRESETS`).
/// Passed through as a raw CSS `max-width`, a bare semantic name like
/// `"sm"` would be dropped by the browser and the frame would span the
/// viewport — presets resolve here instead.
pub const MODAL_WIDTH_PRESETS: &[(&str, &str)] = &[
    ("xs", "20rem"),
    ("sm", "32rem"),
    ("md", "40rem"),
    ("lg", "56rem"),
    ("xl", "72rem"),
];

/// Resolve the `width` prop to a concrete CSS max-width value: presets map
/// through [`MODAL_WIDTH_PRESETS`], everything else passes through
/// untouched (Vue: `resolveModalWidth`).
pub fn resolve_modal_width(width: &str) -> String {
    let key = width.trim();
    for (name, value) in MODAL_WIDTH_PRESETS {
        if *name == key {
            return (*value).to_string();
        }
    }
    width.to_string()
}

/// Cap the resolved max-width so the centered frame keeps the shared
/// viewport gutter clear on both sides (Vue: `modalFrameMaxWidth`). `100%`
/// resolves against the fixed frame's containing block, so the cap tracks
/// the live window; the ≤767px sheet branch overrides max-width with
/// `100% !important`, keeping the full-bleed mobile sheet untouched.
pub fn modal_frame_max_width(resolved: &str) -> String {
    format!("min({resolved}, calc(100% - 2 * var(--viewport-gutter, 16px)))")
}

/// Footer action variants (Vue: `"primary" | "secondary" | "danger" |
/// "ghost" | "outline"`, default `secondary`).
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum ModalActionVariant {
    Primary,
    #[default]
    Secondary,
    Danger,
    Ghost,
    Outline,
}

/// One footer action button (Vue: `ModalAction`).
#[derive(Clone, PartialEq, Debug, Default)]
pub struct ModalAction {
    pub label: String,
    pub variant: ModalActionVariant,
    pub loading: bool,
    pub disabled: bool,
    /// Fired on press (Vue's `ModalAction.onClick`).
    pub on_click: Option<EventHandler<()>>,
}

#[define_props]
pub struct ModalProps {
    /// Controlled open state (Vue: `modelValue`).
    #[default]
    pub open: bool,

    /// Header title (`hk-modal-title`).
    pub title: Option<String>,

    /// Render the ✕ and allow overlay-click close (Vue default true).
    #[default(true)]
    pub closable: bool,

    /// Body container-padding override (`--hk-pad`); unset keeps the
    /// sheet's own body padding.
    pub padding: Option<HkPad>,

    /// Named preset (`xs`…`xl`) or any CSS max-width value (default
    /// `"32rem"`).
    #[default("32rem".to_string())]
    pub width: String,

    /// Extra class appended to the `.hk-modal-content` frame so hosts can
    /// restyle the surface without forking the modal.
    #[default]
    pub content_class: String,

    /// Accessible name for header-less surfaces; takes precedence over
    /// `title` for `aria-label`.
    pub surface_title: Option<String>,

    /// Footer buttons rendered when no `footer` slot is provided.
    pub footer_actions: Option<Vec<ModalAction>>,

    /// Body content (Vue: the default slot).
    pub children: Element,

    /// Header slot body rendered inside `hk-modal-subheader`.
    pub header: Option<Element>,

    /// Header lead slot (inline-start of the title bar).
    pub header_lead: Option<Element>,

    /// Header actions slot (inline-end, before the close button).
    pub header_actions: Option<Element>,

    /// Header metadata slot (Vue `headerMeta`): chips that qualify the
    /// title (a file's type and size), rendered right after the title as
    /// the title cluster's inline-end edge; the header wears
    /// `hk-modal-header--meta` while it is present.
    pub header_meta: Option<Element>,

    /// Let the body FILL its height instead of sizing to its content
    /// (Vue `bodyFill`, default false): the frame is marked
    /// `data-body-fill=""` and the mirrored sheet turns the body's
    /// scroller and inner into flex columns, so a child with
    /// `flex: 1 1 auto; min-height: <floor>` takes the room the body has.
    #[default]
    pub body_fill: bool,

    /// Custom footer content (wins over `footer_actions`).
    pub footer: Option<Element>,

    /// Footer lead slot (inline-start of the footer row).
    pub footer_lead: Option<Element>,

    /// Fired when the user asks to close (✕ / overlay click / Esc). The
    /// host owns the state and must flip `open`.
    pub on_close: Option<EventHandler<MouseEvent>>,

    /// Accessible name of the header's ✕ button (Vue `closeLabel`). Unset —
    /// or the empty string, which Vue's `||` also folds into the default —
    /// keeps [`t`]`("hikari::modal.close", "Close")`; the mirror keeps that
    /// fold too (`modal_close_label` matches `Some(l) if !l.is_empty()`, so a
    /// host whose i18n lookup resolves to `""` still gets a NAMED button
    /// rather than an unnamed ✕). There is no i18n RUNTIME on this side: a
    /// host that wants its own language passes the i18n-resolved string here,
    /// exactly the contract Vue documents for the same prop.
    pub close_label: Option<String>,

    /// Window-level material layer (Vue: the `backdrop` slot). `Some` renders
    /// `div.hk-modal-backdrop[aria-hidden="true"]` as the frame's FIRST child
    /// (before the header) and marks the frame `data-backdrop=""`; the
    /// mirrored sheet keys the artwork (`z-index: -1`) and the body's gutter
    /// covers off that pair. `None` renders neither.
    pub backdrop: Option<Element>,

    /// Make the header a grab handle that moves the frame (Vue `draggable`,
    /// default false). The pointer chain publishes through
    /// [`ModalProps::on_drag_shift`]; the host writes the result back into
    /// [`ModalProps::shift_x`] / [`ModalProps::shift_y`]. Desktop handle
    /// semantics only — see the header's sheet-branch delta.
    #[default]
    pub draggable: bool,

    /// The per-instance identity the drag latch is keyed by (the
    /// `scene/node_canvas.rs` pattern). It carries no Vue prop — Vue keeps
    /// the latch in the component's own `setup` closure and needs no key.
    ///
    /// An unset key means the frame never drags: `modal_drag_start` refuses
    /// `""`, so although a keyless press still writes the `""` slot
    /// (`modal_press` has no key guard), nothing can ever read it back and
    /// publish. Give a keyless frame a stable key of its own — as
    /// `feedback/persistent_toast.rs` and `overlay/screen_identify.rs` do —
    /// rather than leaving two of them on one page. Two frames passed the
    /// same `instance_key` **do** share one drag latch: that is the key's
    /// purpose (one mount re-rendering keeps its gesture), so a host must
    /// not reuse a key across two live frames.
    #[default]
    pub instance_key: String,

    /// Horizontal drag shift in px (Vue: `dragShift.value.x`), rendered as
    /// `--hk-modal-shift-x`. `None` leaves the variable unset, which is the
    /// sheet's `var(--hk-modal-shift-x, 0px)` resting position.
    pub shift_x: Option<f64>,

    /// Vertical drag shift in px (Vue: `dragShift.value.y`), rendered as
    /// `--hk-modal-shift-y`.
    pub shift_y: Option<f64>,

    /// Fired while a drag publishes a new shift: `(x, y)` in px, already
    /// resolved against the shift the press started from (Vue:
    /// `dragShift.value = { x, y }`). The frame does NOT move until the host
    /// writes the pair back into [`ModalProps::shift_x`] /
    /// [`ModalProps::shift_y`].
    pub on_drag_shift: Option<EventHandler<(f64, f64)>>,

    /// [carrier] Virtualize the scrolling body (Vue `windowed`). Vue's machine
    /// is an `IntersectionObserver` over the body's sections with
    /// `overscanScreens` viewports of `rootMargin`; the mirror does not carry
    /// it, so this field renders nothing. A host that needs windowing
    /// implements it and reads this flag — the name and default are Vue's.
    #[default]
    pub windowed: bool,

    /// [carrier] How many viewports of overscan the windowing above reads
    /// (Vue `overscanScreens`, default 1). Renders nothing; see
    /// [`ModalProps::windowed`].
    #[default(1)]
    pub overscan_screens: i32,

    /// [carrier] Keep a streaming body pinned to the bottom (Vue `autoFollow`).
    /// Vue's machine is a `MutationObserver` plus the scroll container's
    /// `pointerdown`/`pointermove` gesture pair, and it renders an "Auto" tag
    /// and a back-to-bottom FAB; the mirror does not carry it and renders
    /// neither. A host that needs auto-follow implements it and reads this
    /// flag.
    #[default]
    pub auto_follow: bool,

    /// [carrier] Consume the system back gesture while open (Vue `backGuard`,
    /// default true; only meaningful together with `closable`). Vue's machine
    /// pushes a marked `history` entry on open and closes on `popstate`; the
    /// mirror does not carry it. A host that needs the behaviour implements it
    /// and reads this flag.
    #[default(true)]
    pub back_guard: bool,
}

#[component]
pub fn Modal(props: ModalProps) -> Element {
    if !props.open {
        return empty_vnode();
    }

    let header_shown = props.title.is_some()
        || props.closable
        || props.header.is_some()
        || props.header_lead.is_some();
    let header_shown = header_shown || props.header_meta.is_some();

    // Vue: `surfaceTitle` wins over `title` for the accessible name.
    let accessible_name = props
        .surface_title
        .clone()
        .or_else(|| props.title.clone())
        .unwrap_or_default();

    let mut content_classes = String::from("hk-modal-content");
    if !props.content_class.is_empty() {
        content_classes.push(' ');
        content_classes.push_str(&props.content_class);
    }

    // Vue writes the drag shift onto the frame as two CSS variables (the
    // `translate` property then composes them); only the axes the host
    // published are emitted, and the sheet's `var(..., 0px)` covers the rest.
    let frame_style = format!(
        "max-width:{}{}",
        modal_frame_max_width(&resolve_modal_width(&props.width)),
        {
            let shift = modal_shift_css(props.shift_x, props.shift_y);
            if shift.is_empty() {
                String::new()
            } else {
                format!(";{shift}")
            }
        }
    );

    let root_style = hk_pad_style(props.padding);

    let mut header_classes = String::from("hk-modal-header");
    if props.header_lead.is_some() {
        header_classes.push(' ');
        header_classes.push_str("hk-modal-header--lead");
    }
    if props.header_meta.is_some() {
        header_classes.push(' ');
        header_classes.push_str("hk-modal-header--meta");
    }

    let close_label = modal_close_label(props.close_label.as_deref());

    let on_close = props.on_close.clone();
    let closable = props.closable;

    // Vue: overlay click closes only when `closable`.
    let overlay_on_close = on_close.clone();
    // Vue: the host's own click handler must not leak into the overlay
    // (the frame stops propagation).
    let on_content_click = move |e: MouseEvent| {
        e.stop_propagation();
    };

    let footer_rendered = props.footer.is_some()
        || props.footer_lead.is_some()
        || props
            .footer_actions
            .as_ref()
            .map(|actions| !actions.is_empty())
            .unwrap_or(false);

    // Pre-compute the footer lead class (Vue adds `--lead` when the lead
    // slot OR actions exist and a lead is rendered).
    let mut footer_classes = String::from("hk-modal-footer");
    if props.footer_lead.is_some() {
        footer_classes.push(' ');
        footer_classes.push_str("hk-modal-footer--lead");
    }

    // ── the header's pointer chain (Vue's three header listeners) ──────────
    //
    // The latch is keyed by the host's instance key (see [`ModalDragStart`]);
    // an EMPTY key registers nothing, so a default-keyed frame simply never
    // drags — aliasing every default-keyed frame into one shared slot would be
    // worse than a frame that does not drag.
    let drag_key = props.instance_key.clone();
    let draggable = props.draggable;
    // Vue starts a drag from the CURRENT shift (0,0 before the first drag).
    let base_x = props.shift_x.unwrap_or(0.0);
    let base_y = props.shift_y.unwrap_or(0.0);
    let press_key = drag_key.clone();
    let move_key = drag_key.clone();
    let up_key = drag_key.clone();
    let cancel_key = drag_key.clone();
    let move_handler = props.on_drag_shift.clone();
    let header_pointerdown = move |event: PointerEvent| {
        let _ = modal_press(&press_key, base_x, base_y, draggable, &event);
    };
    // Vue's `onHeaderPointerMove`: the `buttons == 0` / `draggable`-off arms
    // disarm inside `modal_move`, a live latch publishes.
    let header_pointermove = move |event: PointerEvent| {
        if let Some((x, y)) = modal_move(&move_key, draggable, &event)
            && let Some(handler) = move_handler.as_ref()
        {
            handler.call((x, y));
        }
    };
    let header_pointerup = move |_event: PointerEvent| {
        modal_clear_drag(&up_key);
    };
    // Vue binds `pointercancel` to the same disarm (`onPointerCancel:
    // onHeaderPointerUp`); the wasm wire types the pointer family, so this
    // arrives like any other release.
    let header_pointercancel = move |_event: PointerEvent| {
        modal_clear_drag(&cancel_key);
    };

    rsx! {
        div {
            class: "hk-modal-root",
            style: root_style,
            // Root-level Escape (Vue listens on the same root).
            onkeydown: move |e: KeyboardEvent| {
                if e.key == "Escape" && closable {
                    e.prevent_default();
                    e.stop_propagation();
                    if let Some(handler) = on_close.as_ref() {
                        handler.call(MouseEvent::default());
                    }
                }
            },
            div {
                class: "hk-modal-overlay",
                onclick: move |_| {
                    if closable
                        && let Some(handler) = overlay_on_close.as_ref()
                    {
                        handler.call(MouseEvent::default());
                    }
                },
            }
            div {
                class: content_classes,
                style: frame_style,
                "role": "dialog",
                "aria-modal": "true",
                "aria-label": accessible_name,
                "data-backdrop": props.backdrop.as_ref().map(|_| ""),
                "data-body-fill": props.body_fill.then_some(""),
                // Vue writes `data-draggable={props.draggable || undefined}`:
                // a truthy flag emits the BARE attribute, `false` emits
                // nothing. The mirrored sheet's whole desktop opt-in block
                // (`@media (min-width: 768px) .hk-modal-content[data-draggable]
                // .hk-modal-header { cursor: grab; touch-action: none }`) keys
                // off this marker, so without it the frame drags but wears no
                // grab cursor and never suppresses the touch pan.
                "data-draggable": props.draggable.then_some(""),
                tabindex: -1,
                onclick: on_content_click,
                // Vue renders the material layer FIRST, before the header (its
                // `z-index: -1` puts it behind every in-flow sibling anyway).
                if let Some(backdrop) = &props.backdrop {
                    div {
                        class: "hk-modal-backdrop",
                        "aria-hidden": "true",
                        {backdrop.clone()}
                    }
                }
                if header_shown {
                    div {
                        class: header_classes,
                        onpointerdown: header_pointerdown,
                        onpointermove: header_pointermove,
                        onpointerup: header_pointerup,
                        onpointercancel: header_pointercancel,
                        if let Some(lead) = &props.header_lead {
                            div { class: "hk-modal-header-lead", {lead.clone()} }
                        }
                        h2 { class: "hk-modal-title",
                            "{props.title.clone().unwrap_or_default()}"
                        }
                        if let Some(meta) = &props.header_meta {
                            div { class: "hk-modal-header-meta", {meta.clone()} }
                        }
                        if let Some(actions) = &props.header_actions {
                            div { class: "hk-modal-header-actions", {actions.clone()} }
                        }
                        if props.closable {
                            button {
                                class: "hk-window-close hk-modal-close",
                                "type": "button",
                                "aria-label": close_label.clone(),
                                onclick: {
                                    let handler = props.on_close.clone();
                                    move |_| {
                                        if let Some(handler) = handler.as_ref() {
                                            handler.call(MouseEvent::default());
                                        }
                                    }
                                },
                                Icon {
                                    icon: MdiIcon::Close,
                                    size: 16,
                                }
                            }
                        }
                    }
                    if let Some(header) = &props.header {
                        div { class: "hk-modal-subheader", {header.clone()} }
                    }
                }
                div { class: "hk-modal-body",
                    div {
                        class: "hk-modal-body-scroll hk-scroll-pin-host",
                        "data-scroll-axis": "vertical",
                        "data-pad-cover": "",
                        div { class: "hk-modal-body-inner",
                            {props.children.clone()}
                        }
                    }
                }
                if footer_rendered {
                    div {
                        class: footer_classes,
                        if let Some(lead) = &props.footer_lead {
                            div { class: "hk-modal-footer-lead", {lead.clone()} }
                        }
                        if let Some(footer) = &props.footer {
                            {footer.clone()}
                        } else if let Some(actions) = &props.footer_actions {
                            for (i, action) in actions.iter().enumerate() {
                                {
                                    // Footer actions render through the mirrored
                                    // Button; the variant map is Vue's own, so
                                    // `Outline` stays outline (it is NOT folded
                                    // into secondary).
                                    let variant = match action.variant {
                                        ModalActionVariant::Primary => ButtonVariant::Primary,
                                        ModalActionVariant::Secondary => ButtonVariant::Secondary,
                                        ModalActionVariant::Danger => ButtonVariant::Danger,
                                        ModalActionVariant::Ghost => ButtonVariant::Ghost,
                                        ModalActionVariant::Outline => ButtonVariant::Outline,
                                    };
                                    let action_click = action.on_click.clone();
                                    rsx! {
                                        Button {
                                            variant,
                                            size: ButtonSize::Sm,
                                            disabled: action.disabled,
                                            loading: action.loading,
                                            class: "hk-modal-action".to_string(),
                                            onclick: action_click.map(|handler| {
                                                EventHandler::new(move |_event: MouseEvent| {
                                                    handler.call(());
                                                })
                                            }),
                                            children: VNode::Text(VText::new(&action.label)),
                                        }
                                    }
                                }
                            }
                        }                    }
                }
            }
        }
    }
}

impl StyledComponent for ModalComponent {
    fn styles() -> &'static str {
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkModal.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "modal"
    }
}

#[cfg(test)]
mod tests {
    use std::cell::RefCell;
    use std::rc::Rc;

    use super::*;

    #[test]
    fn modal_width_presets_resolve() {
        assert_eq!(resolve_modal_width("xs"), "20rem");
        assert_eq!(resolve_modal_width("sm"), "32rem");
        assert_eq!(resolve_modal_width("md"), "40rem");
        assert_eq!(resolve_modal_width("lg"), "56rem");
        assert_eq!(resolve_modal_width("xl"), "72rem");
    }

    #[test]
    fn modal_width_passes_through_arbitrary_values() {
        assert_eq!(resolve_modal_width("560px"), "560px");
        assert_eq!(resolve_modal_width("50%"), "50%");
        // Vue trims only for the PRESET lookup and returns the original
        // value otherwise; the browser parses the surrounding spaces.
        assert_eq!(resolve_modal_width(" 32rem "), " 32rem ");
        // Not a preset, not a length: passes through verbatim (the Vue dev
        // warn is a dev-only console note, not a value change).
        assert_eq!(resolve_modal_width("wide"), "wide");
    }

    #[test]
    fn modal_frame_caps_to_the_viewport_gutter() {
        assert_eq!(
            modal_frame_max_width("40rem"),
            "min(40rem, calc(100% - 2 * var(--viewport-gutter, 16px)))"
        );
    }

    #[test]
    fn modal_defaults_match_the_vue_props() {
        let props = ModalProps::default();
        assert!(!props.open);
        assert!(props.title.is_none());
        assert!(props.closable);
        assert!(props.padding.is_none());
        assert_eq!(props.width, "32rem");
        assert_eq!(props.content_class, "");
        assert!(props.surface_title.is_none());
        assert!(props.footer_actions.is_none());
        assert!(props.header.is_none());
        assert!(props.header_lead.is_none());
        assert!(props.header_actions.is_none());
        assert!(props.header_meta.is_none());
        assert!(!props.body_fill);
        assert!(props.footer.is_none());
        assert!(props.footer_lead.is_none());
        assert!(props.on_close.is_none());
    }

    // ── helpers for the wave's four surfaces ──────────────────────────────

    /// The FIRST element in the rendered tree whose class list contains
    /// `class` — the element a listener is actually bound to.
    fn find_class<'a>(node: &'a VNode, class: &str) -> Option<&'a VElement> {
        fn walk<'a>(node: &'a VNode, class: &str) -> Option<&'a VElement> {
            match node {
                VNode::Element(el) => {
                    if el.class.to_string().split_whitespace().any(|c| c == class) {
                        return Some(el);
                    }
                    el.children.iter().find_map(|child| walk(child, class))
                }
                VNode::Fragment(children) => children.iter().find_map(|child| walk(child, class)),
                _ => None,
            }
        }
        walk(node, class)
    }

    /// A pointer event with exactly the fields the header chain reads.
    fn pointer(client_x: i32, client_y: i32, button: i16, buttons: u16) -> PointerEvent {
        let mut event = PointerEvent::default();
        event.pointer_id = 1;
        event.client_x = client_x;
        event.client_y = client_y;
        event.button = button;
        event.buttons = buttons;
        event
    }

    /// Fire the LITERAL binding named `name` on the first element carrying
    /// `class`, through the same `Box<dyn EventData>` path the browser takes.
    fn fire(node: &VNode, class: &str, name: &str, event: PointerEvent) {
        let el = find_class(node, class)
            .unwrap_or_else(|| panic!("the modal renders a .{class} element"));
        let bound = el.event_handlers.get(name).unwrap_or_else(|| {
            panic!(".{class} binds {name} (the pointer family, not the mouse family)")
        });
        let mut borrowed = bound.borrow_mut();
        (*borrowed)(Box::new(event) as Box<dyn tairitsu_vdom::EventData>);
    }

    fn binds(node: &VNode, class: &str, name: &str) -> bool {
        find_class(node, class).is_some_and(|el| el.event_handlers.contains_key(name))
    }

    /// A modal with a title (so the header renders) and a unique drag key.
    fn titled(props: ModalProps) -> VNode {
        Modal(ModalProps {
            open: true,
            title: Some("Release notes".to_string()),
            ..props
        })
    }

    // ── T1: `close_label` ─────────────────────────────────────────────────

    /// Vue: `aria-label={props.closeLabel || t("hikari::modal.close", "Close")}`.
    ///
    /// MUT: delete the `close_label.clone()` read inside the ✕ button's
    /// MUT: `aria-label` (fall back to the bare literal) → the custom-label
    /// MUT: arm fails.
    /// MUT: replace `modal_close_label(..)` with the literal `"Close"` → the
    /// MUT: custom-label arm fails.
    #[test]
    fn modal_close_label_defaults_and_overrides_the_close_button_name() {
        let default_html = titled(ModalProps::default()).render_to_html();
        assert!(
            default_html.contains(r#"aria-label="Close""#),
            "an unset close_label keeps the localized default name: {default_html}"
        );

        let custom_html = titled(ModalProps {
            close_label: Some("Dismiss message".to_string()),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            custom_html.contains(r#"aria-label="Dismiss message""#),
            "close_label replaces the default name: {custom_html}"
        );
        assert!(
            !custom_html.contains(r#"aria-label="Close""#),
            "the default name must not survive beside the custom one: {custom_html}"
        );

        // Vue's `||` folds `""` into the default too.
        let empty_html = titled(ModalProps {
            close_label: Some(String::new()),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            empty_html.contains(r#"aria-label="Close""#),
            "an empty close_label falls back to the default: {empty_html}"
        );
    }

    // ── T2: the `backdrop` slot ───────────────────────────────────────────

    /// Vue renders `div.hk-modal-backdrop[aria-hidden="true"]` as the frame's
    /// first child and marks the frame `data-backdrop=""` — the pair the
    /// mirrored sheet keys `.hk-modal-backdrop` and the body gutter covers
    /// off. None of the three exists without the slot.
    ///
    /// MUT: delete the backdrop wrapper block → the "with a slot" arm fails
    /// MUT: (`hk-modal-backdrop` / `aria-hidden` are gone).
    /// MUT: delete `"data-backdrop"` from the frame → the same arm fails on
    /// MUT: the frame marker.
    /// MUT: render the wrapper unconditionally → the "without a slot" arm
    /// MUT: fails on all three.
    #[test]
    fn modal_backdrop_slot_paints_the_frame_material_and_its_marker() {
        let with_slot = titled(ModalProps {
            backdrop: Some(rsx! {
                img { class: "material", src: "/art.webp" }
            }),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            with_slot.contains("hk-modal-backdrop"),
            "the material layer renders: {with_slot}"
        );
        assert!(
            with_slot.contains(r#"aria-hidden="true""#),
            "the material layer is decorative: {with_slot}"
        );
        assert!(
            with_slot.contains(r#"data-backdrop="""#),
            "the frame is marked as wearing a material: {with_slot}"
        );
        // Vue's order: the layer is the frame's FIRST child, before the header.
        let layer = with_slot
            .find("hk-modal-backdrop")
            .expect("the layer renders");
        let header = with_slot
            .find("hk-modal-header\"")
            .expect("the header renders");
        assert!(
            layer < header,
            "the material layer precedes the header (Vue's render order): {with_slot}"
        );

        let without_slot = titled(ModalProps::default()).render_to_html();
        assert!(
            !without_slot.contains("hk-modal-backdrop"),
            "no slot, no layer: {without_slot}"
        );
        assert!(
            !without_slot.contains(r#"data-backdrop"#),
            "no slot, no frame marker: {without_slot}"
        );
    }

    // ── T3: `draggable` + the pointer chain ───────────────────────────────

    // ── T2b: `header_meta` + `body_fill` ─────────────────────────────────

    /// Vue renders `div.hk-modal-header-meta` right after the title (before
    /// the actions and the close button), wears `hk-modal-header--meta` on
    /// the header while the slot is present, and marks the frame
    /// `data-body-fill` while `bodyFill` is set. None of the three exists
    /// otherwise.
    ///
    /// MUT:rust-meta-wrapper — delete the meta wrapper → the first arm loses
    /// MUT: `hk-modal-header-meta`; render the meta before the title → the order
    /// MUT: assertion fails.
    /// MUT:rust-meta-class — delete `--meta` from the header classes → the
    /// MUT: modifier line fails.
    /// MUT:rust-body-fill-mark — delete `data-body-fill` from the frame → the
    /// MUT: marker line fails.
    #[test]
    fn modal_header_meta_and_body_fill_mark_the_frame() {
        let html = titled(ModalProps {
            header_meta: Some(rsx! { span { class: "chip", "image/png" } }),
            body_fill: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(
            html.contains("hk-modal-header-meta"),
            "meta renders: {html}"
        );
        assert!(
            html.contains("hk-modal-header--meta"),
            "header modifier: {html}"
        );
        assert!(
            html.contains(r#"data-body-fill="""#),
            "frame marker: {html}"
        );
        let title = html.find("hk-modal-title").expect("title");
        let meta = html.find("hk-modal-header-meta").expect("meta");
        let close = html.find("hk-modal-close").expect("close");
        assert!(title < meta && meta < close, "title | meta | close: {html}");

        let plain = titled(ModalProps::default()).render_to_html();
        assert!(
            !plain.contains("hk-modal-header-meta"),
            "no slot, no meta: {plain}"
        );
        assert!(
            !plain.contains("hk-modal-header--meta"),
            "no slot, no modifier: {plain}"
        );
        assert!(
            !plain.contains("data-body-fill"),
            "default: no marker: {plain}"
        );
    }

    /// Vue's `onHeaderPointerDown` gates on `draggable` and `button === 0`,
    /// and `onHeaderPointerMove` publishes `start + delta` from the shift the
    /// press started from.
    ///
    /// The header always CARRIES the pointer bindings (the mirror binds one
    /// chain and gates inside it, so `draggable` can flip mid-drag without a
    /// re-mount); the gate is what T3's first arm pins.
    ///
    /// MUT: change `event.button != 0` to `false` (every button arms) → the
    /// MUT: secondary-button arm publishes and the test fails.
    /// MUT: drop `if !draggable { return None; }` from `modal_press` → the
    /// MUT: direct `modal_press(.., false, ..)` assertion below fails (it is
    /// MUT: asserted on the return value AND on the registry, because the
    /// MUT: move-side re-check would otherwise mask a stray latch).
    #[test]
    fn modal_drag_arms_only_a_primary_press_on_a_draggable_header() {
        // The chain is bound whether or not the frame is draggable (the gate
        // is inside, so a mid-drag toggle needs no re-mount).
        let idle = titled(ModalProps {
            instance_key: "t3-idle".to_string(),
            ..Default::default()
        });
        for name in ["pointerdown", "pointermove", "pointerup", "pointercancel"] {
            assert!(
                binds(&idle, "hk-modal-header", name),
                "the header binds {name} (the pointer family)"
            );
        }

        // `draggable: false` — the PRESS gate itself.
        //
        // Pinned on `modal_press` directly, NOT through the header chain: with
        // a `draggable: false` frame the move side re-checks the same flag
        // (`modal_move`'s `!draggable` arm disarms and returns `None`), so a
        // latch left behind by a broken press gate would be cleared before any
        // observer of the PUBLISH could see it — the frame would still
        // publish nothing, and an end-to-end assertion would stay green with
        // the gate deleted (the M-6 false mutation j-r3 reported). The
        // registry probe below is what makes the gate's absence visible.
        //
        // A non-empty `instance_key` is deliberate: the empty-key read guard
        // in `modal_drag_start` would otherwise stand in for the draggable
        // gate and hide its loss.
        let key = "t3-not-draggable";
        modal_clear_drag(key);
        let rejected = modal_press(key, 0.0, 0.0, false, &pointer(10, 10, 0, 1));
        assert!(
            rejected.is_none(),
            "a non-draggable frame rejects the press outright, got {rejected:?}"
        );
        assert!(
            modal_drag_start(key).is_none(),
            "a non-draggable press arms no latch (the registry stays empty)"
        );
        assert!(
            !modal_with_drag(|starts| starts.contains_key(key)),
            "nothing was written to the registry slot either"
        );

        // The same press and move THROUGH the header chain publishes nothing
        // (the end-to-end shape a host would actually see).
        let quiet: Rc<RefCell<Vec<(f64, f64)>>> = Rc::new(RefCell::new(Vec::new()));
        let quiet_log = Rc::clone(&quiet);
        let not_draggable = titled(ModalProps {
            instance_key: key.to_string(),
            on_drag_shift: Some(EventHandler::new(move |shift: (f64, f64)| {
                quiet_log.borrow_mut().push(shift);
            })),
            ..Default::default()
        });
        fire(
            &not_draggable,
            "hk-modal-header",
            "pointerdown",
            pointer(10, 10, 0, 1),
        );
        fire(
            &not_draggable,
            "hk-modal-header",
            "pointermove",
            pointer(40, 50, 0, 1),
        );
        assert!(
            quiet.borrow().is_empty(),
            "a non-draggable frame publishes no shift, got {:?}",
            quiet.borrow()
        );
        modal_clear_drag(key);

        // `draggable: true`: a primary press arms, the move publishes the
        // delta against the base shift the host passed in.
        let seen: Rc<RefCell<Vec<(f64, f64)>>> = Rc::new(RefCell::new(Vec::new()));
        let seen_log = Rc::clone(&seen);
        let draggable = titled(ModalProps {
            draggable: true,
            instance_key: "t3-draggable".to_string(),
            shift_x: Some(4.0),
            shift_y: Some(-2.0),
            on_drag_shift: Some(EventHandler::new(move |shift: (f64, f64)| {
                seen_log.borrow_mut().push(shift);
            })),
            ..Default::default()
        });
        fire(
            &draggable,
            "hk-modal-header",
            "pointerdown",
            pointer(10, 10, 0, 1),
        );
        fire(
            &draggable,
            "hk-modal-header",
            "pointermove",
            pointer(40, 55, 0, 1),
        );
        assert_eq!(
            seen.borrow().clone(),
            vec![(34.0, 43.0)],
            "a primary drag publishes base + delta (4+30, -2+45)"
        );

        // The same press with a non-primary button arms nothing.
        let secondary: Rc<RefCell<Vec<(f64, f64)>>> = Rc::new(RefCell::new(Vec::new()));
        let secondary_log = Rc::clone(&secondary);
        let secondary_node = titled(ModalProps {
            draggable: true,
            instance_key: "t3-secondary".to_string(),
            on_drag_shift: Some(EventHandler::new(move |shift: (f64, f64)| {
                secondary_log.borrow_mut().push(shift);
            })),
            ..Default::default()
        });
        fire(
            &secondary_node,
            "hk-modal-header",
            "pointerdown",
            pointer(10, 10, 2, 2),
        );
        fire(
            &secondary_node,
            "hk-modal-header",
            "pointermove",
            pointer(40, 55, 0, 2),
        );
        assert!(
            secondary.borrow().is_empty(),
            "a secondary-button press never arms the drag, got {:?}",
            secondary.borrow()
        );
        modal_clear_drag("t3-secondary");
    }

    /// Vue writes `data-draggable={props.draggable || undefined}` on the
    /// FRAME: a truthy flag emits the bare attribute, `false` emits nothing.
    /// The mirrored sheet's entire desktop opt-in block is keyed off it
    /// (`@media (min-width: 768px) .hk-modal-content[data-draggable]
    /// .hk-modal-header { cursor: grab; touch-action: none; user-select:
    /// none }` plus the `:active` grabbing rule), so a frame that renders the
    /// listeners without this marker drags with a default cursor and never
    /// suppresses the browser's touch pan.
    ///
    /// MUT: delete the `"data-draggable": props.draggable.then_some("")` line
    /// MUT: from the frame → the `draggable: true` arm fails.
    /// MUT: change `props.draggable.then_some("")` to `Some("")` (always
    /// MUT: marked) → the `draggable: false` arm fails.
    #[test]
    fn modal_frame_carries_the_draggable_marker_only_when_draggable() {
        let draggable_html = titled(ModalProps {
            draggable: true,
            instance_key: "t6-marker".to_string(),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            draggable_html.contains("data-draggable"),
            "a draggable frame wears the marker the sheet's opt-in block keys off: {draggable_html}"
        );

        let resting_html = titled(ModalProps::default()).render_to_html();
        assert!(
            !resting_html.contains("data-draggable"),
            "a resting frame emits no marker (Vue: `|| undefined`): {resting_html}"
        );
        modal_clear_drag("t6-marker");
    }

    /// The EMPTY-key short-circuit: `modal_drag_start` / `modal_clear_drag` /
    /// `modal_press` all bail on `""`, so a keyless draggable frame has no
    /// latch to arm, publish from or clear. That guard is what keeps two
    /// frames from aliasing into ONE registry slot — without it a keystruck
    /// frame's press would land in the shared slot and the OTHER frame would
    /// publish a ghost shift on a bare hover.
    ///
    /// This test reproduces exactly that collision: a keyed frame (`"A"`),
    /// then a keyless frame, and a full press/move sequence on the keyless
    /// one while A's latch is live.
    ///
    /// MUT: delete `if key.is_empty() { return None; }` from
    /// MUT: `modal_drag_start` → the keyless frame's move publishes and
    /// MUT: `ghost` is non-empty → RED.
    /// MUT: delete `if key.is_empty() { return; }` from `modal_clear_drag` →
    /// MUT: the registry probe below finds the empty key present after a
    /// MUT: clear → RED.
    #[test]
    fn modal_empty_instance_key_publishes_nothing() {
        // Frame A: keyed, and left with a live latch for the whole test.
        let a_seen: Rc<RefCell<Vec<(f64, f64)>>> = Rc::new(RefCell::new(Vec::new()));
        let a_log = Rc::clone(&a_seen);
        let frame_a = titled(ModalProps {
            draggable: true,
            instance_key: "t6-key-a".to_string(),
            on_drag_shift: Some(EventHandler::new(move |shift: (f64, f64)| {
                a_log.borrow_mut().push(shift);
            })),
            ..Default::default()
        });
        fire(
            &frame_a,
            "hk-modal-header",
            "pointerdown",
            pointer(10, 10, 0, 1),
        );

        // Frame B: KEYLESS. Its whole press/move sequence must publish nothing.
        let ghost: Rc<RefCell<Vec<(f64, f64)>>> = Rc::new(RefCell::new(Vec::new()));
        let ghost_log = Rc::clone(&ghost);
        let frame_b = titled(ModalProps {
            draggable: true,
            // instance_key deliberately left at its default "".
            on_drag_shift: Some(EventHandler::new(move |shift: (f64, f64)| {
                ghost_log.borrow_mut().push(shift);
            })),
            ..Default::default()
        });
        fire(
            &frame_b,
            "hk-modal-header",
            "pointerdown",
            pointer(70, 70, 0, 1),
        );
        fire(
            &frame_b,
            "hk-modal-header",
            "pointermove",
            pointer(90, 95, 0, 1),
        );
        assert!(
            ghost.borrow().is_empty(),
            "a keyless frame never arms, so it publishes nothing; got {:?}",
            ghost.borrow()
        );
        // The PRESS itself does write the empty slot (`modal_press` arms
        // unconditionally once its two Vue gates pass — Vue has no "no key"
        // concept, so there is nothing to gate on there). What isolates the
        // keyless frame is the READ side: `modal_drag_start` refuses `""`, so
        // nothing can ever publish from that slot.
        //
        // That is exactly why `modal_clear_drag`'s own guard needs pinning:
        // no test can reach it THROUGH the drag chain (the read guard
        // shadows it), so the probe below calls the registry directly.
        // `modal_clear_drag("")` must BAIL, leaving the slot exactly where
        // the press put it. Two guards agree here: the read guard means the
        // slot can never publish, and the clear guard means a stray
        // `modal_clear_drag("")` (a pointerup on a keyless frame) cannot
        // reach into the shared slot at all. Asserting the slot SURVIVES
        // pins the clear guard in the direction that matters: with the guard
        // removed, `remove("")` would run and the slot would vanish mid-test.
        let before_clear = modal_with_drag(|starts| starts.contains_key(""));
        modal_clear_drag("");
        let after_clear = modal_with_drag(|starts| starts.contains_key(""));
        assert_eq!(
            (before_clear, after_clear),
            (true, true),
            "the empty slot neither appears nor disappears: the keyless press \
             armed it, and clear bails on the empty key instead of touching it"
        );

        // A's own latch is untouched by B's sequence, and still publishes for
        // A (the guard isolates, it does not disable the registry).
        fire(
            &frame_a,
            "hk-modal-header",
            "pointermove",
            pointer(20, 25, 0, 1),
        );
        assert_eq!(
            a_seen.borrow().clone(),
            vec![(10.0, 15.0)],
            "the keyed frame still publishes its own drag"
        );

        modal_clear_drag("t6-key-a");
    }

    /// The published shift renders as the two CSS variables the sheet's
    /// `translate` reads, and only the axes the host published are written.
    ///
    /// MUT: drop the `modal_shift_css` call from `frame_style` → the
    /// MUT: variable assertions below fail.
    #[test]
    fn modal_shift_renders_as_the_frame_css_variables() {
        let html = titled(ModalProps {
            shift_x: Some(12.0),
            shift_y: Some(-7.5),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            html.contains("--hk-modal-shift-x:12px"),
            "the horizontal shift is published to the sheet: {html}"
        );
        assert!(
            html.contains("--hk-modal-shift-y:-7.5px"),
            "the vertical shift is published to the sheet: {html}"
        );

        let rest = titled(ModalProps::default()).render_to_html();
        assert!(
            !rest.contains("--hk-modal-shift"),
            "an undragged frame leaves both variables to the sheet's 0px fallback: {rest}"
        );
    }

    // ── T3b: `pointercancel` and the shared-key latch ─────────────────────

    /// `pointercancel` disarms the latch (Vue: `onPointerCancel:
    /// onHeaderPointerUp`). The chain carries the binding (`binds` in T3);
    /// this test takes the binding the browser would take and proves the
    /// registry empties and that the NEXT move publishes nothing — a stale
    /// latch surviving a cancel would ghost-drag the frame on the next hover.
    ///
    /// MUT: delete `onpointercancel: header_pointercancel` from the header →
    /// MUT: `fire(.., "pointercancel", ..)` panics on the unbound handler and
    /// MUT: this test fails.
    /// MUT: make the cancel closure a no-op (`|_| {}`) → the latch survives
    /// MUT: and both assertions below fail.
    #[test]
    fn modal_pointercancel_retires_the_latch_and_the_next_move_publishes_nothing() {
        let key = "t3b-cancel";
        let seen: Rc<RefCell<Vec<(f64, f64)>>> = Rc::new(RefCell::new(Vec::new()));
        let seen_log = Rc::clone(&seen);
        let node = titled(ModalProps {
            draggable: true,
            instance_key: key.to_string(),
            on_drag_shift: Some(EventHandler::new(move |shift: (f64, f64)| {
                seen_log.borrow_mut().push(shift);
            })),
            ..Default::default()
        });

        // The binding EXISTS (the pre-`fire` assertion of this wave's gap).
        assert!(
            binds(&node, "hk-modal-header", "pointercancel"),
            "the header binds pointercancel (Vue's onPointerCancel)"
        );

        // A live drag publishes once…
        fire(
            &node,
            "hk-modal-header",
            "pointerdown",
            pointer(10, 10, 0, 1),
        );
        fire(
            &node,
            "hk-modal-header",
            "pointermove",
            pointer(20, 20, 0, 1),
        );
        assert_eq!(
            seen.borrow().clone(),
            vec![(10.0, 10.0)],
            "the armed drag publishes before the cancel"
        );
        assert!(
            modal_drag_start(key).is_some(),
            "the latch is live before the cancel"
        );

        // …the browser cancels the pointer (a touch interrupted by a
        // scroll, a stylus taken out of range)…
        fire(
            &node,
            "hk-modal-header",
            "pointercancel",
            pointer(20, 20, 0, 0),
        );
        assert!(
            modal_drag_start(key).is_none(),
            "pointercancel retires the latch"
        );
        assert!(
            !modal_with_drag(|starts| starts.contains_key(key)),
            "the registry slot is gone, not merely unreadable"
        );

        // …and a later move publishes nothing even with a button held
        // (`buttons = 1`), so the cancellation cannot be resurrected.
        fire(
            &node,
            "hk-modal-header",
            "pointermove",
            pointer(90, 95, 0, 1),
        );
        assert_eq!(
            seen.borrow().clone(),
            vec![(10.0, 10.0)],
            "no move republishes after a cancel, got {:?}",
            seen.borrow()
        );

        modal_clear_drag(key);
    }

    /// Two frames passed the SAME `instance_key` share one drag latch — the
    /// documented purpose of the key (one mount re-rendering keeps its
    /// gesture). A press on frame A arms the registry slot; frame B's move
    /// reads that same slot and publishes A's delta. The doc promised this
    /// (`instance_key`'s "two frames passed the same key share one drag
    /// latch"); before this test nothing pinned it.
    ///
    /// MUT: key the registry per frame (`modal_press`/`modal_move` on a
    /// MUT: frame-unique id) → B's move finds no latch and publishes nothing,
    /// MUT: so the cross-frame assertion fails.
    #[test]
    fn modal_frames_sharing_an_instance_key_share_one_drag_latch() {
        let key = "t3b-shared";

        let seen_b: Rc<RefCell<Vec<(f64, f64)>>> = Rc::new(RefCell::new(Vec::new()));
        let seen_b_log = Rc::clone(&seen_b);
        let frame_b = titled(ModalProps {
            draggable: true,
            instance_key: key.to_string(),
            on_drag_shift: Some(EventHandler::new(move |shift: (f64, f64)| {
                seen_b_log.borrow_mut().push(shift);
            })),
            ..Default::default()
        });

        // A press on A (a DIFFERENT render of the same key) arms the slot…
        let seen_a: Rc<RefCell<Vec<(f64, f64)>>> = Rc::new(RefCell::new(Vec::new()));
        let seen_a_log = Rc::clone(&seen_a);
        let frame_a = titled(ModalProps {
            draggable: true,
            instance_key: key.to_string(),
            on_drag_shift: Some(EventHandler::new(move |shift: (f64, f64)| {
                seen_a_log.borrow_mut().push(shift);
            })),
            ..Default::default()
        });
        fire(
            &frame_a,
            "hk-modal-header",
            "pointerdown",
            pointer(10, 10, 0, 1),
        );
        assert!(
            modal_drag_start(key).is_some(),
            "A's press armed the shared slot"
        );

        // …and B's move drives that same latch: the delta is measured from
        // A's press (10, 10), not from anything B saw.
        fire(
            &frame_b,
            "hk-modal-header",
            "pointermove",
            pointer(40, 55, 0, 1),
        );
        assert_eq!(
            seen_b.borrow().clone(),
            vec![(30.0, 45.0)],
            "B's move publishes the delta against A's press (the shared latch)"
        );
        assert!(
            seen_a.borrow().is_empty(),
            "A published nothing — it never saw a move: {:?}",
            seen_a.borrow()
        );

        // One clear (a pointerup on either frame) discharges the shared slot
        // for BOTH.
        fire(
            &frame_b,
            "hk-modal-header",
            "pointerup",
            pointer(40, 55, 0, 0),
        );
        assert!(
            modal_drag_start(key).is_none(),
            "B's pointerup cleared the latch A armed"
        );
        fire(
            &frame_b,
            "hk-modal-header",
            "pointermove",
            pointer(60, 70, 0, 1),
        );
        assert_eq!(
            seen_b.borrow().clone(),
            vec![(30.0, 45.0)],
            "the discharged latch publishes nothing further, got {:?}",
            seen_b.borrow()
        );

        modal_clear_drag(key);
    }

    // ── T4: the `buttons == 0` release edge ───────────────────────────────

    /// Vue's `onHeaderPointerMove` disarms on `buttons === 0` BEFORE
    /// publishing, so a hover can never move the frame and a release outside
    /// the frame (which never delivers `pointerup` here — there is no pointer
    /// capture and no window listener) retires the latch on the next move.
    ///
    /// MUT: delete the `|| event.buttons == 0` arm from `modal_move` (leave
    /// MUT: only the `draggable` re-check) → the disarmed move publishes and
    /// MUT: this test fails.
    /// MUT: delete the whole `modal_clear_drag(key)` call in that branch →
    /// MUT: the FOLLOW-UP move publishes again and this test fails.
    #[test]
    fn modal_drag_disarms_when_the_pointer_reports_no_button_held() {
        let seen: Rc<RefCell<Vec<(f64, f64)>>> = Rc::new(RefCell::new(Vec::new()));
        let seen_log = Rc::clone(&seen);
        let node = titled(ModalProps {
            draggable: true,
            instance_key: "t4-release".to_string(),
            on_drag_shift: Some(EventHandler::new(move |shift: (f64, f64)| {
                seen_log.borrow_mut().push(shift);
            })),
            ..Default::default()
        });
        fire(
            &node,
            "hk-modal-header",
            "pointerdown",
            pointer(10, 10, 0, 1),
        );
        fire(
            &node,
            "hk-modal-header",
            "pointermove",
            pointer(20, 20, 0, 1),
        );
        assert_eq!(
            seen.borrow().clone(),
            vec![(10.0, 10.0)],
            "the armed drag publishes before the release edge"
        );

        // The release edge: `buttons == 0` (the frame never saw a pointerup).
        fire(
            &node,
            "hk-modal-header",
            "pointermove",
            pointer(30, 30, 0, 0),
        );
        assert_eq!(
            seen.borrow().len(),
            1,
            "a button-less move publishes nothing, got {:?}",
            seen.borrow()
        );
        assert!(
            modal_drag_start("t4-release").is_none(),
            "the latch is retired by the buttons == 0 edge"
        );

        // Hovering on must never resurrect the drag.
        fire(
            &node,
            "hk-modal-header",
            "pointermove",
            pointer(90, 90, 0, 0),
        );
        fire(
            &node,
            "hk-modal-header",
            "pointermove",
            pointer(99, 99, 0, 1),
        );
        assert_eq!(
            seen.borrow().clone(),
            vec![(10.0, 10.0)],
            "no later move republishes a retired drag"
        );

        // `pointerup` retires it too (Vue: `onHeaderPointerUp`).
        fire(
            &node,
            "hk-modal-header",
            "pointerdown",
            pointer(10, 10, 0, 1),
        );
        fire(&node, "hk-modal-header", "pointerup", pointer(10, 10, 0, 0));
        assert!(
            modal_drag_start("t4-release").is_none(),
            "pointerup retires the latch"
        );
        modal_clear_drag("t4-release");
    }

    // ── T5: the four carrier fields ───────────────────────────────────────

    /// The four Vue runtime flags ride as fields with Vue's own defaults
    /// (`windowed` false, `overscanScreens` 1, `autoFollow` false,
    /// `backGuard` true). They render nothing; the host reads them.
    ///
    /// MUT: change `overscan_screens`'s `#[default(1)]` to `#[default]` → the
    /// MUT: `== 1` assertion fails.
    /// MUT: change `back_guard`'s `#[default(true)]` to `#[default]` → the
    /// MUT: `assert!(props.back_guard)` fails.
    #[test]
    fn modal_carrier_flags_default_to_the_vue_runtime_defaults() {
        let props = ModalProps::default();
        assert!(
            !props.windowed,
            "windowed defaults to false (Vue: `default: false`)"
        );
        assert_eq!(
            props.overscan_screens, 1,
            "overscan_screens defaults to 1 (Vue: `default: 1`)"
        );
        assert!(
            !props.auto_follow,
            "auto_follow defaults to false (Vue: `default: false`)"
        );
        assert!(
            props.back_guard,
            "back_guard defaults to true (Vue: `default: true`)"
        );

        // The wave's other new fields default to "nothing handed in".
        assert!(!props.draggable);
        assert!(props.close_label.is_none());
        assert!(props.backdrop.is_none());
        assert!(props.shift_x.is_none());
        assert!(props.shift_y.is_none());
        assert!(props.on_drag_shift.is_none());
        assert_eq!(props.instance_key, "");
    }

    #[test]
    fn modal_action_defaults_match_the_vue_action() {
        let action = ModalAction::default();
        assert_eq!(action.variant, ModalActionVariant::Secondary);
        assert!(!action.loading);
        assert!(!action.disabled);
    }

    #[test]
    fn modal_footer_action_wires_the_click_handler() {
        let clicks = std::rc::Rc::new(std::cell::Cell::new(0usize));
        let counter = std::rc::Rc::clone(&clicks);
        let node = Modal(ModalProps {
            open: true,
            footer_actions: Some(vec![ModalAction {
                label: "OK".to_string(),
                on_click: Some(EventHandler::new(move |_: ()| {
                    counter.set(counter.get() + 1);
                })),
                ..Default::default()
            }]),
            ..Default::default()
        });
        // Serialization drops handlers, so walk the tree and INVOKE the button's
        // click listener: deleting the wiring leaves it a no-op.
        fn click_action_button(node: &Element) -> bool {
            match node {
                VNode::Element(el) => {
                    if el.class.to_string().contains("hk-modal-action")
                        && let Some(handler) = el.event_handlers.get("click")
                    {
                        handler.borrow_mut()(
                            Box::new(MouseEvent::default()) as Box<dyn tairitsu_vdom::EventData>
                        );
                        return true;
                    }
                    el.children.iter().any(click_action_button)
                }
                VNode::Fragment(children) => children.iter().any(click_action_button),
                _ => false,
            }
        }
        assert!(click_action_button(&node), "no action button found");
        assert_eq!(clicks.get(), 1, "the wired handler must run");
    }

    #[test]
    fn modal_footer_actions_keep_the_vue_variant_and_the_click_channel() {
        let html = Modal(ModalProps {
            open: true,
            footer_actions: Some(vec![
                ModalAction {
                    label: "Cancel".to_string(),
                    variant: ModalActionVariant::Outline,
                    ..Default::default()
                },
                ModalAction {
                    label: "OK".to_string(),
                    variant: ModalActionVariant::Primary,
                    ..Default::default()
                },
            ]),
            ..Default::default()
        })
        .render_to_html();
        // Outline must NOT be folded into secondary (Vue's map keeps it).
        assert!(html.contains("hk-btn-outline"), "{html}");
        assert!(html.contains("hk-btn-primary"), "{html}");
    }

    #[test]
    fn modal_styles_come_from_the_canonical_vue_sheet() {
        let css = ModalComponent::styles();
        assert!(
            css.contains(".hk-modal-root") && css.contains(".hk-modal-content"),
            "modal css must carry the vue frame classes"
        );
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored modal sheet"
        );
    }
}
