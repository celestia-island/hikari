import {
  computed,
  defineComponent,
  nextTick,
  ref,
  watch,
  type PropType,
} from "vue";

import { ChevronDown, Pencil, Trash2 } from "lucide-vue-next";

import { useBreakpoint } from "../runtime/useBreakpoint";
import HkDraggableList from "./HkDraggableList";
import HkIconButton from "./HkIconButton";
import HkSelectPanel, { type SelectPanelPlacement } from "./HkSelectPanel";
import HkTag, { type TagVariant } from "./HkTag";
import "./HkHeaderPicker.scss";

/** One choice of a header picker. The selection surface is the same
 *  model as a select's; the three extra flags light the STANDARDIZED
 *  per-row affordances (R: 2026-10-15 header-picker direction) — a row
 *  may be renamed, deleted, or (when the whole picker is `reorderable`)
 *  dragged into a new order, so "manage the dynamic set" pages — flash
 *  hubs, office documents, tag rosters — hang their maintenance verbs
 *  on the SAME component instead of one bespoke menu each. */
export interface HkPickerOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** Hidden grip: the row never drags (a pinned default), but the
   *  handle lane stays reserved so the column does not jump. */
  locked?: boolean;
  /** Show the standardized rename action (emits `edit`). */
  editable?: boolean;
  /** Show the standardized delete action (emits `remove`). The picker
   *  itself never confirms — removal is the HOST's decision; this just
   *  makes the affordance uniform. */
  removable?: boolean;
  /** Render the label inside an HkTag: for options whose label IS an
   *  identifier (a mailbox address, a handle, a slug) rather than prose —
   *  the tag chrome separates the value from the affordances beside it. */
  labelTag?: boolean;
  /** A kind badge rendered as an HkTag after the label ("personal" /
   *  "shared", an environment, a tier). The host owns the wording. */
  badge?: string;
  /** Badge tone (defaults to `default`). */
  badgeVariant?: TagVariant;
  /** Section key: options sharing a `group` render under ONE
   *  non-interactive heading (the label comes from the picker's
   *  `groupLabel` resolver). Headings follow the ARRAY order — the
   *  picker never reorders rows — so a group whose rows are not
   *  contiguous gets a heading per run; sort the array on the host side
   *  when the sections must be airtight. Ignored while `reorderable`. */
  group?: string;
}

/**
 * HkHeaderPicker — the header-centre SELECTOR, the button group's
 * sibling facility. Where `HkTabs` (segmented) serves a small closed
 * enum, this serves an OPEN or machine-managed set (hubs, documents,
 * tags): a dropdown-style trigger reading the current choice, and an
 * opened panel that mirrors the bottom-centre pickers symmetrically —
 *
 * - phone: the same bottom sheet they use, sliding up from the bottom
 *   edge (an edge gesture, identical muscle memory);
 * - desktop: a popout anchored at the trigger growing DOWNWARD from
 *   the header band — the mirror of a bottom-pinned picker growing up.
 *
 * The panel is HkSelectPanel (popup-manager, z-bands, scrim/grabber),
 * so the surface behaves like every other dropdown in the family; this
 * component owns the header-band trigger chrome, the keyboard model,
 * and the standardized row verbs (rename / delete / drag-reorder).
 * Removing/renaming emits to the host — this component never mutates
 * the set, never confirms — the host decides the policy, the family
 * keeps the look.
 */
