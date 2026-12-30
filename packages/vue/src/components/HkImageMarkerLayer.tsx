import { computed, defineComponent, onBeforeUnmount, ref, watch, type PropType } from "vue";

import HkPopover from "./HkPopover";
import HkScrollContainer from "./HkScrollContainer";
import type { HkPad } from "../runtime/containerPad";
import {
  annotationBadgeCenter,
  defaultAnnotationNumberRadius,
  type HkImageAnnotationShape,
} from "./imageAnnotationGeometry";
import "./HkImageMarkerLayer.scss";

/**
 * HkImageMarkerLayer — the danmaku note layer over image annotations.
 *
 * Mount it in `HkImageViewer`'s `overlay` slot beside (or instead of) the
 * editor: every shape that carries a `note` gets a marker at its badge
 * point — the same point the exporter numbers — collapsed to a dot until
 * the user hovers or taps it. The open marker shows the note in an
 * `HkPopover`: anchored beside the dot on a desktop viewport, rising as a
 * bottom sheet on a phone, with the note body in a height-capped scroll
 * container. The `editor` slot is where a host mounts its input (chest
 * uses the conversation composer, voice included); the layer owns only
 * the open/close state and the `update` round trip.
 *
 * A marker without a note is not drawn: the note IS the marker. A shape
 * whose note is cleared on edit is removed from the layer by the host
 * (the `update` event carries the new note, empty included).
 */
/** Open-state dot diameter in screen pixels (the danmaku "unfold"). */
const OPEN_DOT_PX = 18;

