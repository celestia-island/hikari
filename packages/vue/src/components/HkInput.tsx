import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch, type PropType, type Ref } from "vue";

import type { PasswordStrengthEvaluator } from "../utils/password";

import { HkPlaceholderMarquee } from "./HkPlaceholderMarquee";
import HkPasswordSurface from "./HkPasswordSurface";
import HkNumberSteppers from "./HkNumberSteppers";
import { isAffixLineCramped } from "./inputAffixGeometry";
import "./HkInput.scss";

/** The HTML date/time input types that summon a browser-native control.
 *  HkInput must not render one: the design system's own pickers own those
 *  fields. Matching is case-insensitive, as HTML's enumerated `type`
 *  keyword matching is. */
const blockedNativeDateTypes = new Set([
  "date",
  "time",
  "datetime-local",
  "week",
  "month",
]);

/** DEV-only drift alarm, one line per blocked type per session: a render
 *  function runs per tick, so each distinct type must warn only once. */
const warnedBlockedDateTypes = new Set<string>();
function warnBlockedDateType(type: string): void {
  const key = type.toLowerCase();
  if (!import.meta.env.DEV || warnedBlockedDateTypes.has(key)) return;
  warnedBlockedDateTypes.add(key);
  // eslint-disable-next-line no-console -- dev-only drift alarm
  console.warn(
    `[HkInput] Native date/time input types are disabled; type="${type}" falls back to type="text". Use HkDatePicker, HkDateTimePicker, or HkTimePicker instead.`,
  );
}

/** Test hook: the once-only cache is module state, so a suite that mounts
 *  the same blocked type twice would see the second alarm suppressed. */
export function _resetInputTypeWarningsForTests(): void {
  warnedBlockedDateTypes.clear();
}

