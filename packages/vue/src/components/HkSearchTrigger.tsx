import {
  computed,
  defineComponent,
  nextTick,
  onBeforeUnmount,
  ref,
  watch,
  type PropType,
} from "vue";
import { Search } from "lucide-vue-next";

import HkButton from "./HkButton";
import HkCornerBadge from "./HkCornerBadge";
import HkIconButton from "./HkIconButton";
import HkPopover, { type PopupPlacement } from "./HkPopover";
import HkSearchInput from "./HkSearchInput";
import { useBreakpoint } from "../runtime/useBreakpoint";
import { useI18n } from "../i18n/context";
import { useChromeActionSize } from "../composables/useChromeActionSize";
import { attachOverlayScrollbars, type OverlayScrollbarHandle } from "../composables/useOverlayScrollbar";
import { useScrollScope } from "../composables/useScrollScope";
import "./HkSearchTrigger.scss";

/**
 * HkSearchTrigger — the header SEARCH affordance, the exact chrome twin
 * of HkFilterTrigger: a ghost/28 icon button (Search glyph) anchoring
 * a keyword panel in a popover on desktop and a bottom sheet on
 * mobile. The dot marks an active keyword, mirroring the filter
 * trigger's active dot, so "this page is filtered" and "this page is
 * searched" read the same at a glance.
 *
 * Keyword semantics (the search-behavior half of the list scaffold):
 * - the draft inside the panel is LOCAL until committed — commits fire
 *   debounced while typing (default 300 ms) and immediately on Enter;
 * - an empty keyword is a clear: it commits "" exactly like text, so
 *   the host never needs a separate clear verb;
 * - `minLength` (default 1) swallows too-short drafts without clearing
 *   an active keyword — the panel edits are free until they reach a
 *   committable length (or empty out deliberately).
 *
 * What matches the keyword is the HOST's business (each page maps it
 * onto its own columns); this component owns only the interaction —
 * one trigger, one panel, one namespace.
 *
 * The optional `results` slot renders BELOW the field inside the same
 * panel (the 2026-12-13 extension): hosts whose search surfaces live
 * candidate rows (the ship fuzzy picker's ranked matches) get the whole
 * chrome — trigger, dot, panel, sheet, focus, commit timing — without
 * re-assembling it. The scope carries the live `draft` (re-render as
 * the user types; it is NOT the committed keyword) and `close` (hosts
 * call it after picking a result). Without the slot the component
 * renders exactly as before.
 */
