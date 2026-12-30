import { computed, defineComponent, ref, watch, type CSSProperties, type PropType, type VNode } from "vue";

import {
  annotationHandlePoints,
  annotationShapesEqual,
  arrowHeadPolygon,
  clampNumber,
  cloneAnnotationShapes,
  createAnnotationShape,
  DEFAULT_ANNOTATION_COLOR,
  DEFAULT_ANNOTATION_STROKE_WIDTH,
  moveAnnotationShape,
  nextAnnotationId,
  resizeAnnotationShape,
  shapeIsRenderable,
  type HkImageAnnotationHandle,
  type HkImageAnnotationKind,
  type HkImageAnnotationPoint,
  type HkImageAnnotationShape,
  type HkImageAnnotationTool,
} from "./imageAnnotationGeometry";
import "./HkImageAnnotator.scss";

/**
 * Reference lengths live in SCREEN pixels and convert through the slot's
 * `zoom`: a 4-px drag on screen is 4 / zoom image pixels, and handles stay
 * 10 screen pixels across zoom changes.
 */
const HISTORY_LIMIT = 50;
const MIN_DRAW_LENGTH_PX = 4;
const HANDLE_SIZE_PX = 10;

type Gesture =
  | {
      kind: "move";
      pointerId: number;
      start: HkImageAnnotationPoint;
      baseShape: HkImageAnnotationShape;
      baseShapes: HkImageAnnotationShape[];
      /** The shape the live preview last emitted (starts at baseShape). */
      liveShape: HkImageAnnotationShape;
    }
  | {
      kind: "resize";
      pointerId: number;
      handle: HkImageAnnotationHandle;
      baseShape: HkImageAnnotationShape;
      baseShapes: HkImageAnnotationShape[];
      liveShape: HkImageAnnotationShape;
    };

function closestAttr(target: EventTarget | null, attr: string, boundary: Element | null): string | null {
  let el: Element | null = target instanceof Element ? target : null;
  while (el && el !== boundary) {
    const value = el.getAttribute(attr);
    if (value) return value;
    el = el.parentElement;
  }
  return null;
}

/**
 * HkImageAnnotator — the image editor half of the annotation pair.
 *
 * Mount it in `HkImageViewer`'s `overlay` slot and hand it the slot's
 * `{ width, height, zoom }` plus a `v-model` of shapes. It draws in image
 * pixels, so its shapes track the picture through pan, zoom and the armed
 * glide. A host owns the toolbar: drive `tool` and call the exposed
 * `undo()` / `redo()` / `deleteSelected()` from its buttons; `canUndo` and
 * `canRedo` drive their disabled state. Keyboard shortcuts (Delete /
 * Backspace, Escape, Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z, Ctrl+Y) work while the
 * canvas has focus.
 *
 * Shapes carry an optional `note`: this component preserves it but does
 * not display it — the marker layer (H3) renders and edits notes.
 *
 * `setSelectedColor(color)` is the recolour half of a host's colour
 * picker: with a selection it repaints that shape (one undo step) and
 * answers true; with none — or while a draft or a move/resize gesture is
 * in flight — it answers false and the host merely keeps the colour as
 * the default for new strokes. `annotationColorSwatch` renders
 * the swatch a host puts in its picker for a colour.
 */
/**
 * The swatch a host puts in its picker for one colour: a round chip filled
 * with the stroke colour (the ring is a contrast border so white and black
 * both read). `annotationColorSwatch` is what an `HkIconButtonGroup`
 * option's `icon` takes; the class carries the geometry in
 * HkImageAnnotator.scss (pinned on the compiled sheet by the annotator
 * suite — MUT:annotation-swatch-class).
 */
export function annotationColorSwatch(color: string): VNode {
  return (
    <span
      class="hk-annotation-swatch"
      style={{ "--hk-swatch": color } as CSSProperties}
      aria-hidden="true"
    />
  );
}

