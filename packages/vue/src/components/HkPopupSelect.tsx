import { ChevronDown } from "lucide-vue-next";
import { computed, defineComponent, nextTick, onBeforeUnmount, ref, watch, type PropType, type SlotsType, type VNode } from "vue";

import HkPopover from "./HkPopover";
import HkScrollContainer from "./HkScrollContainer";
import { useOverlay } from "../runtime/useOverlay";
import "./HkPopupSelect.scss";

export interface HkPopupSelectOption {
  value: string;
  label: string;
  /** Secondary line under the label, inside the same option row — a
   * muted, single-line ellipsis strip for meta text (a row's owner,
   * address, type) that must stay visible without leaking into the
   * collapsed trigger, which keeps showing `label` alone. Absent → the
   * row renders the EXACT stock DOM (bare label span, wrap allowed, no
   * optical shift): the two-line anatomy exists only when there is a
   * second line to show (R2: the mi.label ellipsis + 0.5px spec is a
   * behavior change stock rows must not inherit silently). */
  description?: string;
}

/**
 * The scoped payload of the `default` slot — the controls a custom option
 * row needs to behave like a stock one. The slot REPLACES the stock rows
 * wholesale (it is not a per-option slot), so a custom row wires the three
 * things the stock rows do itself:
 *
 * - `select(value)` — the component's own select: emits `update:modelValue`
 *   with the value and CLOSES the popout. A row that only emits leaves the
 *   list open.
 * - `close()` — closes without choosing (a "clear" or "manage…" row).
 * - `highlight(index)` — moves the keyboard cursor onto row `index` (the
 *   stock rows' `onPointerenter`); `highlightedIndex` and `active(index)`
 *   read the cursor back so the row can paint `data-highlighted`.
 *
 * The object is rebuilt on every render: `highlightedIndex` is the cursor of
 * THIS frame (a slot that keeps an earlier scope reads a stale number),
 * while `active` reads the live cursor on every call. The scope is handed
 * to every slot call: a slot that ignores it renders exactly as before.
 */
export interface HkPopupSelectSlot {
  select: (value: string) => void;
  close: () => void;
  highlight: (index: number) => void;
  highlightedIndex: number;
  active: (index: number) => boolean;
}

const activePopupId = ref<string | null>(null);
let popupCounter = 0;

export function isAnyPopupOpen(): boolean {
  return activePopupId.value !== null;
}

export function closeAllPopups(): void {
  activePopupId.value = null;
}

/**
 * HkPopupSelect — a controlled selector: a field-shaped trigger plus an
 * anchored list popout (a bottom sheet on phones) for dense rows.
 *
 * Custom option rows: the `default` slot replaces the stock rows wholesale
 * and is invoked with an `HkPopupSelectSlot` scope on every render. A custom
 * row calls `scope.select(value)` to choose (emit + close), `scope.close()`
 * to dismiss, and `scope.highlight(i)` on pointer entry while painting
 * `data-highlighted` from `scope.active(i)` — the same three wires the stock
 * rows carry, so a custom row closes the list on pick and the keyboard
 * cursor paints on it. A slot that ignores the argument renders as before.
 */