export default defineComponent({
  name: "HkInput",
  inheritAttrs: false,
  props: {
    modelValue: { type: String, default: "" },
    /**
     * Native input type. The native date/time types (`date`, `time`,
     * `datetime-local`, `week`, `month`, matched case-insensitively) are
     * blocked and fall back to `"text"` with a one-time DEV warning, so
     * HkInput never renders a browser-native date/time control. Use
     * HkDatePicker / HkDateTimePicker / HkTimePicker for those fields.
     * `variant="number"` still takes precedence.
     */
    type: { type: String, default: "text" },
    placeholder: { type: String, default: "" },
    label: { type: String, default: undefined },
    error: { type: String, default: undefined },
    hint: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    name: { type: String, default: undefined },
    /**
     * `id` for the field element; the rendered label's `for` points here.
     * Generated via Vue's useId when omitted, so a bare `label` prop is
     * fully associated for screen readers and label clicks with zero
     * caller effort.
     */
    id: { type: String, default: undefined },
    /**
     * Native spellcheck toggle. Undefined keeps the browser default;
     * `false` is the right call for exact-literal entry fields (type-
     * to-confirm gates, addresses, serial paths) where the red squiggle
     * under correct input reads as an error.
     */
    spellcheck: { type: Boolean, default: undefined },
    /** Submit intent on Enter (no modifiers) — shared by every variant
     * (the password surface intercepts Enter the same way). Typed rather
     * than left as a bare `Function`: calling an untyped `Function`
     * yields `any`, which is how a mistyped handler signature used to
     * slip through. */
    submitOnEnter: { type: Function as PropType<() => void>, default: undefined },
    /** Undefined keeps the element attribute off in the browser for the
     * password variant (where the runtime credential policy resolves
     * it); every other variant falls back to "off". */
    autocomplete: { type: String, default: undefined },
    rows: { type: Number, default: 3 },
    autoGrow: { type: Boolean, default: false },
    /// The height CEILING for the auto-growing textarea, in px. Without
    /// it the inline `height = scrollHeight` growth is unbounded — a long
    /// paste stretches the field across its whole container (the chest
    /// chat dock carried a host-side `max-height: 120px` patch for
    /// exactly that, standardized here 2026-12-03). When the content
    /// passes the ceiling the field stops growing and scrolls instead.
    autoGrowMax: { type: Number, default: undefined },
    size: { type: String as () => "sm" | "md" | "lg", default: "md" },
    /**
     * Suppress the caption above the control while keeping `label`
     * semantic: the field element gets `aria-label={label}` instead
     * (every variant — the password surface forwards it to its input).
     * For rows that already name the field next to the control
     * (HkFilterPanel's [field | ops | value] grid) — a second caption
     * above the control reads as duplication there.
     */
    hideLabel: { type: Boolean, default: false },
    /**
     * Input variant. `password` renders the hikari password surface:
     * the canvas dot matrix with input ripples, the centered breathing
     * placeholder, caps-lock / full-width hints, and a selectable
     * right-edge affordance (`passwordTrailing`). `number` maps to the
     * numeric input type. Defaults to "text".
     */
    variant: {
      type: String as () => "text" | "password" | "number",
      default: "text",
    },
    /**
     * Right-edge affordance for `variant="password"`:
     * - "eye" (default): the reveal button. While revealed, the canvas
     *   renders the reveal chosen by `revealStrategy` (the dual-layer
     *   counter-drifting spatter "filter" by default; sweep readable-
     *   window, boiling-noise and plain text on opt-in); the trigger
     *   is `revealTrigger` (press-and-hold by default, click-toggle on
     *   opt-in). The DOM value stays inside the type="password" input
     *   at all times — every strategy draws on the canvas.
     * - "strength": the traffic-light dot (weak / fair / strong via the
     *   shared `passwordLevel` classifier, overridable through
     *   `strengthEvaluator`) with a localized tooltip on hover and on
     *   touch tap. The usual choice for registration fields.
     * - "none": no right-edge affordance at all.
     */
    passwordTrailing: {
      type: String as () => "eye" | "strength" | "none",
      default: "eye",
    },
    /**
     * Reveal content for the password eye (`variant="password"`,
     * `passwordTrailing="eye"`):
     * - "filter" (default): dual counter-drifting spatter layers in
     *   strict black/white/gray — static BOLD glyph apertures filled
     *   with a BRIGHT dense gray spatter over a statistically matched
     *   DIM field drifting the opposite way on a UNIFORM near-black
     *   ground (white-on-black in every theme), plus a large
     *   brightening pedestal and a white halo. A single-frame
     *   screenshot carries no glyph structure.
     * - "sweep": a readable window — ordinary high-contrast text inside
     *   a narrow band sweeping across the row over the boiling-noise
     *   field. Easy to read; a single screenshot leaks the characters
     *   under the band in the clear (partial capture resistance).
     * - "noise": the boiling-noise kinematogram — statistically pure
     *   noise in any single-frame screenshot (nothing for OCR to lock
     *   onto), but the hardest to read. Opt-in for high-exposure
     *   surfaces.
     * - "plain": ordinary readable text while revealed (the industry-
     *   standard reveal) — readable by everyone including
     *   reduced-motion users, but fully visible to screenshots and
     *   shoulder surfers. Pick per threat model.
     */
    revealStrategy: {
      type: String as () => "filter" | "sweep" | "noise" | "plain",
      default: "filter",
    },
    /**
     * Reveal interaction for the password eye: "hold" (default) reveals
     * only while the button is pressed; "toggle" reveals on click and
     * hides on the next click or after `revealAutoHideMs`. Space/Enter
     * on the focused button follow the same mode.
     */
    revealTrigger: {
      type: String as () => "hold" | "toggle",
      default: "hold",
    },
    /**
     * Toggle mode only (`revealTrigger="toggle"`): auto-hide the reveal
     * after this many ms so a forgotten reveal does not linger on
     * screen. Defaults to 8000; `0` disables the timer.
     */
    revealAutoHideMs: { type: Number, default: 8000 },
    /**
     * Overrides the built-in password strength classifier
     * (`passwordLevel` from `@celestia-island/hikari`). Only consulted
     * while `passwordTrailing` is "strength".
     */
    strengthEvaluator: {
      type: Function as PropType<PasswordStrengthEvaluator>,
      default: undefined,
    },
    /**
     * Horizontal alignment of the text line. The centered default
     * reserves affix clearance SYMMETRICALLY — both sides grow by the
     * max of the measured affix widths — so the centered caret, typed
     * text and placeholders stay on the box axis no matter which side
     * carries an icon. `start` / `end` are the explicit edge
     * alignments: they opt out of the symmetric reservation and pad
     * each side only by the affix actually sitting on it.
     */
    align: {
      type: String as () => "center" | "start" | "end",
      default: "center",
    },
    /**
     * Overflow strategy for a placeholder longer than the input line:
     * `marquee` (default) scrolls it like a storefront sign — the text is
     * rendered three times inside a clipping window and the strip travels
     * through a registered pure-CSS keyframes animation (loop geometry on
     * inline custom properties, no per-frame JS — see
     * HkPlaceholderMarquee); `truncate` hard-cuts it with an ellipsis.
     * The marquee parks while the input is focused or holds a value, and
     * under reduced-motion the strip stays parked.
     */
    placeholderVariant: {
      type: String as () => "marquee" | "truncate",
      default: "marquee",
    },
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    focus: (_e: FocusEvent) => true,
    blur: (_e: FocusEvent) => true,
    keydown: (_e: KeyboardEvent) => true,
  },
  setup(props, { emit, slots }) {
    const attrs = useAttrs();
    const inputRef = ref<HTMLElement>();

    const marqueeRef = ref<{
      setActive(active: boolean): void;
      measure(): void;
    }>();
    const isEmpty = computed(() => String(props.modelValue ?? "") === "");
    // Flipped by the marquee overlay once it measures the placeholder
    // actually overflowing the input line. While false, the native
    // placeholder does the showing and the overlay stays a hidden probe.
    const placeholderOverflows = ref(false);
    watch([isEmpty, () => props.disabled], ([empty, disabled]) => {
      // The overlay unmounts on these flips — drop the stale overflow flag
      // so the native placeholder returns the moment the field is cleared.
      if (!empty || disabled) placeholderOverflows.value = false;
    });

    const forwardFocus = (active: boolean) => {
      marqueeRef.value?.setActive(active);
    };

    // In marquee mode the native placeholder is suppressed only while the
    // scrolling overlay is actually needed (overflowing); the truncate
    // variant always keeps it native.
    const nativePlaceholder = computed(() =>
      props.placeholderVariant === "truncate" || !placeholderOverflows.value
        ? props.placeholder
        : "",
    );

    // The password variant never renders the native element path — it
    // delegates to HkPasswordSurface, which keeps the real input
    // type="password" at all times (the reveal pass draws on the canvas,
    // so the DOM value is never exposed as text).
    const resolvedType = computed(() => {
      if (props.variant === "number") return "number";
      // JS consumers can hand a non-string `type` past the TS prop type
      // (Vue's prop checks are DEV-only), so never call toLowerCase on it
      // blindly: a non-string type passes through untouched, exactly like
      // the pre-guard behavior did (W795 S3-1).
      const requested = typeof props.type === "string" ? props.type.toLowerCase() : "";
      if (!blockedNativeDateTypes.has(requested)) return props.type;
      // The password surface renders its own password input, so the type
      // prop is unused there; only warn where an element type would have
      // rendered.
      if (props.variant !== "password") warnBlockedDateType(props.type);
      return "text";
    });

    /* A number field (type="number" or variant="number") carries the shared
       lucide stepper column (HkNumberSteppers) INSTEAD of the browser's
       native spin buttons — the field keeps its native semantics (arrow
       keys step, min/max validation), the column is the pointer
       affordance riding the trailing edge. */
    const isNumberField = computed(() => resolvedType.value === "number");

    const filteredAttrs = computed(() => {
      const rest: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(attrs as Record<string, unknown>)) {
        if (key === "class" || key === "style") continue;
        // HTML attribute names are case-insensitive, so an undeclared
        // `TYPE`/`Type` entry in attrs would overwrite the guarded `type`
        // rendered above (and the password surface's own type="password").
        // Drop every casing of the name, mirroring the Rust mirror.
        if (key.toLowerCase() === "type") continue;
        rest[key] = value;
      }
      return rest;
    });

    // Field identity: the rendered label points at this id, so a bare
    // `label` prop gives a fully associated field (screen readers, label
    // clicks) without caller effort. An explicit `id` prop wins.
    // useId() must run synchronously in setup; it is SSR-safe.
    const generatedId = useId();
    const fieldId = computed(() => props.id ?? generatedId);

    // ── affix width reservation ──────────────────────────────────────
    // The input element overlays the WHOLE box (absolute inset:0) while
    // the prefix/suffix affixes flow above it — so centered text, the
    // native placeholder and the placeholder-marquee window would run
    // underneath the affixes (the localized input's language chip used
    // to catch the scrolling placeholder). Both affixes are measured
    // and published as custom properties on the box; the element's
    // horizontal padding and the marquee window insets consume them.
    // The CSS keys off the alignment: the centered default reserves
    // max(start, end) on BOTH sides so the content box stays symmetric
    // about the box axis (a lone prefix icon must not push the
    // centered line off-center), while an explicit data-align="start"
    // / "end" pads each side only by its own affix.
    //
    // Narrow-box auto-degrade: the symmetric reservation is an
    // optical-centering trade paid in dead line width on the
    // affix-less side. When the box is too narrow to fit three
    // widest-affix widths plus the base paddings, the trade stops
    // paying — the usable line drops below one affix width and the
    // affix-less side becomes permanently dead (2026-11-17 chest
    // report: a near-full-width phone drawer with a ~120px platform
    // chip left a third of the repository-URL line unreachable). The
    // box is therefore measured TOO (same observer), the pure
    // predicate in inputAffixGeometry.ts judges it, and a CENTERED
    // box that fails stamps data-affix-cramped; the sheet then switches
    // the element padding and the marquee window to the per-side
    // reservation — the exact geometry of data-align — while
    // text-align stays centered. Explicit alignments and textareas
    // never carry the marker, so their geometry is untouched.
    const prefixEl = ref<HTMLElement | null>(null);
    const suffixEl = ref<HTMLElement | null>(null);
    /* The number steppers' column — measured INTO the end-side clearance
       (summed with the suffix span) so centered text and the marquee
       window always end short of the buttons. */
    const steppersEl = ref<HTMLElement | null>(null);
    /* The box itself — its clientWidth is the third input of the
       cramped judgment (the element spans the box's padding box, so
       clientWidth IS the space the padded line lives in). */
    const boxEl = ref<HTMLElement | null>(null);
    const affixStartW = ref(0);
    const affixEndW = ref(0);
    const boxW = ref(0);

    function measureAffixes() {
      affixStartW.value = prefixEl.value?.offsetWidth ?? 0;
      affixEndW.value =
        (suffixEl.value?.offsetWidth ?? 0) + (steppersEl.value?.offsetWidth ?? 0);
      boxW.value = boxEl.value?.clientWidth ?? 0;
    }

    const affixRO: ResizeObserver | null =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(measureAffixes) : null;
    onBeforeUnmount(() => {
      affixRO?.disconnect();
    });

    /** Stable ref callback factory for one measured slot — observes the
     *  live element so width changes (a longer chip label, a swapped
     *  icon, a steppers size flip) re-publish the custom properties
     *  without any consumer involvement. */
    function bindMeasured(slot: () => Ref<HTMLElement | null>) {
      const set = (node: HTMLElement | null) => {
        slot().value = node;
      };
      return (el: unknown) => {
        const node = (el as HTMLElement | null) ?? null;
        const prev = slot().value;
        if (node == null) {
          if (!prev) return;
          // Vue fires ref(null) BEFORE detaching the element (unmount
          // calls setRef at the top, removes the node at the bottom), and
          // on a cross-branch swap (suffix ↔ suffixIcon ↔ password
          // toggle) a trailing null can arrive AFTER a newer element
          // already took the slot. So neither "is it connected right
          // now" nor "is the slot still pointing at it" can be judged
          // synchronously — defer past the patch and clear only when the
          // tracked element is STILL this one and really detached.
          void nextTick(() => {
            const tracked = slot().value;
            if (tracked !== prev || tracked.isConnected) return;
            affixRO?.unobserve(prev);
            set(null);
            measureAffixes();
          });
          return;
        }
        if (prev && prev !== node) affixRO?.unobserve(prev);
        set(node);
        affixRO?.observe(node);
        measureAffixes();
      };
    }
    const prefixAffixRef = bindMeasured(() => prefixEl);
    const suffixAffixRef = bindMeasured(() => suffixEl);
    const steppersRootRef = bindMeasured(() => steppersEl);
    /* The box rides the SAME observer as the affixes: resizing the host
       (a bottom drawer dragging up, a window snap) re-runs the cramped
       judgment with no consumer involvement — the marker follows the
       geometry, not the mount. Same deferred-unbind safety net. */
    const boxRootRef = bindMeasured(() => boxEl);

    const affixCramped = computed(() =>
      isAffixLineCramped(affixStartW.value, affixEndW.value, boxW.value),
    );

    const boxVars = computed(
      () =>
        ({
          "--hk-input-affix-start-w": `${affixStartW.value}px`,
          "--hk-input-affix-end-w": `${affixEndW.value}px`,
        }) as Record<string, string>,
    );

    /* ── number steppers (type="number" / variant="number") ──
       min/max/step reach the DOM input as undeclared attrs through the
       spread; the steppers read the SAME numbers so pointer stepping
       agrees with the native keyboard stepping and validation. */
    function attrNumber(key: string): number | undefined {
      const raw = attrs[key];
      if (raw == null || raw === "") return undefined;
      const n = Number(raw);
      return Number.isFinite(n) ? n : undefined;
    }

    const numberBounds = computed(() => ({
      min: attrNumber("min"),
      max: attrNumber("max"),
      step: attrNumber("step") ?? 1,
    }));

    const currentNumber = computed(() =>
      Number.parseFloat(String(props.modelValue ?? "")),
    );

    const canStepUp = computed(() => {
      const { max } = numberBounds.value;
      if (max == null) return true;
      const current = currentNumber.value;
      // An unparsable draft leaves the end open — the value itself picks
      // the restart bound in stepNumberValue.
      return !Number.isFinite(current) || current < max;
    });

    const canStepDown = computed(() => {
      const { min } = numberBounds.value;
      if (min == null) return true;
      const current = currentNumber.value;
      return !Number.isFinite(current) || current > min;
    });

    function stepNumberValue(dir: "up" | "down") {
      if (props.disabled || props.readonly) return;
      const { min, max, step } = numberBounds.value;
      const current = currentNumber.value;
      // An unparsable draft lands ON the bound (native number-input
      // behavior): up restarts at min (else 0), down at max (else 0).
      if (!Number.isFinite(current)) {
        emit("update:modelValue", String(dir === "up" ? (min ?? 0) : (max ?? 0)));
        return;
      }
      let next = dir === "up" ? current + step : current - step;
      if (min != null && next < min) next = min;
      if (max != null && next > max) next = max;
      // Kill float dust (0.1 + 0.2 must not surface as 0.30000000000000004).
      emit("update:modelValue", String(Number.parseFloat(next.toFixed(10))));
    }

    function onInput(e: Event) {
      const target = e.target as HTMLInputElement | HTMLTextAreaElement;
      emit("update:modelValue", target.value);
    }

    const isTextarea = computed(() => props.type === "textarea");
    const isAutoGrow = computed(() => props.autoGrow && props.type === "textarea");

    let lastWidth = -1;
    let ro: ResizeObserver | null = null;
    let pendingResize: ReturnType<typeof setTimeout> | null = null;

    function resize() {
      if (!props.autoGrow || props.type !== "textarea") return;
      const ta = inputRef.value as HTMLTextAreaElement | null;
      if (!ta) return;
      ta.style.height = "auto";
      const next =
        props.autoGrowMax !== undefined
          ? Math.min(ta.scrollHeight, props.autoGrowMax)
          : ta.scrollHeight;
      ta.style.height = `${next}px`;
      // At the ceiling the field must SCROLL, not clip: the growth loop
      // sets overflow on the way up and the box's own overflow-y takes
      // over past the cap.
      ta.style.overflowY =
        props.autoGrowMax !== undefined && ta.scrollHeight > props.autoGrowMax
          ? "auto"
          : "hidden";
    }

    watch(
      () => props.modelValue,
      () => {
        if (props.autoGrow) nextTick(resize);
      },
    );

    onMounted(() => {
      if (!isAutoGrow.value) return;
      const ta = inputRef.value as HTMLTextAreaElement | null;
      if (!ta) return;
      ro = new ResizeObserver(() => {
        const el = inputRef.value as HTMLTextAreaElement | null;
        if (!el) return;
        const w = el.clientWidth;
        if (w === lastWidth) return;
        lastWidth = w;
        // Same deferral as HkTextarea.tsx: a height write INSIDE a
        // ResizeObserver delivery is what Chromium reports as
        // "ResizeObserver loop completed with undelivered notifications",
        // and hikari's global error reporting turns that notification into
        // the crash takeover. Coalesce into the next macrotask (the
        // animation bus parks under reduced motion; the growth must not).
        if (pendingResize !== null) clearTimeout(pendingResize);
        pendingResize = setTimeout(() => {
          pendingResize = null;
          resize();
        }, 0);
      });
      ro.observe(ta);
      nextTick(resize);
    });

    onBeforeUnmount(() => {
      ro?.disconnect();
      if (pendingResize !== null) {
        clearTimeout(pendingResize);
        pendingResize = null;
      }
    });

    const boxClass = computed(() => [
      "hk-input-box",
      `hk-input-box-${props.size}`,
      props.error ? "hk-input-box-error" : "",
      props.disabled ? "hk-input-box-disabled" : "",
      isNumberField.value ? "hk-input-box-number" : "",
    ]);

    const isText = !isTextarea.value;
    // The password variant renders its own surface (dot-matrix canvas,
    // placeholder layers, hints, right-edge affordance) — it does not
    // flow through the native input/textarea branch below.
    const isPassword = computed(() => props.variant === "password");

    return () => (
      <div class="hk-input-wrapper">
        {props.label && !props.hideLabel && (
          <label class="hk-input-label" for={fieldId.value}>
            {props.label}
            {props.required && <span class="hk-input-required">*</span>}
          </label>
        )}
        {isPassword.value ? (
          <HkPasswordSurface
            // Derived name FIRST: an explicit caller aria-label (via the
            // attrs spread after it) must win — mergeProps lets a later
            // undefined clobber an earlier value, so the order here IS
            // the caller-precedence contract (same as the input/textarea
            // branches below).
            aria-label={props.hideLabel ? props.label : undefined}
            {...filteredAttrs.value}
            modelValue={props.modelValue}
            onUpdate:modelValue={(v: string) => emit("update:modelValue", v)}
            onFocus={(e: FocusEvent) => emit("focus", e)}
            onBlur={(e: FocusEvent) => emit("blur", e)}
            onKeydown={(e: KeyboardEvent) => emit("keydown", e)}
            placeholder={props.placeholder}
            placeholderVariant={props.placeholderVariant}
            disabled={props.disabled}
            readonly={props.readonly}
            required={props.required}
            error={!!props.error}
            name={props.name}
            autocomplete={props.autocomplete}
            id={fieldId.value}
            submitOnEnter={props.submitOnEnter}
            passwordTrailing={props.passwordTrailing}
            revealStrategy={props.revealStrategy}
            revealTrigger={props.revealTrigger}
            revealAutoHideMs={props.revealAutoHideMs}
            strengthEvaluator={props.strengthEvaluator}
            size={props.size}
          >
            {/* Slot forwarding for the password surface: the affix slots
             * behave exactly like the text variants' (#prefix beats
             * #prefixIcon, #suffix beats #suffixIcon, an explicit suffix
             * suppresses the built-in eye/strength affordance). Keep the
             * children an OBJECT LITERAL or a bare identifier — the
             * runtime _isSlot guard passes both through as slots; a
             * ternary/member/call expression gets array-wrapped into the
             * DEFAULT slot by @vue/babel-plugin-jsx and the surface would
             * silently lose every affix (HkInput.password.test pins this
             * with slot-forwarding cases). An absent caller slot forwards
             * an empty array, which the surface reads as "not provided"
             * (comment-only arrays from v-if'd-out templates included). */}
            {{
              prefix: () => slots.prefix?.() ?? [],
              prefixIcon: () => slots.prefixIcon?.() ?? [],
              suffix: () => slots.suffix?.() ?? [],
              suffixIcon: () => slots.suffixIcon?.() ?? [],
            }}
          </HkPasswordSurface>
        ) : (
        <div
          ref={boxRootRef}
          class={boxClass.value}
          style={boxVars.value}
          data-autogrow={isAutoGrow.value || undefined}
          // Number boxes carry the marker so the SCSS can hide the native
          // spin buttons and park the suffix next to the steppers (the
          // column owns the trailing auto margin).
          data-number-steppers={isNumberField.value || undefined}
          // Textarea boxes never carry the marker: their element is
          // excluded by :not() anyway, and keeping it off also spares
          // a textarea-scoped marquee from the per-side window insets.
          data-align={
            !isTextarea.value && props.align !== "center" ? props.align : undefined
          }
          // Narrow-box auto-degrade: only the CENTERED non-textarea box
          // may degrade (same stamping rule as data-align) — explicit
          // alignments keep their geometry verbatim, and the password
          // surface never renders this box at all. Empty string = the
          // boolean-marker convention the SCSS presence selectors key on.
          data-affix-cramped={
            !isTextarea.value &&
            props.align === "center" &&
            affixCramped.value
              ? ""
              : undefined
          }
        >
          {slots.prefix && (
            <span ref={prefixAffixRef} class="hk-input-affix hk-input-prefix">
              {slots.prefix()}
            </span>
          )}
          {slots.prefixIcon && !slots.prefix && (
            <span ref={prefixAffixRef} class="hk-input-affix hk-input-prefix">
              {slots.prefixIcon()}
            </span>
          )}
          {isText ? (
            <input
              ref={inputRef}
              id={fieldId.value}
              type={resolvedType.value}
              value={props.modelValue}
              placeholder={nativePlaceholder.value}
              disabled={props.disabled}
              readonly={props.readonly}
              spellcheck={props.spellcheck}
              name={props.name}
              autocomplete={props.autocomplete ?? "off"}
              data-1p-ignore
              data-lpignore="true"
              class="hk-input-element"
              aria-label={props.hideLabel ? props.label : undefined}
              {...filteredAttrs.value}
              onInput={onInput}
              onFocus={(e) => { forwardFocus(true); emit("focus", e); }}
              onBlur={(e) => { forwardFocus(false); emit("blur", e); }}
              onKeydown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.isComposing &&
                  !e.ctrlKey &&
                  !e.metaKey &&
                  !e.altKey &&
                  !e.shiftKey &&
                  !props.disabled &&
                  !props.readonly
                ) {
                  e.preventDefault();
                  props.submitOnEnter?.();
                }
                emit("keydown", e);
              }}
            />
          ) : (
            <textarea
              ref={inputRef}
              id={fieldId.value}
              value={props.modelValue}
              placeholder={nativePlaceholder.value}
              disabled={props.disabled}
              readonly={props.readonly}
              spellcheck={props.spellcheck}
              rows={props.rows}
              name={props.name}
              autocomplete={props.autocomplete ?? "off"}
              data-1p-ignore
              data-lpignore="true"
              class={[
                "hk-input-element",
                "hk-input-textarea",
                isAutoGrow.value ? "hk-input-textarea-autogrow" : "",
              ]}
              aria-label={props.hideLabel ? props.label : undefined}
              {...filteredAttrs.value}
              onInput={onInput}
              onFocus={(e) => { forwardFocus(true); emit("focus", e); }}
              onBlur={(e) => { forwardFocus(false); emit("blur", e); }}
              onKeydown={(e) => {
                // Intercept Enter ONLY when the consumer wired a submit
                // intent. A textarea must keep the native newline: the
                // old unconditional preventDefault swallowed plain Enter
                // on every submit-less textarea (chat composers in
                // ctrl-enter mode could never insert a line break — the
                // key just did nothing).
                if (
                  e.key === "Enter" &&
                  props.submitOnEnter &&
                  !e.isComposing &&
                  !e.ctrlKey &&
                  !e.metaKey &&
                  !e.altKey &&
                  !e.shiftKey &&
                  !props.disabled &&
                  !props.readonly
                ) {
                  e.preventDefault();
                  props.submitOnEnter?.();
                }
                emit("keydown", e);
              }}
            />
          )}
          {props.placeholder &&
            props.placeholderVariant === "marquee" &&
            isEmpty.value &&
            !props.disabled && (
              <HkPlaceholderMarquee
                ref={marqueeRef}
                text={props.placeholder}
                variant={props.placeholderVariant}
                onOverflowChange={(v: boolean) => {
                  placeholderOverflows.value = v;
                }}
              />
            )}
          {slots.suffix && (
            <span ref={suffixAffixRef} class="hk-input-affix hk-input-suffix">
              {slots.suffix()}
            </span>
          )}
          {slots.suffixIcon && !slots.suffix && (
            <span ref={suffixAffixRef} class="hk-input-affix hk-input-suffix">
              {slots.suffixIcon()}
            </span>
          )}
          {isNumberField.value && (
            <HkNumberSteppers
              rootRef={steppersRootRef}
              size={props.size}
              canUp={canStepUp.value}
              canDown={canStepDown.value}
              disabled={props.disabled || props.readonly}
              onStep={stepNumberValue}
            />
          )}
        </div>
        )}
        {props.error ? (
          <p class="hk-input-error-msg">{props.error}</p>
        ) : props.hint ? (
          <p class="hk-input-hint">{props.hint}</p>
        ) : null}
      </div>
    );
  },
});