export default defineComponent({
  name: "HkHeaderPicker",
  props: {
    modelValue: { type: String, default: "" },
    options: {
      type: Array as PropType<HkPickerOption[]>,
      default: () => [] as HkPickerOption[],
    },
    /** Placeholder when nothing is selected yet. */
    placeholder: { type: String, default: "" },
    /** Title for the OPENED surface only (sheet header / popout a11y). */
    panelTitle: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
    /** Show drag grips and emit `reorder` (host owns the new order). */
    reorderable: { type: Boolean, default: false },
    /** Desktop-popout side relative to the trigger. The header sits at
     *  the viewport's top, so the popout grows DOWNWARD (bottom-*) —
     *  the mirror of bottom-pinned pickers; auto-flip still rescues a
     *  viewport that cannot fit it. CENTERED on the trigger by default
     *  (2026-10-18 user direction): the header pill mirrors the
     *  footer's platform pill, whose menu pops symmetrically on the
     *  trigger's midpoint — a start-anchored menu reads lopsided off a
     *  narrow pill. Callers with edge-pinned triggers may still pin a
     *  side explicitly. */
    placement: {
      type: String as PropType<SelectPanelPlacement>,
      default: "bottom-center",
    },
    /** Accessible name of the trigger itself. */
    ariaLabel: { type: String, default: undefined },
    /** Heading text for a section: `(group) => label`. `option.group`
     *  is a consumer-defined technical key, so the library has no opinion
     *  on its wording. Omitted — or returning "" — renders the RAW key
     *  and fires a DEV-only alarm (a host that ships untranslated section
     *  captions should hear about it).
     *
     *  Every group RUN renders as a `role="group"` WRAPPER carrying the
     *  resolved label in `aria-label`, with the visible caption inside it
     *  as `aria-hidden` — the HkTemplateField / HkMenuSection precedent,
     *  so screen readers announce the section on entry instead of hearing
     *  a presentational band. Rows without a `group` get no wrapper (they
     *  stay direct children of the panel list) and BREAK the run, so a
     *  group that reappears non-contiguously gets a SECOND wrapper. The
     *  component never reorders rows (hosts sort), so the label marks
     *  where a run STARTS, not where it ends.
     *
     *  IGNORED when `reorderable` is set: the drag order crosses
     *  sections, so the rows render flat (a DEV-only alarm says so).
     *
     *  On the MOBILE SHEET a caption whose text equals `panelTitle` is
     *  hidden by HkSelectPanel's duplicate-title filter (the sheet header
     *  already names the surface). That filter marks ONE element — the
     *  first match — so a second run with the same caption stays visible;
     *  the desktop popout draws no header and keeps every caption. Give
     *  the runs distinct captions if the repetition matters.
     *
     *  Keep a resolver PURE and non-throwing. It runs while the render walk
     *  computes the headings AND from the DEV alarm's computed during
     *  setup, so an exception escapes setup or render exactly as it does
     *  from HkTemplateField's `groupLabel`. */
    groupLabel: { type: Function as PropType<(group: string) => string>, default: undefined },
  },
  emits: {
    "update:modelValue": (_value: string) => true,
    /** A row's standardized rename action was pressed. */
    edit: (_value: string) => true,
    /** A row's standardized delete action was pressed. */
    remove: (_value: string) => true,
    /** Drag-reorder finished (reorderable): host reorders the array. */
    reorder: (_fromIndex: number, _toIndex: number) => true,
  },
  setup(props, { emit }) {
    const isOpen = ref(false);
    const triggerRef = ref<HTMLElement>();
    const panelExpose = ref<{ panelEl: () => HTMLElement | null }>();
    const highlightedIndex = ref(-1);

    // Pointer-hover highlighting only applies to the desktop popout —
    // the mobile sheet rows never had it (spurious tap-highlight).
    const { isMobile } = useBreakpoint();
    const sheetMode = computed(() => isMobile.value);

    const options = computed(() => props.options ?? []);

    /** The chosen option, whose tag flags the trigger mirrors. */
    const selected = computed(() =>
      options.value.find((o) => o.value === props.modelValue),
    );

    const displayLabel = computed(() => {
      if (!props.modelValue) return props.placeholder || "";
      return (
        options.value.find((o) => o.value === props.modelValue)?.label ??
        props.modelValue
      );
    });

    function toggle() {
      if (props.disabled) return;
      isOpen.value = !isOpen.value;
    }

    function select(value: string) {
      emit("update:modelValue", value);
      isOpen.value = false;
    }

    function onEdit(e: MouseEvent, value: string) {
      // The row's verb must not double as a row selection.
      e.stopPropagation();
      emit("edit", value);
    }

    function onRemove(e: MouseEvent, value: string) {
      e.stopPropagation();
      emit("remove", value);
    }

    function onReorder(from: number, to: number) {
      emit("reorder", from, to);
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
        } else {
          highlightedIndex.value =
            (highlightedIndex.value + 1) % options.value.length;
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!isOpen.value) {
          isOpen.value = true;
        } else {
          highlightedIndex.value =
            (highlightedIndex.value - 1 + options.value.length) %
            options.value.length;
        }
      } else if (e.key === "Escape") {
        // Consume ONLY when it closed something — the trigger may sit
        // inside a dialog surface whose own Escape must survive.
        if (isOpen.value) {
          e.preventDefault();
          e.stopPropagation();
        }
        isOpen.value = false;
      }
    }

    function onPopoutKeydown(e: KeyboardEvent) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        highlightedIndex.value =
          (highlightedIndex.value + 1) % options.value.length;
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        highlightedIndex.value =
          (highlightedIndex.value - 1 + options.value.length) %
          options.value.length;
      } else if (e.key === "Enter") {
        e.preventDefault();
        const opt = options.value[highlightedIndex.value];
        if (opt && !opt.disabled) select(opt.value);
      } else if (e.key === "Escape") {
        e.preventDefault();
        isOpen.value = false;
      }
    }

    function scrollToHighlighted() {
      const root = panelExpose.value?.panelEl();
      const el = root?.querySelector(`[data-select-index="${highlightedIndex.value}"]`);
      el?.scrollIntoView({ block: "nearest" });
    }

    /** The section key a row actually belongs to, or `undefined` when the
     *  row is ungrouped. A BLANK key (`""` / whitespace) is ungrouped:
     *  it would otherwise paint a padding-only caption with no text, and
     *  a blank key is a host bug rather than a section. A padded key is
     *  TRIMMED here (and only here), so `" personal "` and `"personal"`
     *  are one section and the resolver sees the trimmed form. */
    function groupOf(opt: HkPickerOption): string | undefined {
      const key = opt.group;
      if (typeof key !== "string") return undefined;
      const trimmed = key.trim();
      return trimmed === "" ? undefined : trimmed;
    }

    /** Heading text for one section key. PURE on purpose: the walk calls
     *  it per heading per re-render, so the DEV alarm lives in the hoisted
     *  watcher below instead of in here (an in-resolver warn fired once
     *  per heading per render — a storm on every hover). The raw key is
     *  still the fallback text: a consumer-defined technical key reads
     *  better than a nameless band, and production stays silent. A label
     *  that is only WHITESPACE is no label — it falls back like "". */
    function resolveGroupLabel(group: string): string {
      const label = props.groupLabel?.(group)?.trim();
      return label ? label : group;
    }

    /** Group keys the resolver leaves UNLABELED, deduped in first-seen
     *  order — the input to the two hoisted DEV alarms. Kept as one
     *  computed so the walk never warns and the alarms fire on CHANGE
     *  rather than on render. */
    const groupKeys = computed(() => {
      const seen = new Set<string>();
      const keys: string[] = [];
      for (const opt of options.value) {
        const key = groupOf(opt);
        if (key !== undefined && !seen.has(key)) {
          seen.add(key);
          keys.push(key);
        }
      }
      return keys;
    });

    /** Keys the heading falls back for (no resolver, or it returned "" or
     *  only whitespace). Same predicate as `resolveGroupLabel`, so the
     *  alarm and the rendered caption cannot disagree. */
    const unlabeledGroups = computed(() =>
      groupKeys.value.filter((key) => !props.groupLabel?.(key)?.trim()),
    );

    /** `value`s of options whose `group` is blank — ungrouped by
     *  `groupOf`, but the host clearly meant to group them, so say so
     *  instead of silently dropping the caption. Collapsed to ONE string
     *  so the watcher fires on CONTENT, not on array identity: `options`
     *  recomputes to a fresh array on identical content, and watching the
     *  array itself re-alarmed on every parent re-render.
     *
     *  The signature is <count>:<values joined by NUL> — the COUNT keeps
     *  "no blanks" apart from "one blank whose value is ", which
     *  joins to the empty string and which a bare == "" guard read as
     *  "no blanks", silently swallowing the alarm. */
    const blankGroupedValues = () =>
      options.value
        .filter((opt) => opt.group !== undefined && groupOf(opt) === undefined)
        .map((opt) => opt.value);
    const blankGroupedSignature = computed(() => {
      const values = blankGroupedValues();
      return `${values.length}:${values.join("\u0000")}`;
    });

    if (import.meta.env.DEV) {
      watch(
        () => unlabeledGroups.value.join("\u0000"),
        () => {
          const keys = unlabeledGroups.value;
          if (keys.length === 0) return;
          // eslint-disable-next-line no-console -- dev-only i18n alarm
          console.warn(
            "[HkHeaderPicker] groupLabel is missing or returned an empty string — the raw group key is rendered as the section heading:",
            keys.join(", "),
          );
        },
        { immediate: true },
      );
      watch(
        () => blankGroupedSignature.value,
        () => {
          const values = blankGroupedValues();
          if (values.length === 0) return;
          // eslint-disable-next-line no-console -- dev-only blank-key alarm
          console.warn(
            "[HkHeaderPicker] option.group is blank — those rows render WITHOUT a section heading; drop the key or give it a name:",
            values.join(", "),
          );
        },
        { immediate: true },
      );
    }

    /** Reorderable + grouped is a contradiction the component cannot
     *  resolve on its own: the drag order crosses sections, so the rows
     *  render FLAT and the sections vanish. Said out loud in DEV rather
     *  than silently dropping the host's captions. */
    const groupsIgnored = computed(
      () => props.reorderable && groupKeys.value.length > 0,
    );
    if (import.meta.env.DEV) {
      watch(
        groupsIgnored,
        (ignored) => {
          if (!ignored) return;
          // eslint-disable-next-line no-console -- dev-only groups alarm
          console.warn(
            "[HkHeaderPicker] reorderable ignores option.group — the flattened drag order cannot keep sections apart; drop one of the two.",
          );
        },
        { immediate: true },
      );
    }

    watch(isOpen, (open) => {
      if (open) {
        const idx = options.value.findIndex((o) => o.value === props.modelValue);
        highlightedIndex.value = idx;
        nextTick(() => scrollToHighlighted());
      } else {
        highlightedIndex.value = -1;
      }
    });

    watch(highlightedIndex, () => scrollToHighlighted());

    /** One standardized row: label + the affordances its flags light.
     *  Selecting the row picks it; the verb buttons stop propagation so
     *  a rename/delete never doubles as a selection. */
    const renderRow = (opt: HkPickerOption, i: number) => (
      <div
        key={opt.value}
        class="hk-select-option hk-header-picker-option"
        data-highlighted={highlightedIndex.value === i || undefined}
        data-select-index={i}
        data-checked={opt.value === props.modelValue || undefined}
        data-disabled={opt.disabled || undefined}
        onClick={() => {
          if (!opt.disabled) select(opt.value);
        }}
        {...(isOpen.value && !sheetMode.value
          ? { onPointerenter: () => { highlightedIndex.value = i; } }
          : {})}
      >
        {/* Label and badge travel together on the leading edge; the
         *  action lane keeps the trailing edge (the row's space-between
         *  would otherwise park a bare badge in the middle). */}
        <span class="hk-header-picker-option-group">
          <span class="hk-header-picker-option-label">
            {opt.labelTag ? <HkTag size="sm">{opt.label}</HkTag> : opt.label}
          </span>
          {opt.badge ? (
            <HkTag size="sm" variant={opt.badgeVariant ?? "default"}>
              {opt.badge}
            </HkTag>
          ) : null}
        </span>
        <span class="hk-header-picker-option-actions">
          {opt.editable && (
            <HkIconButton
              variant="ghost"
              size={24}
              aria-label="Rename"
              onClick={(e: MouseEvent) => onEdit(e, opt.value)}
            >
              {{
                icon: () => <Pencil size={14} />,
              }}
            </HkIconButton>
          )}
          {opt.removable && (
            <HkIconButton
              variant="ghost"
              size={24}
              aria-label="Delete"
              onClick={(e: MouseEvent) => onRemove(e, opt.value)}
            >
              {{
                icon: () => <Trash2 size={14} />,
              }}
            </HkIconButton>
          )}
        </span>
      </div>
    );

    const renderRows = () => {
      if (props.reorderable) {
        return (
          <HkDraggableList
            items={options.value.map((o) => ({ ...o, key: o.value }))}
            lockedKeys={options.value.filter((o) => o.locked).map((o) => o.value)}
            onReorder={onReorder}
          >
            {{
              item: ({ item, index }: { item: HkPickerOption; index: number }) =>
                renderRow(options.value[index] ?? item, index),
            }}
          </HkDraggableList>
        );
      }
      // Grouped rows: one `role="group"` WRAPPER per group RUN, carrying
      // the section name in `aria-label`, with the visible caption inside
      // it as `aria-hidden`. That is the family's a11y precedent
      // (HkTemplateField / HkMenuSection): a bare presentational caption
      // band is announced by nobody, while a labelled group is announced
      // on entry. Ungrouped rows stay DIRECT children of the panel list.
      //
      // Row indexing is untouched by the wrapper: `data-select-index` is
      // still the option's index in `options`, and the highlight scan,
      // the keyboard model and `scrollIntoView` all query by DESCENDANT
      // selector, so they see wrapped rows exactly as they saw them bare.
      // A run that starts again further down gets its OWN wrapper: the
      // picker never reorders rows (hosts sort).
      const out: ReturnType<typeof renderRow>[] = [];
      // Monotonic run counter feeding the NUMERIC wrapper key. Numbers and
      // strings can never be `===` in Vue's key diff, so no host option
      // value can collide with a run — and the counter cannot repeat.
      let runSeq = 0;
      let run: { label: string; group: string; rows: ReturnType<typeof renderRow>[] } | null =
        null;
      const flushRun = () => {
        if (!run) return;
        out.push(
          <div
            // NUMERIC key on purpose: rows are keyed by `opt.value`, a
            // STRING, and Vue's Key is `string | number | symbol` — a
            // number can never `===` a host value, which a
            // `group-<i>-<group>` string could (an option literally named
            // "group-0-personal" merged with the caption vnode).
            key={-(++runSeq)}
            class="hk-picker-group-run"
            role="group"
            aria-label={run.label}
          >
            <div class="hk-picker-group-heading" aria-hidden="true" data-group={run.group}>
              {run.label}
            </div>
            {run.rows}
          </div>,
        );
        run = null;
      };
      options.value.forEach((opt, i) => {
        const group = groupOf(opt);
        const row = renderRow(opt, i);
        // Reset on an UNGROUPED row: a blank/absent key BREAKS the run, so
        // [personal, loose, personal] draws two runs, not one.
        if (group === undefined) {
          flushRun();
          out.push(row);
          return;
        }
        if (!run || run.group !== group) {
          flushRun();
          run = { label: resolveGroupLabel(group), group, rows: [] };
        }
        run.rows.push(row);
      });
      flushRun();
      return out;
    };

    return () => (
      <div class="hk-header-picker">
        <button
          ref={triggerRef}
          type="button"
          class="hk-select-trigger hk-header-picker-trigger"
          data-state={isOpen.value ? "open" : "closed"}
          data-disabled={props.disabled || undefined}
          disabled={props.disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen.value}
          aria-label={props.ariaLabel ?? props.panelTitle}
          onClick={toggle}
          onKeydown={onTriggerKeydown}
        >
          <span class="hk-select-value">
            {selected.value?.labelTag && displayLabel.value ? (
              <HkTag size="sm">{displayLabel.value}</HkTag>
            ) : (
              displayLabel.value || props.placeholder
            )}
            {selected.value?.badge ? (
              <HkTag size="sm" variant={selected.value.badgeVariant ?? "default"}>
                {selected.value.badge}
              </HkTag>
            ) : null}
          </span>
          <ChevronDown size={16} class="hk-select-arrow" />
        </button>
        <HkSelectPanel
          ref={panelExpose}
          open={isOpen.value}
          onUpdate:open={(v: boolean) => { isOpen.value = v; }}
          anchorRef={triggerRef.value ?? null}
          title={props.panelTitle ?? ""}
          placement={props.placement}
          offset={4}
          // The popout hugs its rows (not the trigger's width): the
          // header pill is narrow, and the mirror-of-the-footer look
          // means a compact centered menu, not a stretched field panel.
          matchAnchorWidth={false}
          sheetOnMobile
          onKeydown={onPopoutKeydown}
        >
          {renderRows()}
        </HkSelectPanel>
      </div>
    );
  },
});
