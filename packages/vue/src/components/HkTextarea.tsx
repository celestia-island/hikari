import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  watch,
} from "vue";
import "./HkTextarea.scss";

export default defineComponent({
  name: "HkTextarea",
  /** Caller attributes are FIELD attributes, not box attributes: a
   *  `aria-label` / `aria-describedby` / `aria-invalid` / `id` passed here
   *  names and describes the editable field. The render root is the wrapper
   *  `div`, so Vue's default fallthrough would pin all of them to the box
   *  and leave the textarea with NO accessible name and no error link
   *  (measured: root got aria-describedby, the textarea got null). Same
   *  split HkInput already makes with `inheritAttrs: false` + a filtered
   *  set spread on the field. */
  inheritAttrs: false,
  props: {
    modelValue: { type: String, default: "" },
    placeholder: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
    rows: { type: Number, default: 4 },
    autoGrow: { type: Boolean, default: false },
    maxLength: { type: Number, default: undefined },
    showCount: { type: Boolean, default: false },
  },
  emits: {
    "update:modelValue": (_value: string) => true,
  },
  setup(props, { emit }) {
    const attrs = useAttrs();
    // Same split HkInput makes, and for the same reason it is a COMPUTED:
    // `class` / `style` size and colour the BOX (the wrapper), everything
    // else names and describes the FIELD. `attrs` holds a per-render
    // SNAPSHOT, not a stable ref: reading it tracks (useAttrs is a tracking
    // proxy), which is why a computed re-evaluates on change — but a
    // setup-time destructure copies the mount-time values once and never
    // sees a later one. The notes editor passes a per-row aria-describedby
    // / aria-invalid that only appear when the operator blanks a paragraph
    // AFTER mount, so the split must be read through the computed.
    const splitAttrs = computed(() => {
      const { class: callerClass, style: callerStyle, ...fieldAttrs } = attrs;
      return { callerClass, callerStyle, fieldAttrs };
    });
    const textareaRef = ref<HTMLTextAreaElement | null>(null);
    let ro: ResizeObserver | null = null;
    let pendingResize: ReturnType<typeof setTimeout> | null = null;
    let lastWidth = -1;

    function autoResize() {
      const ta = textareaRef.value;
      if (!ta || !props.autoGrow) return;
      ta.style.height = "auto";
      ta.style.height = `${ta.scrollHeight}px`;
    }

    watch(
      () => props.modelValue,
      () => {
        if (props.autoGrow) nextTick(autoResize);
      },
    );

    onMounted(() => {
      if (!props.autoGrow) return;
      const ta = textareaRef.value;
      if (!ta) return;
      ro = new ResizeObserver(() => {
        const el = textareaRef.value;
        if (!el) return;
        const w = el.clientWidth;
        if (w === lastWidth) return;
        lastWidth = w;
        // The width change arrived INSIDE a ResizeObserver delivery. Writing
        // the new height in the same task mutates a box the observer set is
        // still settling, which is the exact shape Chromium reports as
        // "ResizeObserver loop completed with undelivered notifications" —
        // and that report reaches the window error channel, where hikari's
        // global error reporting raises the crash takeover over a live page
        // (chest demo 2026-12-19: opening the SCADA notes editor, whose
        // autoGrow fields sit inside HkModal's size-morph ResizeObserver).
        // Coalesce the width reaction into the NEXT task: every observation
        // of the current delivery has drained, so the height write is an
        // ordinary layout change. A plain macrotask (not the animation bus,
        // which PARKS under reduced motion) keeps the growth working in
        // every motion state. Latest field width wins, one timer is pending
        // at a time, and unmount clears it.
        if (pendingResize !== null) clearTimeout(pendingResize);
        pendingResize = setTimeout(() => {
          pendingResize = null;
          autoResize();
        }, 0);
      });
      ro.observe(ta);
      nextTick(autoResize);
    });

    onBeforeUnmount(() => {
      ro?.disconnect();
      if (pendingResize !== null) {
        clearTimeout(pendingResize);
        pendingResize = null;
      }
    });

    function onInput(e: Event) {
      emit("update:modelValue", (e.target as HTMLTextAreaElement).value);
    }

    const charCount = computed(() => props.modelValue.length);
    const isOverLimit = computed(() =>
      props.maxLength != null && charCount.value > props.maxLength
    );

    const wrapperClass = computed(() => [
      "hk-textarea",
      props.disabled ? "hk-textarea-disabled" : "",
      isOverLimit.value ? "hk-textarea-overlimit" : "",
    ]);

    return () => (
      <div class={[wrapperClass.value, splitAttrs.value.callerClass]} style={splitAttrs.value.callerStyle}>
        {/* Editable textarea: the NATIVE scrollbar is deliberately kept.
         *  It is the only overlay-scrollbar exemption — a live text
         *  caret, IME composition and drag-selection need the browser's
         *  own scroller behavior, and no bespoke webkit styling exists
         *  here to unify (see the 2026-09 overlay-scrollbar wave). */}
        <textarea
          ref={textareaRef}
          {...splitAttrs.value.fieldAttrs}
          class={[
            "hk-textarea-field",
            props.autoGrow ? "hk-textarea-field-autogrow" : "",
          ]}
          value={props.modelValue}
          placeholder={props.placeholder}
          disabled={props.disabled}
          rows={props.rows}
          maxlength={props.maxLength}
          onInput={onInput}
        />
        {props.showCount && props.maxLength != null ? (
          <div class="hk-textarea-count">
            <span class={isOverLimit.value ? "hk-textarea-count-over" : ""}>
              {charCount.value}
            </span>
            <span> / {props.maxLength}</span>
          </div>
        ) : null}
      </div>
    );
  },
});
