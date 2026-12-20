import { computed, defineComponent, onBeforeUnmount, onMounted, ref, watch, type PropType } from "vue";

import { useI18n } from "../i18n/context";
import { formatBytes } from "../utils/format";
import "./HkAttachmentStrip.scss";
import HIcon from "./HkIcon";
import HkIconButton from "./HkIconButton";
import HkProgressRing from "./HkProgressRing";

/**
 * One row of the composer attachment strip. The host owns upload state:
 * it feeds the list and replaces it as progress changes. The strip never
 * uploads, never mutates an item and never removes one itself — `remove`
 * only reports the press.
 */
export interface HkAttachmentStripItem {
  id: string;
  name: string;
  /** MIME type, e.g. image/png — decides media vs file variant. */
  mediaType: string;
  size: number;
  /** Object/preview URL; media variant renders only with it. */
  preview?: string;
  /** 0-100; absent/100 = ready. */
  progress?: number;
}

/** Items with an image/video MIME type AND a preview URL ride the media
 *  tile; everything else (including a media type with no preview) rides
 *  the compact file chip. */
function isMediaItem(item: HkAttachmentStripItem): boolean {
  return (item.mediaType.startsWith("image/") || item.mediaType.startsWith("video/")) && !!item.preview;
}

function isVideoItem(item: HkAttachmentStripItem): boolean {
  return item.mediaType.startsWith("video/");
}

/** Vue ready rule: omitted progress / 100 means the upload is done. */
function isReady(item: HkAttachmentStripItem): boolean {
  return (item.progress ?? 100) >= 100;
}

/**
 * HkAttachmentStrip — the composer attachment row as a presentational
 * component: media / file tiles, an upload-progress overlay, and a
 * centered scrim action row (preview eye + remove X) that reveals on
 * hover, keyboard focus inside the tile, or the click-pinned
 * `.is-revealed` class.
 *
 * The host owns every item. `preview` reports the eye press (only while
 * the item is ready), `remove` reports the X press (always). The strip
 * does not upload and does not delete; it only asks.
 */
export default defineComponent({
  name: "HkAttachmentStrip",
  props: {
    /** Attachment rows — parent-owned upload state. */
    items: { type: Array as PropType<HkAttachmentStripItem[]>, default: () => [] },
  },
  emits: {
    preview: (_item: HkAttachmentStripItem) => true,
    remove: (_id: string) => true,
  },
  setup(props, { emit }) {
    const { t } = useI18n();

    /** The tile whose action row is pinned open. Hover and keyboard focus
     *  reveal the row through CSS; a click pins it for touch devices, so
     *  the eye/X pair stays reachable where no hover exists. */
    const revealedId = ref<string | null>(null);
    const rootRef = ref<HTMLElement | null>(null);

    function togglePin(id: string) {
      revealedId.value = revealedId.value === id ? null : id;
    }

    function onDocumentClick(e: MouseEvent) {
      if (revealedId.value === null) return;
      const target = e.target as Node | null;
      // A click anywhere inside the strip keeps the pin: only a press that
      // landed outside this component clears it.
      if (rootRef.value && target && rootRef.value.contains(target)) return;
      revealedId.value = null;
    }

    onMounted(() => document.addEventListener("click", onDocumentClick));
    onBeforeUnmount(() => document.removeEventListener("click", onDocumentClick));

    // A removed row must not leave the pin pointing at an id that no
    // longer renders (the host usually filters the list on its own side).
    watch(
      () => props.items,
      (list) => {
        if (revealedId.value !== null && !list.some((a) => a.id === revealedId.value)) {
          revealedId.value = null;
        }
      },
    );

    const mediaItems = computed(() => props.items.filter((item) => isMediaItem(item)));
    const fileItems = computed(() => props.items.filter((item) => !isMediaItem(item)));

    /** Tile click — pins the action row. A click that landed on the actions
     *  row itself must not bounce back here: a disabled button is
     *  `pointer-events: none`, so its tap targets the row (or the scrim)
     *  and bubbling here would silently toggle the pin the tap was meant to
     *  reach. */
    function onTileClick(e: MouseEvent, id: string) {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.(".hk-attachment-strip-actions")) return;
      togglePin(id);
    }

    /** Centered action row overlaid on the tile. The two icon buttons
     *  ("preview" then "remove") are one row; the row owns the dark scrim
     *  and only becomes interactive while revealed. The rung is the hikari
     *  ladder, not a seat-invented size: the media tile seats 24 (its 48px
     *  box shows the whole focus ring) and the file chip seats 16 (its 24px
     *  box would clip anything bigger). The seat sheet overrides INK/WASH
     *  ONLY — the component owns the box. */
    function renderActions(item: HkAttachmentStripItem, ready: boolean, size: 16 | 24) {
      return (
        <div class="hk-attachment-strip-actions">
          <HkIconButton
            variant="ghost"
            size={size}
            class="hk-attachment-strip-action"
            icon="eye"
            aria-label={t("hikari::attachmentStrip.preview", "Preview")}
            disabled={!ready}
            onClick={(e: MouseEvent) => {
              e.stopPropagation();
              if (ready) emit("preview", item);
            }}
          />
          <HkIconButton
            variant="ghost"
            size={size}
            class="hk-attachment-strip-action"
            icon="close"
            aria-label={t("hikari::attachmentStrip.remove", "Remove")}
            onClick={(e: MouseEvent) => {
              e.stopPropagation();
              if (revealedId.value === item.id) revealedId.value = null;
              emit("remove", item.id);
            }}
          />
        </div>
      );
    }

    function renderMedia(item: HkAttachmentStripItem) {
      const ready = isReady(item);
      const video = isVideoItem(item);
      return (
        <div
          key={item.id}
          class={["hk-attachment-tile", "hk-attachment-tile-media", revealedId.value === item.id && "is-revealed"]}
          data-variant="media"
          onClick={(e: MouseEvent) => onTileClick(e, item.id)}
        >
          <div class="hk-attachment-tile-thumb">
            {video ? (
              <>
                <video src={item.preview} muted playsinline preload="metadata" />
                <span class="hk-attachment-tile-play">
                  <HIcon name="play" size={16} />
                </span>
              </>
            ) : (
              <img src={item.preview} alt={item.name} />
            )}
            {!ready && (
              <div class="hk-attachment-tile-progress">
                <HkProgressRing pct={item.progress ?? 0} size={20} strokeWidth={2} />
              </div>
            )}
          </div>
          {renderActions(item, ready, 24)}
        </div>
      );
    }

    function renderFile(item: HkAttachmentStripItem) {
      const ready = isReady(item);
      return (
        <div
          key={item.id}
          class={["hk-attachment-tile", "hk-attachment-tile-file", revealedId.value === item.id && "is-revealed"]}
          data-variant="file"
          onClick={(e: MouseEvent) => onTileClick(e, item.id)}
        >
          <div class="hk-attachment-tile-chip">
            {!ready && <HkProgressRing pct={item.progress ?? 0} size={14} strokeWidth={1.5} />}
            <span class="hk-attachment-tile-name" title={item.name}>
              {item.name}
            </span>
            <span class="hk-attachment-tile-size">{formatBytes(item.size)}</span>
          </div>
          {renderActions(item, ready, 16)}
        </div>
      );
    }

    return () => (
      <div ref={rootRef} class="hk-attachment-strip">
        {mediaItems.value.map((item) => renderMedia(item))}
        {fileItems.value.map((item) => renderFile(item))}
      </div>
    );
  },
});