const HkSearchTrigger = defineComponent({
  name: "HkSearchTrigger",
  props: {
    /** The ACTIVE keyword ("" = none). The panel drafts locally and
     * commits debounced — this prop changes only on commit. */
    modelValue: { type: String, default: "" },
    /** Input placeholder; defaults to the localized "Search…". */
    placeholder: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
    /** Accessible name / sheet title. Defaults to the localized
     * "Search" — the same word the icon says. */
    label: { type: String, default: undefined },
    /** Commit debounce while typing, in ms (default 300). Enter always
     * commits immediately. */
    debounce: { type: Number, default: 300 },
    /** Drafts shorter than this do not commit (default 1). Empty
     * always commits — clearing is a first-class verb. */
    minLength: { type: Number, default: 1 },
    placement: { type: String as PropType<PopupPlacement>, default: "bottom-end" },
  },
  emits: {
    "update:modelValue": (_keyword: string) => true,
  },
  setup(props, { emit, slots }) {
    // The scroll scope captured ONCE at setup (null without a scope):
    // attaches re-fire from watcher callbacks, where inject has no
    // component instance to read — the captured value carries the scope
    // membership across every re-attach (useScrollScope 2026-12 slice).
    const scrollScope = useScrollScope();

    const { t } = useI18n();
    const chromeSize = useChromeActionSize();
    const { isMobile } = useBreakpoint();
    const open = ref(false);
    const anchorRef = ref<HTMLElement | null>(null);
    const inputWrapRef = ref<HTMLElement | null>(null);
    const draft = ref(props.modelValue);

    // ── overlay scrollbar (the results region) ─────────────────────
    // The results slot is its OWN scroll box (HkSearchTrigger.scss caps
    // it at min(40vh, 320px) and hides its native bar), so it needs its
    // own engine: HkPopover attaches one only to the MOBILE sheet panel
    // ("desktop popovers size to content"), and attachOverlayScrollbars
    // discovers no descendant scroller on its own — until this attach the
    // desktop panel scrolled with no indicator at all (#1960 review).
    // Same shape as HkTemplateField's vocabulary rows and
    // HkNotificationBell's list: a host wrapping EXACTLY the viewport
    // carries the rails (the panel body also holds the field and the
    // sheet's foot, so the rails must not span it), one handle per open,
    // detach on close/unmount.
    const resultsRef = ref<HTMLElement | null>(null);
    /** The rail's host — the box wrapping the results viewport and
     *  nothing else. It carries no stylesheet rule of its own: the
     *  engine's positioning guard promotes it to `relative` while
     *  attached and restores it on detach (useHostPromotion). */
    const resultsHostRef = ref<HTMLElement | null>(null);
    let resultsScrollbar: OverlayScrollbarHandle | null = null;
    /** The node the live handle is attached to, so a node swap under an
     *  open panel re-arms instead of updating a retired scroller. */
    let attachedResultsEl: HTMLElement | null = null;

    function detachResultsScrollbar(): void {
      resultsScrollbar?.detach();
      resultsScrollbar = null;
      attachedResultsEl = null;
      stopResultsContentSensing();
    }

    /** One sync point for the results chrome: attach when the viewport
     *  exists under an open panel, detach when it does not, update when
     *  only the content moved. Re-checks `open` INSIDE the nextTick so a
     *  same-flush open→close cannot arm a panel that is already leaving
     *  (HkNotificationBell's round-2 flap note). */
    function syncResultsScrollbar(): void {
      void nextTick(() => {
        const viewport = open.value ? resultsRef.value : null;
        if (!viewport) {
          detachResultsScrollbar();
          return;
        }
        if (resultsScrollbar && attachedResultsEl === viewport) {
          resultsScrollbar.update();
          return;
        }
        detachResultsScrollbar();
        attachedResultsEl = viewport;
        resultsScrollbar = attachOverlayScrollbars(viewport, {
          axis: "vertical",
          host: resultsHostRef.value ?? undefined,
          scope: scrollScope,
        });
        startResultsContentSensing(viewport);
      });
    }

    // Opening mounts the results viewport on that very render; closing
    // takes it down (HkPopover keeps its Teleport only through the leave
    // animation). The ref watch is the node-identity half: the panel can
    // mount a tick after the open edge, and the host may put the slot
    // behind its own v-if (rows land later, content grows).
    // MUT:M-OPEN-WATCH -- a DEFENSIVE arm, not the main path: measured
    // during this pass, deleting it leaves every behavioural case green,
    // because `watch(resultsRef)` fires on mount AND on unmount (Vue
    // nulls a ref when its element goes), so both edges reach the sync
    // through it. It stays for a future timing change that breaks that
    // coincidence (the same bargain the `open.value ?` guard keeps, which
    // the #1971 review graded S3 rather than a defect). Pinned as SOURCE
    // SHAPE in the suite, not as behaviour — see the shape-pin block
    // there, which says so in as many words.
    watch(open, () => { syncResultsScrollbar(); });
    // MUT:M-SLOT-WATCH -- dropping the ref watch reds the "slot appears
    // after the panel opened" case: the identity swap is the ONLY signal
    // that arm has.
    watch(resultsRef, () => { syncResultsScrollbar(); });

    // The CONTENT half — and the third signal, because neither of the
    // two above can see it. `results` is an opaque parent slot: rows
    // landing in it (the async candidate-list response, the slot's main
    // purpose) keep the viewport ELEMENT (so `resultsRef` never changes)
    // and leave `open` alone, which silences both watchers. The ENGINE
    // cannot rescue it either: its ResizeObserver watches the viewport's
    // BOX, and content growth moves scrollHeight inside a fixed-height
    // box (HkNotificationBell records the same hole verbatim and patches
    // it with a rowSignature watch — a comparable signature does not
    // exist here: the rows are a parent's opaque VNode tree).
    //
    // onUpdated is NOT the answer, and that was measured, not assumed
    // (2026-12-16 probe): the slot rows land through the compiler's
    // cached child block, so this component's render and its updated
    // hook both stay put (renders 2 → 2) while the viewport gains 40
    // rows. The DOM mutation is the only signal that actually fires, so
    // the sensor is a MutationObserver on the viewport — the same
    // childList+subtree+characterData recipe useApproachEnd and
    // HkScrollContainer's content sensor already use for exactly this
    // "the delivered page rendered but nothing re-measured" case.
    //
    // Without this arm the panel that opens on an EMPTY result list
    // measures scrollSize <= clientSize, hides the track, and stays
    // hidden for every later row until the user closes and reopens —
    // the rail silently dead for the whole flight.
    // MUT:M-CONTENT-RESYNC -- dropping this observer leaves the "content
    // grows under an open panel" case red: no update() ever follows the
    // attach, and the engine keeps the track hidden (display:none) that
    // the empty open measured.
    let resultsContentObserver: MutationObserver | null = null;

    function stopResultsContentSensing(): void {
      resultsContentObserver?.disconnect();
      resultsContentObserver = null;
    }

    /** Sense content landing INSIDE the attached viewport. Mutation
     *  callbacks coalesce per microtask, so a batch of rows costs one
     *  resync; the sync's own update() branch absorbs it (no re-attach,
     *  no second listener set). */
    function startResultsContentSensing(viewport: HTMLElement): void {
      if (resultsContentObserver) return;
      resultsContentObserver = new MutationObserver(() => { syncResultsScrollbar(); });
      resultsContentObserver.observe(viewport, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    onBeforeUnmount(detachResultsScrollbar);

    const active = computed(() => props.modelValue !== "");

    function commit(value: string): void {
      if (props.disabled) return;
      if (value !== "" && value.length < Math.max(1, props.minLength)) return;
      if (value === props.modelValue) return;
      emit("update:modelValue", value);
    }

    function onPanelOpen(openNow: boolean): void {
      open.value = openNow;
      if (openNow) {
        draft.value = props.modelValue;
        void nextTick(() => {
          inputWrapRef.value?.querySelector<HTMLInputElement>("input")?.focus();
        });
      } else {
        // The popover tears its content down on close, which kills the
        // input's in-flight debounce — flush the draft here so a
        // just-typed keyword still commits (the dot never disagrees
        // with what the user last saw).
        commit(draft.value);
      }
    }

    return () => {
      const label = props.label ?? t("hikari::search.trigger", "Search");
      return (
        <span ref={anchorRef} class="hk-search-trigger">
          {/* The active-keyword marker rides the generic corner badge —
           * the same green bottom-right dot the filter trigger wears
           * (2026-10-15: was a hand-rolled primary dot, top-right). */}
          <HkCornerBadge dot={active.value} variant="success" placement="bottom-right" offset={1}>
          <HkIconButton
            size={chromeSize.value}
            variant="ghost"
            aria-label={label}
            aria-haspopup="dialog"
            aria-expanded={open.value ? "true" : "false"}
            disabled={props.disabled}
            data-active={active.value || undefined}
            onClick={() => {
              onPanelOpen(!open.value);
            }}
          >
            {{ icon: () => <Search size={16} /> }}
          </HkIconButton>
          </HkCornerBadge>
          <HkPopover
            modelValue={open.value}
            onUpdate:modelValue={(v: boolean) => onPanelOpen(v)}
            anchorRef={anchorRef.value}
            placement={props.placement}
            offset={6}
            sheetOnMobile
            title={label}
          >
            <div class="hk-search-trigger-body" ref={inputWrapRef}>
              {/* The input owns the debounce (its `search` event fires
               * debounced while typing and immediately on Enter) — this
               * panel never builds a second timer beside it. */}
              <HkSearchInput
                modelValue={draft.value}
                placeholder={props.placeholder}
                disabled={props.disabled}
                debounce={props.debounce}
                clearAriaLabel={t("hikari::search.clear", "Clear search")}
                onUpdate:modelValue={(v: string) => {
                  draft.value = v;
                  // Clearing is immediate — a debounced clear feels
                  // broken (the dot lingers after the field empties).
                  if (v === "") commit("");
                }}
                onSearch={(v: string) => commit(v)}
              />
              {slots.results ? (
                <div class="hk-search-trigger-results-host" ref={resultsHostRef}>
                  <div class="hk-search-trigger-results" ref={resultsRef}>
                    {slots.results({
                      draft: draft.value,
                      commit,
                      close: () => onPanelOpen(false),
                    })}
                  </div>
                </div>
              ) : null}
              {isMobile.value && (
                <div class="hk-search-trigger-footer">
                  {/* The sheet's ONE button: confirm = close (commits
                   * already rode the input's debounce). */}
                  <HkButton
                    variant="primary"
                    size="sm"
                    disabled={props.disabled}
                    onClick={() => {
                      onPanelOpen(false);
                    }}
                  >
                    {t("hikari::search.apply", "Apply")}
                  </HkButton>
                </div>
              )}
            </div>
          </HkPopover>
        </span>
      );
    };
  },
});

export default HkSearchTrigger;