export default defineComponent({
  name: "HkImageAnnotator",
  props: {
    /** Shapes in image pixels; array order is the printed 1..N. */
    modelValue: {
      type: Array as PropType<HkImageAnnotationShape[]>,
      default: () => [],
    },
    /** Natural image width in pixels (the overlay slot's width). */
    width: { type: Number, required: true },
    /** Natural image height in pixels (the overlay slot's height). */
    height: { type: Number, required: true },
    /** Camera scale (the overlay slot's zoom); converts screen-px refs. */
    zoom: { type: Number, default: 1 },
    /** Active tool; `select` moves/resizes, the others draw. */
    tool: {
      type: String as PropType<HkImageAnnotationTool>,
      default: "select",
    },
    /** Stroke colour for newly drawn shapes. */
    color: { type: String, default: DEFAULT_ANNOTATION_COLOR },
    /** Screen-pixel stroke width for newly drawn shapes (stored as image px). */
    strokeWidth: { type: Number, default: DEFAULT_ANNOTATION_STROKE_WIDTH },
    /** Render shapes only: no pointer, keyboard or handle interactions. */
    readonly: { type: Boolean, default: false },
    /** Accessible name for the canvas. */
    label: { type: String, default: undefined },
  },
  emits: {
    "update:modelValue": (_shapes: HkImageAnnotationShape[]) => true,
    select: (_id: string | null) => true,
  },
  setup(props, { emit, expose }) {
    const rootRef = ref<SVGSVGElement | null>(null);
    const selectedId = ref<string | null>(null);
    const draft = ref<HkImageAnnotationShape | null>(null);
    const past = ref<HkImageAnnotationShape[][]>([]);
    const future = ref<HkImageAnnotationShape[][]>([]);
    let gesture: Gesture | null = null;
    let draftStart: HkImageAnnotationPoint | null = null;
    let draftPointerId: number | null = null;

    const safeZoom = computed(() =>
      Number.isFinite(props.zoom) && props.zoom > 0 ? props.zoom : 1,
    );
    const minDrawSize = computed(() => MIN_DRAW_LENGTH_PX / safeZoom.value);
    const selectedShape = computed(() => {
      const id = selectedId.value;
      if (id === null) return null;
      return props.modelValue.find((shape) => shape.id === id) ?? null;
    });
    const canUndo = computed(() => past.value.length > 0);
    const canRedo = computed(() => future.value.length > 0);
    const handlesVisible = computed(
      () => !props.readonly && props.tool === "select" && selectedShape.value !== null,
    );

    function pushPastOnly(snapshot: readonly HkImageAnnotationShape[]) {
      past.value = [...past.value.slice(-(HISTORY_LIMIT - 1)), cloneAnnotationShapes(snapshot)];
    }

    function pushPast(snapshot: readonly HkImageAnnotationShape[]) {
      pushPastOnly(snapshot);
      future.value = [];
    }

    function emitShapes(next: HkImageAnnotationShape[]) {
      emit("update:modelValue", next);
    }

    function emitReplacedShape(
      baseShapes: readonly HkImageAnnotationShape[],
      id: string,
      shape: HkImageAnnotationShape,
    ) {
      emitShapes(baseShapes.map((item) => (item.id === id ? shape : item)));
    }

    function selectShape(id: string | null) {
      if (selectedId.value === id) return;
      selectedId.value = id;
      emit("select", id);
    }

    function clearSelectionIfMissing(shapes: readonly HkImageAnnotationShape[]) {
      if (selectedId.value !== null && !shapes.some((shape) => shape.id === selectedId.value)) {
        selectShape(null);
      }
    }

    function pointFromEvent(e: PointerEvent): HkImageAnnotationPoint {
      const root = rootRef.value;
      const zoom = safeZoom.value;
      const rect = root?.getBoundingClientRect();
      if (rect) {
        const scaleX = rect.width > 0 ? props.width / rect.width : 1 / zoom;
        const scaleY = rect.height > 0 ? props.height / rect.height : 1 / zoom;
        return {
          x: clampNumber((e.clientX - rect.left) * scaleX, 0, props.width),
          y: clampNumber((e.clientY - rect.top) * scaleY, 0, props.height),
        };
      }
      return { x: 0, y: 0 };
    }

    function capturePointer(e: PointerEvent) {
      try {
        rootRef.value?.setPointerCapture?.(e.pointerId);
      } catch {
        // Older engines throw on a pointer id the DOM does not know.
      }
    }

    function releasePointer(e: PointerEvent) {
      try {
        rootRef.value?.releasePointerCapture?.(e.pointerId);
      } catch {
        // Same engine guard as capturePointer.
      }
    }

    function gestureShapeAt(g: Gesture, point: HkImageAnnotationPoint): HkImageAnnotationShape {
      if (g.kind === "move") {
        return moveAnnotationShape(
          g.baseShape,
          point.x - g.start.x,
          point.y - g.start.y,
          props.width,
          props.height,
        );
      }
      return resizeAnnotationShape(
        g.baseShape,
        g.handle,
        point,
        props.width,
        props.height,
        minDrawSize.value,
      );
    }

    function onPointerdown(e: PointerEvent) {
      if (props.readonly) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const root = rootRef.value;
      if (!root) return;
      root.focus?.();
      const point = pointFromEvent(e);
      const tool = props.tool;
      if (tool === "select") {
        const handleAttr = closestAttr(e.target, "data-handle", root);
        const selected = selectedShape.value;
        if (handleAttr && selected) {
          gesture = {
            kind: "resize",
            pointerId: e.pointerId,
            handle: handleAttr as HkImageAnnotationHandle,
            baseShape: selected,
            baseShapes: cloneAnnotationShapes(props.modelValue),
            liveShape: selected,
          };
          e.preventDefault();
          capturePointer(e);
          return;
        }
        const shapeId = closestAttr(e.target, "data-annotation-id", root);
        if (shapeId) {
          const baseShape = props.modelValue.find((shape) => shape.id === shapeId);
          if (baseShape) {
            selectShape(shapeId);
            gesture = {
              kind: "move",
              pointerId: e.pointerId,
              start: point,
              baseShape,
              baseShapes: cloneAnnotationShapes(props.modelValue),
              liveShape: baseShape,
            };
            e.preventDefault();
            capturePointer(e);
            return;
          }
        }
        selectShape(null);
        return;
      }
      draftStart = point;
      draftPointerId = e.pointerId;
      draft.value = createAnnotationShape(
        tool as HkImageAnnotationKind,
        point,
        point,
        nextAnnotationId(props.modelValue.map((shape) => shape.id)),
        { color: props.color, strokeWidth: props.strokeWidth / safeZoom.value },
      );
      e.preventDefault();
      capturePointer(e);
    }

    function onPointermove(e: PointerEvent) {
      if (gesture && e.pointerId === gesture.pointerId) {
        const nextShape = gestureShapeAt(gesture, pointFromEvent(e));
        gesture.liveShape = nextShape;
        emitReplacedShape(gesture.baseShapes, gesture.baseShape.id, nextShape);
        return;
      }
      if (draft.value && draftPointerId === e.pointerId && draftStart) {
        const current = draft.value;
        draft.value = createAnnotationShape(
          current.kind,
          draftStart,
          pointFromEvent(e),
          current.id,
          { color: current.color, strokeWidth: current.strokeWidth, note: current.note },
        );
      }
    }

    function onPointerup(e: PointerEvent) {
      if (gesture && e.pointerId === gesture.pointerId) {
        const g = gesture;
        gesture = null;
        const nextShape = gestureShapeAt(g, pointFromEvent(e));
        const changed = !annotationShapesEqual(nextShape, g.baseShape);
        // The release settles the FINAL shape whenever the live preview is
        // showing something else — a drag that left and came back must land
        // on its start, not freeze on the last intermediate frame. History is
        // pushed only when the final shape differs from where it began: a
        // press that merely selected, or a drag that returned home, leaves
        // none.
        if (!annotationShapesEqual(nextShape, g.liveShape) || changed) {
          emitReplacedShape(g.baseShapes, g.baseShape.id, nextShape);
        }
        if (changed) pushPast(g.baseShapes);
        releasePointer(e);
        return;
      }
      if (draft.value && draftPointerId === e.pointerId) {
        const current = draft.value;
        const start = draftStart;
        draft.value = null;
        draftStart = null;
        draftPointerId = null;
        releasePointer(e);
        if (!start) return;
        const finalShape = createAnnotationShape(
          current.kind,
          start,
          pointFromEvent(e),
          current.id,
          { color: current.color, strokeWidth: current.strokeWidth, note: current.note },
        );
        if (!shapeIsRenderable(finalShape, minDrawSize.value)) return;
        pushPast(props.modelValue);
        emitShapes([...props.modelValue, finalShape]);
        selectShape(finalShape.id);
      }
    }

    function onPointercancel(e: PointerEvent) {
      if (gesture && e.pointerId === gesture.pointerId) {
        const g = gesture;
        gesture = null;
        emitShapes(cloneAnnotationShapes(g.baseShapes));
        releasePointer(e);
        return;
      }
      if (draft.value && draftPointerId === e.pointerId) {
        draft.value = null;
        draftStart = null;
        draftPointerId = null;
        releasePointer(e);
      }
    }

    function deleteSelected(): boolean {
      const target = selectedShape.value;
      if (!target) return false;
      pushPast(props.modelValue);
      selectShape(null);
      emitShapes(props.modelValue.filter((shape) => shape.id !== target.id));
      return true;
    }

    /** Recolour the selected shape (one undo step). Answers whether a
     *  selection took the colour; an unchanged colour is a no-op that
     *  leaves the history alone. */
    function setSelectedColor(color: string): boolean {
      // History acts on the COMMITTED model: a draft or a move/resize
      // gesture in flight is not part of it yet (it commits on release),
      // so a recolour underneath a gesture would push an uncommitted frame
      // and be clobbered by the release — the same wait the keyboard path
      // keeps. (Under a DRAFT the selection is already empty, so that half
      // is the contract spelled out, not a second gate.)
      if (draft.value || gesture) return false;
      const target = selectedShape.value;
      if (!target || (target.color ?? props.color) === color) return false;
      const next = { ...target, color };
      pushPast(props.modelValue);
      emitReplacedShape(props.modelValue, target.id, next);
      return true;
    }

    function undo(): boolean {
      if (past.value.length === 0) return false;
      const previous = past.value[past.value.length - 1];
      past.value = past.value.slice(0, -1);
      future.value = [
        ...future.value.slice(-(HISTORY_LIMIT - 1)),
        cloneAnnotationShapes(props.modelValue),
      ];
      const next = cloneAnnotationShapes(previous);
      clearSelectionIfMissing(next);
      emitShapes(next);
      return true;
    }

    function redo(): boolean {
      if (future.value.length === 0) return false;
      const next = future.value[future.value.length - 1];
      future.value = future.value.slice(0, -1);
      pushPastOnly(props.modelValue);
      const restored = cloneAnnotationShapes(next);
      clearSelectionIfMissing(restored);
      emitShapes(restored);
      return true;
    }

    function onKeydown(e: KeyboardEvent) {
      if (props.readonly) return;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      // History and deletion act on the committed model; a draft or a
      // move/resize gesture in flight is not part of it yet (the gesture
      // commits on release), so they wait — Escape still abandons it below.
      if ((draft.value || gesture) && key !== "escape") return;
      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && key === "y") {
        e.preventDefault();
        redo();
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteSelected();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        if (draft.value || gesture) {
          abandonGesture();
        } else {
          selectShape(null);
        }
      }
    }

    /** A tool change or an Escape abandons whatever gesture is in flight
     *  and puts the shapes back where the gesture started. */
    function abandonGesture() {
      if (gesture) {
        const g = gesture;
        gesture = null;
        emitShapes(cloneAnnotationShapes(g.baseShapes));
      }
      draft.value = null;
      draftStart = null;
      draftPointerId = null;
    }

    watch(
      () => props.tool,
      () => {
        abandonGesture();
      },
    );

    watch(
      () => props.modelValue,
      (next) => {
        clearSelectionIfMissing(next);
      },
    );

    expose({
      undo,
      redo,
      deleteSelected,
      setSelectedColor,
      clearSelection: () => selectShape(null),
      canUndo,
      canRedo,
    });

    return () => {
      const zoom = safeZoom.value;
      const width = props.width;
      const height = props.height;
      const handleSize = HANDLE_SIZE_PX / zoom;
      const fallbackStroke = props.strokeWidth / zoom;
      const selected = handlesVisible.value ? selectedShape.value : null;
      const renderShape = (shape: HkImageAnnotationShape, isDraft: boolean) => {
        const color = shape.color ?? props.color;
        const strokeWidth = shape.strokeWidth ?? fallbackStroke;
        const classes = [
          "hk-image-annotator-shape",
          isDraft && "is-draft",
          shape.id === selectedId.value && "is-selected",
        ]
          .filter(Boolean)
          .join(" ");
        if (shape.kind === "arrow") {
          const head = arrowHeadPolygon(shape, Math.max(8, strokeWidth * 4));
          return (
            <g
              key={shape.id}
              class={classes}
              data-kind={shape.kind}
              data-annotation-id={isDraft ? undefined : shape.id}
              pointer-events={isDraft ? "none" : undefined}
            >
              <line
                x1={shape.x1}
                y1={shape.y1}
                x2={shape.x2}
                y2={shape.y2}
                stroke={color}
                stroke-width={strokeWidth}
                stroke-linecap="round"
                pointer-events="none"
              />
              <line
                class="hk-image-annotator-arrow-hit"
                x1={shape.x1}
                y1={shape.y1}
                x2={shape.x2}
                y2={shape.y2}
                stroke="transparent"
                stroke-width={Math.max(strokeWidth, 12 / zoom)}
                stroke-linecap="round"
                pointer-events="stroke"
              />
              {head && (
                <polygon
                  points={head.map(([px, py]) => `${px},${py}`).join(" ")}
                  fill={color}
                  pointer-events="none"
                />
              )}
            </g>
          );
        }
        return (
          <g
            key={shape.id}
            class={classes}
            data-kind={shape.kind}
            data-annotation-id={isDraft ? undefined : shape.id}
            pointer-events={isDraft ? "none" : undefined}
          >
            {shape.kind === "rect" ? (
              <rect
                x={shape.x}
                y={shape.y}
                width={shape.width}
                height={shape.height}
                fill="none"
                stroke={color}
                stroke-width={strokeWidth}
                stroke-linejoin="round"
                pointer-events="all"
              />
            ) : (
              <ellipse
                cx={shape.x + shape.width / 2}
                cy={shape.y + shape.height / 2}
                rx={shape.width / 2}
                ry={shape.height / 2}
                fill="none"
                stroke={color}
                stroke-width={strokeWidth}
                pointer-events="all"
              />
            )}
          </g>
        );
      };
      const selectedColor = selected ? selected.color ?? props.color : undefined;
      return (
        <svg
          ref={rootRef}
          class={[
            "hk-image-annotator",
            props.tool === "select" && "is-select",
            props.readonly && "is-readonly",
            handlesVisible.value && "is-selecting",
          ]
            .filter(Boolean)
            .join(" ")}
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          tabindex={props.readonly ? undefined : 0}
          aria-label={props.label}
          onPointerdown={onPointerdown}
          onPointermove={onPointermove}
          onPointerup={onPointerup}
          onPointercancel={onPointercancel}
          onKeydown={onKeydown}
        >
          <rect
            class="hk-image-annotator-hit"
            // Under the select tool the empty picture hands its drag back
            // to the viewer (HkImageViewer's pass-through contract): the
            // hand pans the picture; shapes and handles keep their own
            // gestures above this rect. Drawing tools own the whole
            // surface instead, and a readonly overlay never offers a grab.
            data-hk-viewer-pan={props.tool === "select" && !props.readonly ? "" : undefined}
            x={0}
            y={0}
            width={width}
            height={height}
            fill="transparent"
            pointer-events="all"
          />
          {props.modelValue.map((shape) => renderShape(shape, false))}
          {draft.value && renderShape(draft.value, true)}
          {selected && (
            <g class="hk-image-annotator-selection" pointer-events="none">
              {selected.kind !== "arrow" && (
                <rect
                  class="hk-image-annotator-selection-box"
                  x={selected.x}
                  y={selected.y}
                  width={selected.width}
                  height={selected.height}
                  fill="none"
                  stroke={selectedColor}
                  stroke-width={1 / zoom}
                  stroke-dasharray={`${4 / zoom} ${4 / zoom}`}
                />
              )}
              {annotationHandlePoints(selected).map((handle) => (
                <rect
                  key={handle.handle}
                  class="hk-image-annotator-handle"
                  data-handle={handle.handle}
                  x={handle.x - handleSize / 2}
                  y={handle.y - handleSize / 2}
                  width={handleSize}
                  height={handleSize}
                  fill="#ffffff"
                  stroke={selectedColor}
                  stroke-width={1 / zoom}
                  pointer-events="all"
                />
              ))}
            </g>
          )}
        </svg>
      );
    };
  },
});