export default defineComponent({
  name: "HkImageMarkerLayer",
  props: {
    /** Shapes in image pixels; only those with a `note` get a marker. */
    shapes: {
      type: Array as PropType<HkImageAnnotationShape[]>,
      default: () => [],
    },
    /** Natural image width in pixels (the overlay slot's width). */
    width: { type: Number, required: true },
    /** Natural image height in pixels (the overlay slot's height). */
    height: { type: Number, required: true },
    /** Camera scale (the overlay slot's zoom); keeps the dot a constant
     *  screen size and scales the popover anchor offset. */
    zoom: { type: Number, default: 1 },
    /** Screen-pixel dot diameter (default 14). */
    dotSize: { type: Number, default: 14 },
    /** Screen-pixel maximum note length shown collapsed in the popover. */
    maxNoteLength: { type: Number, default: 2000 },
    /** Accessible name for the marker layer. */
    label: { type: String, default: undefined },
    /** Open the marker on hover as well as tap (desktop default). */
    openOnHover: { type: Boolean, default: true },
    /**
     * Names the open popover (its accessible name, and the heading the
     * phone sheet shows). Receives the shape's printed number and its
     * note; defaults to the bare number. A host supplies the localized
     * phrase — the layer carries no copy of its own.
     */
    markerTitle: {
      type: Function as PropType<(index: number, note: string) => string>,
      default: undefined,
    },
    /** Longest note excerpt used as a dot's accessible name (default 80). */
    ariaExcerptLength: { type: Number, default: 80 },
    /** The popover panel's content inset — the shared container-padding
     *  step (see runtime/containerPad). `sm` (8px) since 2026-12-30: the
     *  earlier `md` read as a gap around the host's bordered editor
     *  (user report); `xs` is the floor — at 4px a rounded editor's
     *  corners collide with the panel's. */
    popoverPadding: { type: String as PropType<HkPad>, default: "sm" },
  },
  emits: {
    /** The user edited a note; `note` may be empty to clear it. */
    update: (_id: string, _note: string) => true,
    /** A marker opened (`id`) or the layer closed (`null`). */
    open: (_id: string | null) => true,
  },
  setup(props, { emit, expose, slots }) {
    const openId = ref<string | null>(null);
    const anchorRef = ref<HTMLElement | null>(null);
    /** The layer root — the query scope for the rendered dots. */
    const rootRef = ref<HTMLElement | null>(null);
    /** The open popover instance; a zoom change asks it to re-measure. */
    const popoverRef = ref<{ reposition?: () => void } | null>(null);
    let hoverTimerId: ReturnType<typeof setTimeout> | undefined;

    const safeZoom = computed(() =>
      Number.isFinite(props.zoom) && props.zoom > 0 ? props.zoom : 1,
    );
    const marked = computed(() => props.shapes.filter((shape) => (shape.note ?? "").trim() !== ""));
    const openShape = computed(() => {
      const id = openId.value;
      if (id === null) return null;
      return props.shapes.find((shape) => shape.id === id) ?? null;
    });
    const openIndex = computed(() => {
      const shape = openShape.value;
      if (!shape) return 0;
      return props.shapes.indexOf(shape) + 1;
    });

    /** A dot's accessible name: the note's first line, excerpted so a
     *  screen reader announces a marker, not a wall of text. */
    function excerpt(note: string): string {
      const firstLine = note.split(/\r?\n/, 1)[0] ?? "";
      const max = Math.max(1, props.ariaExcerptLength);
      return firstLine.length > max ? firstLine.slice(0, max - 1) + "…" : firstLine;
    }

    function clearHoverTimer() {
      if (hoverTimerId !== undefined) {
        clearTimeout(hoverTimerId);
        hoverTimerId = undefined;
      }
    }

    function openMarker(shape: HkImageAnnotationShape, el: Element) {
      clearHoverTimer();
      // The shape may have lost its note or vanished between the hover and
      // the open (host undo, a cleared note): a marker that no longer exists
      // must not open, or the layer would hold a ghost id / an empty popover.
      if (!marked.value.some((item) => item.id === shape.id)) return;
      anchorRef.value = el as HTMLElement;
      openId.value = shape.id;
      emit("open", shape.id);
    }

    function close() {
      clearHoverTimer();
      if (openId.value === null) return;
      openId.value = null;
      anchorRef.value = null;
      emit("open", null);
    }

    function toggleMarker(shape: HkImageAnnotationShape, el: Element) {
      if (openId.value === shape.id) close();
      else openMarker(shape, el);
    }

    function scheduleHoverOpen(shape: HkImageAnnotationShape, el: Element) {
      if (!props.openOnHover) return;
      clearHoverTimer();
      hoverTimerId = setTimeout(() => openMarker(shape, el), 180);
    }

    /** Commit an edited note: the host owns the shapes array, so the layer
     *  only reports. An emptied note closes the marker through the shapes
     *  watcher below, as soon as the host writes the empty note back. */
    function commitNote(note: string) {
      const shape = openShape.value;
      if (!shape) return;
      emit("update", shape.id, note);
    }

    // A marker whose shape vanished (deleted, undone, or its note cleared
    // by the host) must not leave a popover pointing at nothing. The layer's
    // props lag the host's ref by a render: an open() issued in the SAME
    // tick the host cleared a note still finds the old shape, opens, and is
    // closed again by this pass — the host sees one open then one close.
    // Hosts open after the render lands (documented).
    watch(
      () => props.shapes,
      (next) => {
        const id = openId.value;
        if (id === null) return;
        const still = next.find((shape) => shape.id === id);
        if (!still || (still.note ?? "").trim() === "") close();
      },
      { deep: true },
    );

    watch(
      () => [props.width, props.height],
      () => close(),
    );

    // The popover measures its anchor when it opens and on its own resize
    // signals; an SVG circle moving under the viewer's transform scale fires
    // neither, so after a zoom the panel would stay where the dot WAS. The
    // layer asks the open popover to re-measure on the next frame instead of
    // unmounting it — the panel (and the host's editor slot inside it) stays
    // mounted, and the host sees no close/open for the same marker.
    watch(
      () => props.zoom,
      () => {
        if (openId.value === null) return;
        popoverRef.value?.reposition?.();
      },
    );

    /** Open a marker by id. The popover places itself against the shape's
     *  dot, so the dot must be in the DOM: a shape the layer has just been
     *  handed (its dot not rendered yet) is a no-op this tick — the host
     *  opens it after the render lands. Found by attribute equality over
     *  the rendered dots, never through a CSS selector built from the id
     *  (quotes or brackets in an id would make querySelector throw). */
    function openById(id: string) {
      // Only a marked shape can open: the note IS the marker, and a
      // note-less shape has no dot to anchor to.
      const shape = marked.value.find((item) => item.id === id);
      if (!shape) return;
      clearHoverTimer();
      const dot = [...(rootRef.value?.querySelectorAll<HTMLElement>(".hk-image-marker") ?? [])].find(
        (el) => el.dataset.markerId === id,
      );
      if (!dot) return;
      anchorRef.value = dot;
      openId.value = shape.id;
      emit("open", shape.id);
    }

    onBeforeUnmount(clearHoverTimer);

    expose({
      open: openById,
      close,
      openId,
    });

    return () => {
      const zoom = safeZoom.value;
      const radius = defaultAnnotationNumberRadius(props.width, props.height);
      // Closed and open diameters live in SCREEN pixels and convert through
      // zoom here, in image units — a CSS `r` on the circle would be SVG
      // user units (image pixels) and silently undo the conversion.
      const closedDot = Math.max(4, props.dotSize) / zoom;
      const openDot = Math.max(closedDot, OPEN_DOT_PX / zoom);
      const shape = openShape.value;
      const note = shape?.note ?? "";
      const overflow = note.length > props.maxNoteLength;
      return (
        <div ref={rootRef} class="hk-image-markers">
          <svg
            class="hk-image-markers-svg"
            viewBox={`0 0 ${props.width} ${props.height}`}
            width={props.width}
            height={props.height}
            aria-label={props.label}
            role="group"
          >
            {marked.value.map((item) => {
              const c = annotationBadgeCenter(item, props.width, props.height, radius);
              const isOpen = item.id === openId.value;
              return (
                <circle
                  key={item.id}
                  class={["hk-image-marker", isOpen && "is-open"]
                    .filter(Boolean)
                    .join(" ")}
                  data-marker-id={item.id}
                  cx={c.x}
                  cy={c.y}
                  r={(isOpen ? openDot : closedDot) / 2}
                  tabindex={0}
                  role="button"
                  aria-haspopup="dialog"
                  aria-expanded={isOpen}
                  aria-label={excerpt(item.note ?? "")}
                  onClick={(e: MouseEvent) => toggleMarker(item, e.currentTarget as Element)}
                  onKeydown={(e: KeyboardEvent) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleMarker(item, e.currentTarget as Element);
                    } else if (e.key === "Escape") {
                      close();
                    }
                  }}
                  onMouseenter={(e: MouseEvent) => scheduleHoverOpen(item, e.currentTarget as Element)}
                  onMouseleave={clearHoverTimer}
                />
              );
            })}
          </svg>
          {shape && (
            <HkPopover
              ref={popoverRef}
              modelValue={openId.value !== null}
              onUpdate:modelValue={(v: boolean) => {
                if (!v) close();
              }}
              anchorRef={anchorRef.value}
              placement="right-start"
              offset={8}
              // A content inset, not the glass chrome's 4px menu inset: the
              // editor is a bordered composer box, and at 4px its corners
              // collided with the panel's (2026-12-28 user report). The
              // step is the host's to choose (`popoverPadding`).
              padding={props.popoverPadding}
              sheetOnMobile
              title={props.markerTitle ? props.markerTitle(openIndex.value, note) : String(openIndex.value)}
              closeOnEscape
            >
              <div class="hk-image-marker-note" data-marker-id={shape.id}>
                <div class="hk-image-marker-note__head">
                  <span class="hk-image-marker-note__index">{openIndex.value}</span>
                </div>
                <HkScrollContainer class="hk-image-marker-note__body" axis="vertical">
                  <p class="hk-image-marker-note__text">
                    {overflow ? note.slice(0, props.maxNoteLength) : note}
                    {overflow && <span class="hk-image-marker-note__more">…</span>}
                  </p>
                </HkScrollContainer>
                {slots.editor && (
                  <div class="hk-image-marker-note__editor">
                    {slots.editor({ shape, note, commit: commitNote, close })}
                  </div>
                )}
              </div>
            </HkPopover>
          )}
        </div>
      );
    };
  },
});
