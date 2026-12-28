// packages/components/src/display/attachment_strip.rs
// AttachmentStrip — mirror of the canonical Vue `HkAttachmentStrip`: the
// composer attachment row as a presentational strip of media tiles and file
// chips, an upload-progress overlay and the centered scrim action row
// (preview eye + remove X).
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkAttachmentStrip.scss`, vendored under
// `src/styles/vue-mirror/` and guarded by `tests/vue_mirror_drift_tests.rs`),
// compiled with `no_hash` so every `.hk-attachment-*` class name is literal
// and identical in both forms. DOM contract (one-to-one with the Vue render
// output; deltas marked [D]):
//
//   div.hk-attachment-strip [host class]
//     div.hk-attachment-tile.hk-attachment-tile-media [.is-revealed]?
//            data-variant="media"
//       div.hk-attachment-tile-thumb
//         img (image) | video muted playsinline preload=metadata (video)
//         span.hk-attachment-tile-play?        (video only)
//           HkIcon(play, 16)
//         div.hk-attachment-tile-progress?     (uploading only)
//           ProgressRing(20, stroke 2)
//       div.hk-attachment-strip-actions
//         IconButton(ghost, 24, action, eye, aria-label=preview)
//         IconButton(ghost, 24, action, close, aria-label=remove)
//     div.hk-attachment-tile.hk-attachment-tile-file [.is-revealed]?
//            data-variant="file"
//       div.hk-attachment-tile-chip
//         ProgressRing(14, stroke 1.5)?        (uploading only)
//         span.hk-attachment-tile-name          (title = name)
//         span.hk-attachment-tile-size          (formatBytes text)
//       div.hk-attachment-strip-actions
//         IconButton(ghost, 16, action, eye, aria-label=preview)
//         IconButton(ghost, 16, action, close, aria-label=remove)
//
// Order is Vue faithful: every media item renders before every file chip.
// Readiness is `progress.unwrap_or(100) >= 100`; the eye is disabled until
// ready, the X always reports.
//
// Deltas vs Vue (documented, not accidental):
//   * [D] NO TILE PIN / HOVER STATE MACHINE. Vue owns a `revealedId` ref, a
//     document-level click listener and the click/outside-click choreography,
//     and lets CSS reveal the row on hover / focus-within. The mirror has no
//     per-instance component state (ledger L48) and no unmount hook, so it
//     renders the RESTING snapshot (row present, `opacity: 0` from the sheet)
//     or the FORCED-REVEALED snapshot (`force_revealed`, the `.is-revealed`
//     class on every tile, like HoverRevealAction). Hover/focus/pin behaviour
//     is the host surface: it can drive `force_revealed` for a screenshot, a
//     docs still, or an always-on touch affordance.
//   * [D] THE EYE GLYPH IS INNER MARKUP. hikari-icons has no `Eye` member and
//     the Vue glyph comes from lucide through `HIcon`; the mirror mounts the
//     same lucide eye markup through `dangerous_inner_html` inside the icon
//     button slot (the HkPasswordSurface precedent for this exact glyph). The
//     button box, rung and label are still the shared IconButton.
//   * [D] FILE SIZE PARSING follows the Vue `formatBytes` strings in every
//     case, JavaScript's `toFixed(1)` included (the exact binary value, a
//     tie going to the larger tenth, `ToString` at 1e21 and above). See
//     [`attachment_strip_format_bytes`].
//   * [D] NO MEDIA ELEMENT DRIVING: the mirror writes the `<img>` / `<video>`
//     markup and never subscribes to load/metadata events — the host owns the
//     sources and the upload itself (the whole component is presentational).
//   * [D] `class` is appended last (Vue merges attribute fallthrough); the
//     strip has no other host seam.
//
// Replaces nothing: the crate had no attachment-strip surface.

use hikari_i18n::t;

use crate::basic::icon_button::{IconButton, IconButtonSize, IconButtonVariant};
use crate::feedback::progress_ring::ProgressRing;
use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct AttachmentStripComponent;

/// The preview glyph Vue mounts through `HIcon name="eye"` (lucide 1.0.0,
/// ISC). The icons crate has no `Eye` member, so the slot carries the same
/// markup HkPasswordSurface inlines; the icon button CSS sizes it.
pub const ATTACHMENT_STRIP_EYE_SVG: &str = r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-eye-icon lucide-eye" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"></path><circle cx="12" cy="12" r="3"></circle></svg>"#;

/// Vue i18n fallback for the eye button label.
pub const ATTACHMENT_STRIP_PREVIEW_LABEL: &str = "Preview";

/// Vue i18n fallback for the X button label.
pub const ATTACHMENT_STRIP_REMOVE_LABEL: &str = "Remove";

/// The glyph box inside both action buttons (Vue: `<HIcon size={16} />`).
pub const ATTACHMENT_STRIP_GLYPH_PX: u32 = 16;

/// One attachment row (Vue: `HkAttachmentStripItem`).
#[derive(Clone, PartialEq, Debug, Default)]
pub struct AttachmentStripItem {
    /// Stable identity the host matches its upload state against.
    pub id: String,
    /// Display name (chip text and image alt).
    pub name: String,
    /// MIME type — decides media vs file variant and video vs image.
    pub media_type: String,
    /// File size in bytes (Vue: `size`).
    pub size: f64,
    /// Object / preview URL; the media variant renders only with it.
    pub preview: Option<String>,
    /// Upload progress 0-100; `None` / 100 means ready (Vue: `progress`).
    pub progress: Option<f64>,
}

impl AttachmentStripItem {
    /// A row with no preview and no progress (a ready file chip).
    pub fn new(
        id: impl Into<String>,
        name: impl Into<String>,
        media_type: impl Into<String>,
        size: u64,
    ) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            media_type: media_type.into(),
            size: size as f64,
            preview: None,
            progress: None,
        }
    }

    /// Attach the preview URL; an image/video MIME type then rides a media
    /// tile.
    pub fn preview(mut self, preview: impl Into<String>) -> Self {
        self.preview = Some(preview.into());
        self
    }

    /// Upload progress 0-100 (100 or more makes the row ready).
    pub fn progress(mut self, progress: f64) -> Self {
        self.progress = Some(progress);
        self
    }
}

/// The tile variant (Vue: the `data-variant` attribute).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum AttachmentStripVariant {
    #[default]
    Media,
    File,
}

impl AttachmentStripVariant {
    /// The `data-variant` value exactly as Vue emits it.
    pub fn data_variant(self) -> &'static str {
        match self {
            AttachmentStripVariant::Media => "media",
            AttachmentStripVariant::File => "file",
        }
    }

    /// The variant class Vue puts on the tile.
    pub fn class_name(self) -> &'static str {
        match self {
            AttachmentStripVariant::Media => "hk-attachment-tile-media",
            AttachmentStripVariant::File => "hk-attachment-tile-file",
        }
    }
}

// ── the state kernels (Vue computeds / guards, made pure) ─────────────

/// Vue `isMediaItem`: an image/video MIME type AND a preview URL.
pub fn attachment_strip_is_media_item(item: &AttachmentStripItem) -> bool {
    let media = item.media_type.starts_with("image/") || item.media_type.starts_with("video/");
    media && item.preview.as_deref().is_some_and(|url| !url.is_empty())
}

/// Vue `isVideoItem`.
pub fn attachment_strip_is_video_item(item: &AttachmentStripItem) -> bool {
    item.media_type.starts_with("video/")
}

/// Vue `isReady`: omitted progress / 100 means the upload is done.
pub fn attachment_strip_item_is_ready(item: &AttachmentStripItem) -> bool {
    item.progress.unwrap_or(100.0) >= 100.0
}

/// JavaScript's `toFixed(1)` for a non-negative finite `value`: the nearest
/// tenth of the exact binary value, an exact half going to the larger
/// tenth (the ECMAScript rule), and the exponential `ToString` form at
/// `1e21` and above (where `toFixed` hands back `ToString`).
///
/// `(value * 10.0).round()` is not that: the scaled product itself rounds
/// in f64, so a value just below a half-tenth can land on the half
/// (`1177.6 / 1024` → "1.2" where JS prints "1.1"). This scales the exact
/// mantissa instead: `value * 10 = mantissa * 5 * 2^(exponent + 1)`.
fn js_to_fixed_1(value: f64) -> String {
    if value >= 1e21 {
        let exponential = format!("{:e}", value);
        if let Some((mantissa, exponent)) = exponential.split_once('e') {
            if !exponent.starts_with('-') {
                return format!("{mantissa}e+{exponent}");
            }
        }
        return exponential;
    }
    let bits = value.to_bits();
    let exponent_bits = ((bits >> 52) & 0x7ff) as i32;
    let fraction = bits & ((1u64 << 52) - 1);
    let (mantissa, exp2) = if exponent_bits == 0 {
        (fraction, -1074)
    } else {
        (fraction | (1u64 << 52), exponent_bits - 1075)
    };
    let scaled = mantissa as u128 * 5;
    let shift = exp2 + 1;
    let tenths = if shift >= 0 {
        scaled << shift as u32
    } else {
        let down = (-shift) as u32;
        if down >= 128 {
            0
        } else {
            let floor = scaled >> down;
            let remainder = scaled & ((1u128 << down) - 1);
            if remainder >= 1u128 << (down - 1) {
                floor + 1
            } else {
                floor
            }
        }
    };
    format!("{}.{}", tenths / 10, tenths % 10)
}

/// Vue `formatBytes`: "512 B", "1.5 KiB", "2.5 MiB", "3.0 GiB" (the IEC
/// names for the 1024 divisors — 2026-12-28 user direction).
pub fn attachment_strip_format_bytes(bytes: f64) -> String {
    if !bytes.is_finite() || bytes <= 0.0 {
        return "0 B".to_string();
    }
    if bytes < 1024.0 {
        return format!("{} B", bytes.floor() as i64);
    }
    if bytes < 1024.0 * 1024.0 {
        return format!("{} KiB", js_to_fixed_1(bytes / 1024.0));
    }
    if bytes < 1024.0 * 1024.0 * 1024.0 {
        return format!("{} MiB", js_to_fixed_1(bytes / (1024.0 * 1024.0)));
    }
    format!("{} GiB", js_to_fixed_1(bytes / (1024.0 * 1024.0 * 1024.0)))
}

/// Root class list: `hk-attachment-strip` plus the host class.
pub fn attachment_strip_classes(class: &str) -> String {
    let mut classes = String::from("hk-attachment-strip");
    if !class.is_empty() {
        classes.push(' ');
        classes.push_str(class);
    }
    classes
}

/// Tile class list: base + variant class, plus `is-revealed` when the host
/// pinned the row open.
pub fn attachment_strip_tile_classes(
    variant: AttachmentStripVariant,
    force_revealed: bool,
) -> String {
    let mut classes = format!("hk-attachment-tile {}", variant.class_name());
    if force_revealed {
        classes.push_str(" is-revealed");
    }
    classes
}

fn attachment_strip_actions(
    item: &AttachmentStripItem,
    ready: bool,
    size: IconButtonSize,
    preview_label: &str,
    remove_label: &str,
    on_preview: &Option<EventHandler<AttachmentStripItem>>,
    on_remove: &Option<EventHandler<String>>,
) -> Element {
    let preview_click = on_preview.clone();
    let preview_item = item.clone();
    let remove_click = on_remove.clone();
    let remove_id = item.id.clone();

    rsx! {
        div { class: "hk-attachment-strip-actions",
            IconButton {
                variant: IconButtonVariant::Ghost,
                size: size,
                class: "hk-attachment-strip-action".to_string(),
                aria_label: Some(preview_label.to_string()),
                disabled: !ready,
                children: rsx! {
                    span { dangerous_inner_html: ATTACHMENT_STRIP_EYE_SVG }
                },
                onclick: Some(EventHandler::new(move |event: MouseEvent| {
                    event.stop_propagation();
                    if ready && let Some(handler) = preview_click.as_ref() {
                        handler.call(preview_item.clone());
                    }
                })),
            }
            IconButton {
                variant: IconButtonVariant::Ghost,
                size: size,
                class: "hk-attachment-strip-action".to_string(),
                aria_label: Some(remove_label.to_string()),
                children: rsx! {
                    HkIcon { icon: MdiIcon::Close, size: GlyphSize::Exact(ATTACHMENT_STRIP_GLYPH_PX) }
                },
                onclick: Some(EventHandler::new(move |event: MouseEvent| {
                    event.stop_propagation();
                    if let Some(handler) = remove_click.as_ref() {
                        handler.call(remove_id.clone());
                    }
                })),
            }
        }
    }
}

fn attachment_strip_media_tile(
    item: &AttachmentStripItem,
    force_revealed: bool,
    preview_label: &str,
    remove_label: &str,
    on_preview: &Option<EventHandler<AttachmentStripItem>>,
    on_remove: &Option<EventHandler<String>>,
) -> Element {
    let ready = attachment_strip_item_is_ready(item);
    let video = attachment_strip_is_video_item(item);
    let src = item.preview.clone().unwrap_or_default();
    let alt = item.name.clone();
    let progress = item.progress.unwrap_or(0.0);
    let classes = attachment_strip_tile_classes(AttachmentStripVariant::Media, force_revealed);
    let actions = attachment_strip_actions(
        item,
        ready,
        IconButtonSize::S24,
        preview_label,
        remove_label,
        on_preview,
        on_remove,
    );

    rsx! {
        div { class: classes, "data-variant": "media",
            div { class: "hk-attachment-tile-thumb",
                if video {
                    video {
                        src: src,
                        muted: boolean_attr(true),
                        "playsinline": boolean_attr(true),
                        preload: "metadata",
                    }
                    span { class: "hk-attachment-tile-play",
                        HkIcon { icon: MdiIcon::Play, size: GlyphSize::Exact(ATTACHMENT_STRIP_GLYPH_PX) }
                    }
                } else {
                    img { src: src, alt: alt }
                }
                if !ready {
                    div { class: "hk-attachment-tile-progress",
                        ProgressRing { pct: Some(progress), size: 20.0, stroke_width: 2.0 }
                    }
                }
            }
            {actions}
        }
    }
}

fn attachment_strip_file_tile(
    item: &AttachmentStripItem,
    force_revealed: bool,
    preview_label: &str,
    remove_label: &str,
    on_preview: &Option<EventHandler<AttachmentStripItem>>,
    on_remove: &Option<EventHandler<String>>,
) -> Element {
    let ready = attachment_strip_item_is_ready(item);
    let progress = item.progress.unwrap_or(0.0);
    let size = attachment_strip_format_bytes(item.size);
    let name = item.name.clone();
    let classes = attachment_strip_tile_classes(AttachmentStripVariant::File, force_revealed);
    let actions = attachment_strip_actions(
        item,
        ready,
        IconButtonSize::S16,
        preview_label,
        remove_label,
        on_preview,
        on_remove,
    );

    rsx! {
        div { class: classes, "data-variant": "file",
            div { class: "hk-attachment-tile-chip",
                if !ready {
                    ProgressRing { pct: Some(progress), size: 14.0, stroke_width: 1.5 }
                }
                span { class: "hk-attachment-tile-name", title: name.clone(), "{name}" }
                span { class: "hk-attachment-tile-size", "{size}" }
            }
            {actions}
        }
    }
}

#[define_props]
pub struct AttachmentStripProps {
    /// Attachment rows — parent-owned upload state (Vue: `items`).
    #[default]
    pub items: Vec<AttachmentStripItem>,

    /// Pin every tile action row open (Vue: hover / focus / the click pin;
    /// the mirror has no state, so this is the revealed snapshot).
    #[default]
    pub force_revealed: bool,

    /// Host class appended after `.hk-attachment-strip`.
    #[default]
    pub class: String,

    /// The eye was pressed on a READY item (Vue: `preview` emit).
    pub on_preview: Option<EventHandler<AttachmentStripItem>>,

    /// The X was pressed (Vue: `remove` emit; fires regardless of readiness).
    pub on_remove: Option<EventHandler<String>>,
}

#[component]
pub fn AttachmentStrip(props: AttachmentStripProps) -> Element {
    let preview_label = t(
        "components.hk.attachmentStrip.preview",
        ATTACHMENT_STRIP_PREVIEW_LABEL,
    );
    let remove_label = t(
        "components.hk.attachmentStrip.remove",
        ATTACHMENT_STRIP_REMOVE_LABEL,
    );

    let mut tiles: Vec<VNode> = Vec::with_capacity(props.items.len());
    for item in props
        .items
        .iter()
        .filter(|item| attachment_strip_is_media_item(item))
    {
        tiles.push(attachment_strip_media_tile(
            item,
            props.force_revealed,
            &preview_label,
            &remove_label,
            &props.on_preview,
            &props.on_remove,
        ));
    }
    for item in props
        .items
        .iter()
        .filter(|item| !attachment_strip_is_media_item(item))
    {
        tiles.push(attachment_strip_file_tile(
            item,
            props.force_revealed,
            &preview_label,
            &remove_label,
            &props.on_preview,
            &props.on_remove,
        ));
    }

    rsx! {
        div { class: attachment_strip_classes(&props.class),
            {VNode::Fragment(tiles)}
        }
    }
}

impl StyledComponent for AttachmentStripComponent {
    fn styles() -> &'static str {
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkAttachmentStrip.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "attachment-strip"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn image_item() -> AttachmentStripItem {
        AttachmentStripItem::new("img", "photo.png", "image/png", 1536).preview("/photo.png")
    }

    fn file_item() -> AttachmentStripItem {
        AttachmentStripItem::new(
            "doc",
            "a-very-long-report-name-that-the-chip-must-clip.pdf",
            "application/pdf",
            3221225472,
        )
    }

    #[test]
    fn defaults_match_the_vue_props() {
        let props = AttachmentStripProps::default();
        assert!(props.items.is_empty());
        assert!(!props.force_revealed);
        assert_eq!(props.class, "");
        assert!(props.on_preview.is_none());
        assert!(props.on_remove.is_none());
    }

    #[test]
    fn readiness_and_variant_guards_match_vue() {
        let ready = image_item();
        assert!(attachment_strip_is_media_item(&ready));
        assert!(!attachment_strip_is_video_item(&ready));
        assert!(attachment_strip_item_is_ready(&ready));
        assert!(attachment_strip_item_is_ready(
            &ready.clone().progress(100.0)
        ));
        assert!(!attachment_strip_item_is_ready(
            &ready.clone().progress(99.9)
        ));

        // An image/video MIME type with no preview rides the file chip.
        let mut bare = ready.clone();
        bare.preview = None;
        assert!(!attachment_strip_is_media_item(&bare));
        let mut empty = ready.clone();
        empty.preview = Some(String::new());
        assert!(!attachment_strip_is_media_item(&empty));

        let video =
            AttachmentStripItem::new("vid", "clip.mp4", "video/mp4", 2621440).preview("/clip.mp4");
        assert!(attachment_strip_is_media_item(&video));
        assert!(attachment_strip_is_video_item(&video));
    }

    #[test]
    fn bytes_match_the_vue_formatter() {
        // MUT:rust-iec — the IEC names (and the space before them) are the
        // contract; a revert to "512B" / "1.5KB" reddens every line here.
        assert_eq!(attachment_strip_format_bytes(0.0), "0 B");
        assert_eq!(attachment_strip_format_bytes(-4.0), "0 B");
        assert_eq!(attachment_strip_format_bytes(f64::NAN), "0 B");
        assert_eq!(attachment_strip_format_bytes(512.0), "512 B");
        assert_eq!(attachment_strip_format_bytes(1536.0), "1.5 KiB");
        assert_eq!(attachment_strip_format_bytes(2621440.0), "2.5 MiB");
        assert_eq!(attachment_strip_format_bytes(3221225472.0), "3.0 GiB");
        // A decimal tie rounds away from zero like JavaScript's toFixed
        // (Rust's `{:.1}` would print 1.2) — MUT:rust-strip-tie.
        assert_eq!(attachment_strip_format_bytes(1310720.0), "1.3 MiB");
        // 1177.6 / 1024 is just below a half-tenth as a binary value; the
        // f64 product rounds to the half first and prints "1.2". JS judges
        // the exact value — MUT:rust-strip-scale.
        assert_eq!(attachment_strip_format_bytes(1177.6), "1.1 KiB");
        // At 1e21 and above `toFixed` returns `ToString` (exponential).
        assert_eq!(
            attachment_strip_format_bytes(1.2e30),
            "1.1175870895385742e+21 GiB"
        );
        assert_eq!(
            attachment_strip_format_bytes(1024.0 * 1024.0 * 1024.0 * 1e21),
            "1e+21 GiB"
        );
        // Just below the limit the plain decimal form stays (9e20).
        assert_eq!(
            attachment_strip_format_bytes(1024.0 * 1024.0 * 1024.0 * 9e20),
            "900000000000000000000.0 GiB"
        );
    }

    #[test]
    fn classes_match_the_vue_sheet() {
        assert_eq!(attachment_strip_classes(""), "hk-attachment-strip");
        assert_eq!(
            attachment_strip_classes("hk-composer-row"),
            "hk-attachment-strip hk-composer-row"
        );
        assert_eq!(
            attachment_strip_tile_classes(AttachmentStripVariant::Media, false),
            "hk-attachment-tile hk-attachment-tile-media"
        );
        assert_eq!(
            attachment_strip_tile_classes(AttachmentStripVariant::File, true),
            "hk-attachment-tile hk-attachment-tile-file is-revealed"
        );
        assert_eq!(AttachmentStripVariant::Media.data_variant(), "media");
        assert_eq!(AttachmentStripVariant::File.data_variant(), "file");
    }

    #[test]
    fn resting_render_carries_both_variants_and_the_action_pair() {
        let html = AttachmentStrip(AttachmentStripProps {
            items: vec![image_item(), file_item()],
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            "class=\"hk-attachment-strip\"",
            "hk-attachment-tile hk-attachment-tile-media",
            "hk-attachment-tile hk-attachment-tile-file",
            "data-variant=\"media\"",
            "data-variant=\"file\"",
            "hk-attachment-tile-thumb",
            "hk-attachment-tile-chip",
            "hk-attachment-strip-actions",
            "aria-label=\"Preview\"",
            "aria-label=\"Remove\"",
            "hk-icon-button-24",
            "hk-icon-button-16",
            "photo.png",
            "3.0 GiB",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        assert!(!html.contains("is-revealed"), "{html}");
    }

    #[test]
    fn force_revealed_pins_every_tile_open() {
        let html = AttachmentStrip(AttachmentStripProps {
            items: vec![image_item(), file_item()],
            force_revealed: true,
            ..Default::default()
        })
        .render_to_html();
        assert_eq!(html.matches("is-revealed").count(), 2, "{html}");
    }

    #[test]
    fn uploading_rows_render_the_progress_overlay_and_gate_the_eye() {
        let uploading = image_item().progress(40.0);
        let html = AttachmentStrip(AttachmentStripProps {
            items: vec![uploading],
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("hk-attachment-tile-progress"), "{html}");
        assert!(html.contains("hk-progress-ring"), "{html}");
        // The eye is disabled while uploading; the X stays live.
        assert!(html.contains("disabled=\"\""), "{html}");
        assert!(html.contains("aria-label=\"Remove\""), "{html}");
    }

    #[test]
    fn video_rows_render_the_native_attributes_and_play_chip() {
        let video =
            AttachmentStripItem::new("vid", "clip.mp4", "video/mp4", 2621440).preview("/clip.mp4");
        let html = AttachmentStrip(AttachmentStripProps {
            items: vec![video],
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains("<video"), "{html}");
        assert!(html.contains("preload=\"metadata\""), "{html}");
        assert!(html.contains("muted"), "{html}");
        assert!(html.contains("playsinline"), "{html}");
        assert!(html.contains("hk-attachment-tile-play"), "{html}");
        assert!(html.contains("hk-icon"), "{html}");
    }

    #[test]
    fn handlers_report_preview_and_remove() {
        use std::cell::RefCell;
        use std::rc::Rc;

        let previews: Rc<RefCell<Vec<String>>> = Rc::new(RefCell::new(Vec::new()));
        let removals: Rc<RefCell<Vec<String>>> = Rc::new(RefCell::new(Vec::new()));
        let preview_sink = previews.clone();
        let remove_sink = removals.clone();

        let props = AttachmentStripProps {
            items: vec![image_item(), file_item().progress(12.5)],
            on_preview: Some(EventHandler::new(move |item: AttachmentStripItem| {
                preview_sink.borrow_mut().push(item.id);
            })),
            on_remove: Some(EventHandler::new(move |id: String| {
                remove_sink.borrow_mut().push(id);
            })),
            ..Default::default()
        };
        // The handlers are carried by the buttons; this pins the prop
        // surface without a DOM event runtime (the render path above).
        assert!(props.on_preview.is_some());
        assert!(props.on_remove.is_some());
        props.on_preview.as_ref().unwrap().call(image_item());
        props.on_remove.as_ref().unwrap().call("doc".to_string());
        assert_eq!(previews.borrow().as_slice(), ["img"]);
        assert_eq!(removals.borrow().as_slice(), ["doc"]);
    }

    #[test]
    fn styles_come_from_the_canonical_vue_sheet() {
        let css = AttachmentStripComponent::styles();
        for needle in [
            ".hk-attachment-strip",
            ".hk-attachment-tile",
            ".hk-attachment-strip-actions",
            ".hk-attachment-strip-action.hk-icon-button",
        ] {
            assert!(
                css.contains(needle),
                "attachment strip css must carry {needle}: {css}"
            );
        }
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored attachment strip sheet"
        );
    }
}