export default defineComponent({
  name: "HkPopupSelect",
  props: {
    modelValue: { type: String, default: "" },
    label: { type: String, default: undefined },
    placeholder: { type: String, default: "" },
    error: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    /** Control density: "md" is the form-field stock (2.5rem), "sm" the
     *  compact variant (2rem) for dense rows — filter condition rows,
     *  toolbars (HkDatePicker/HkInput carry the same split). */
    size: { type: String as PropType<"sm" | "md">, default: "md" },
    /** Suppress the caption above the control while keeping `label`
     *  semantic: the trigger gets `aria-label={label}` and the mobile
     *  sheet still takes `label` as its breadcrumb title. For rows that
     *  already name the field next to the control (HkFilterPanel's
     *  [field | ops | value] grid) — a second caption above the control
     *  reads as duplication there. */
    hideLabel: { type: Boolean, default: false },
    options: {
      type: Array as PropType<HkPopupSelectOption[]>,
      default: undefined,
    },
  },
  emits: {
    "update:modelValue": (_value: string) => true,
  },
  slots: Object as SlotsType<{
    default?: (scope: HkPopupSelectSlot) => VNode[];
  }>,
  setup(props, { emit, slots }) {
    const instanceId = `hk-popup-select-${++popupCounter}`;
    const isOpen = ref(false);
    const triggerRef = ref<HTMLElement>();
    /** The popup's own scroll viewport (HkScrollContainer expose) — row
     *  queries stay scoped to it. */
    const viewportExpose = ref<{ getScrollElement: () => HTMLElement | undefined }>();
    const highlightedIndex = ref(-1);

    // Registered with the overlay registry so closeAll()/isOverlayOpen()
    // see the open popout. The popover inside handles z-stacking via the
    // popup manager; the legacy module singleton (activePopupId) stays as
    // the cross-instance close coordination. The onCloseRequested hook makes
    // a global closeAll() flip this component's own open ref, which tears
    // the popover down (the activePopupId cleanup runs in the watcher).
    const overlay = useOverlay({
      name: "hk-popup-select",
      onCloseRequested: () => { isOpen.value = false; },
    });

    watch(isOpen, (open) => {
      if (open) {
        activePopupId.value = instanceId;
        overlay.open();
      } else {
        if (activePopupId.value === instanceId) {
          activePopupId.value = null;
        }
        overlay.close();
      }
    });

    onBeforeUnmount(() => {
      overlay.close();
      if (activePopupId.value === instanceId) {
        activePopupId.value = null;
      }
    });

    watch(activePopupId, (id) => {
      if (id !== instanceId && isOpen.value) {
        isOpen.value = false;
      }
    });

    const normalizedOptions = computed<HkPopupSelectOption[]>(
      () => props.options ?? [],
    );

    const displayLabel = computed(() => {
      if (!props.modelValue) return props.placeholder || "";
      const opt = normalizedOptions.value.find(
        (o) => o.value === props.modelValue,
      );
      return opt?.label ?? props.modelValue;
    });

    function toggle() {
      if (props.disabled) return;
      isOpen.value = !isOpen.value;
    }

    function select(value: string) {
      emit("update:modelValue", value);
      isOpen.value = false;
    }

    /** Close without choosing — the slot's `close()`. */
    function close() {
      isOpen.value = false;
    }

    /** Move the keyboard cursor onto a row — the slot's `highlight(i)`;
     *  the stock rows do this from their `onPointerenter`. */
    function highlight(index: number) {
      highlightedIndex.value = index;
    }

    /** Whether a row is the highlighted one — the slot's `active(i)`. */
    function active(index: number) {
      return index === highlightedIndex.value;
    }

    /** The slot scope. Rebuilt on every call so `highlightedIndex` is the
     *  cursor of the render that hands the scope out, never a stale read. */
    function slotScope(): HkPopupSelectSlot {
      return {
        select,
        close,
        highlight,
        // A plain number, read HERE on purpose: this read is the reactive
        // anchor that re-renders the popout content when the cursor moves.
        // A getter would silently un-anchor it; a Ref would be writable from
        // a slot. A row reads the live cursor through `active(i)`.
        highlightedIndex: highlightedIndex.value,
        active,
      };
    }

    function onTriggerKeydown(e: KeyboardEvent) {
      if (props.disabled) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!isOpen.value) {
          isOpen.value = true;
          highlightedIndex.value = 0;
        } else if (normalizedOptions.value.length > 0) {
          // A slot may supply rows with no `options` at all (chest's node
          // picker adds a sentinel row): `x % 0` is NaN and would poison the
          // cursor for the rest of the open. With options the arithmetic is
          // unchanged.
          highlightedIndex.value = (highlightedIndex.value + 1) % normalizedOptions.value.length;
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!isOpen.value) {
          isOpen.value = true;
        } else if (normalizedOptions.value.length > 0) {
          highlightedIndex.value =
            (highlightedIndex.value - 1 + normalizedOptions.value.length) %
            normalizedOptions.value.length;
        }
      } else if (e.key === "Escape") {
        if (isOpen.value) {
          // Escape closes ONE layer — the popout only, not the host
          // surface it rides in (a select inside a filter panel row must
          // not take the whole panel with it; same contract as the
          // filter panel's own add-condition chooser). A closed popout
          // keeps bubbling: that Escape was meant for whatever hosts
          // this control.
          e.preventDefault();
          e.stopPropagation();
        }
        isOpen.value = false;
      }
    }

    watch(isOpen, (open) => {
      if (open) {
        const idx = normalizedOptions.value.findIndex(
          (o) => o.value === props.modelValue,
        );
        highlightedIndex.value = idx;
        nextTick(() => {
          scrollToHighlighted();
        });
      } else {
        highlightedIndex.value = -1;
      }
    });

    function scrollToHighlighted() {
      // Scoped to OUR viewport — a document-scoped query could hit another
      // concurrently open surface's rows (HkSelect/HkCurrencySelect/
      // HkHeaderPicker panels carry the same data attribute), and the
      // teleported panel is not even inside this component's own subtree
      // (HkSelect's rule). Null viewport (panel not mounted yet) → no-op.
      const root = viewportExpose.value?.getScrollElement() ?? null;
      const el = root?.querySelector(
        `[data-select-index="${highlightedIndex.value}"]`,
      );
      el?.scrollIntoView({ block: "nearest" });
    }

    watch(highlightedIndex, () => {
      scrollToHighlighted();
    });

    return () => (
      <div class="hk-popup-select-wrapper">
        {props.label && !props.hideLabel ? (
          <label class="hk-popup-select-label">
            {props.label}
            {props.required && <span class="hk-popup-select-required">*</span>}
          </label>
        ) : null}
        <button
          ref={triggerRef}
          type="button"
          class={[
            "hk-popup-select-trigger",
            props.size === "sm" ? "hk-popup-select-trigger-sm" : "",
          ]}
          aria-label={props.hideLabel ? props.label : undefined}
          data-error={props.error || undefined}
          data-disabled={props.disabled || undefined}
          disabled={props.disabled}
          onClick={toggle}
          onKeydown={onTriggerKeydown}
          data-state={isOpen.value ? "open" : "closed"}
        >
          <span class="hk-popup-select-value">
            {displayLabel.value || props.placeholder}
          </span>
          <ChevronDown size={props.size === "sm" ? 14 : 16} class="hk-popup-select-arrow" />
        </button>
        <HkPopover
          modelValue={isOpen.value}
          onUpdate:modelValue={(v: boolean) => { isOpen.value = v; }}
          anchorRef={triggerRef.value ?? null}
          placement="bottom"
          offset={4}
          backdrop={false}
          sheetOnMobile
          // The mobile sheet is a blocking window layer — carry the
          // field's i18n label so the breadcrumb names it.
          title={props.label || props.placeholder || undefined}
          class="hk-popup-select-content"
        >
          <HkScrollContainer
            ref={viewportExpose}
            class="hk-popup-select-viewport"
          >
            {slots.default
              ? slots.default(slotScope())
              : normalizedOptions.value.map((opt, i) => (
                  <div
                    key={opt.value}
                    class="hk-popup-select-item"
                    data-highlighted={highlightedIndex.value === i || undefined}
                    data-select-index={i}
                    data-checked={opt.value === props.modelValue || undefined}
                    onClick={() => select(opt.value)}
                    onPointerenter={() => { highlightedIndex.value = i; }}
                  >
                    {opt.description ? (
                      <span class="hk-popup-select-item-body">
                        <span class="hk-popup-select-item-label">{opt.label}</span>
                        <span class="hk-popup-select-item-desc">{opt.description}</span>
                      </span>
                    ) : (
                      // Stock rows keep the exact pre-description DOM: no
                      // body wrapper, no mi.label spec — the R2 contract.
                      <span>{opt.label}</span>
                    )}
                  </div>
                ))}
          </HkScrollContainer>
        </HkPopover>
        {props.error ? <p class="hk-popup-select-error">{props.error}</p> : null}
      </div>
    );
  },
});
