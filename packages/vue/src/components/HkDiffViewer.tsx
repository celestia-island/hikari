import { computed, defineComponent, onMounted, ref, watch, type PropType, type VNode } from "vue";
import { AlertTriangle, ChevronDown, ChevronRight, UnfoldVertical } from "lucide-vue-next";
import HkSpinner from "./HkSpinner";
import { useI18n } from "../i18n/context";
import { highlight, useHighlight } from "../composables/useHighlight";
import { computeGaps, parseUnifiedDiff, type DiffLine, type UnchangedGap } from "./diffParse";
import type { OverlayScrollMapSegment } from "../composables/useOverlayScrollbar";
import "./HkDiffViewer.scss";

/**
 * HkDiffViewer — unified-diff rendering as grouped, collapsible hunks.
 *
 * Born from the shittim-chest node-insight modal (2026-10-12 user
 * direction): the previous renderer was a flat <pre> with tinted lines —
 * no grouping, no way to see the unchanged neighbourhood of a change.
 * This component parses the diff into hunks (the groups), renders every
 * hunk as a collapsible card, and collapses the UNCHANGED regions
 * between hunks into expander rows.
 *
 * Unchanged content is not part of a diff, so expansion is asynchronous:
 * pass `loadContext(start, count)` (1-based, new-side numbering) and the
 * component fetches the hidden lines on demand — over whatever transport
 * the host app rides (chest: a WS RPC that the server relays into the
 * container). Without `loadContext` the expander rows render as static
 * dividers. Failures render inline and the next click retries.
 *
 * Line highlighting reuses the lazy highlight.js infrastructure
 * (useHighlight): grammars load on demand and rows re-color once the
 * grammar lands, exactly like the markdown code blocks.
 */

/**
 * Line-highlight memo.
 *
 * A diff pane re-renders on every fold toggle, every revealed context
 * batch and every scroll-map emission, and each pass used to run the wasm
 * pest parser once per VISIBLE row — so collapsing and re-expanding one
 * hunk re-highlighted the same bytes three times, and a long file paid for
 * its whole window on every interaction. A row's html is a pure function of
 * (language, text) and rows come straight out of the immutable parsed diff,
 * so the result is computed once per pair and reused for the lifetime of
 * the page (bounded, and keyed by language so two panes on different
 * languages never share an entry).
 *
 * Invalidation: `highlight()` falls back to escaped text until the wasm
 * module lands, and the module bumps a reactive version when it does — the
 * epoch below drops every pre-load entry so the colored html is recomputed
 * exactly once instead of the plaintext being served forever.
 */
const HIGHLIGHT_MEMO_LIMIT = 4000;
const highlightMemo = new Map<string, string>();
let highlightMemoEpoch = -1;

function memoHighlight(text: string, lang: string, epoch: number): string {
  if (epoch !== highlightMemoEpoch) {
    highlightMemoEpoch = epoch;
    highlightMemo.clear();
  }
  const key = `${lang}\u0000${text}`;
  const hit = highlightMemo.get(key);
  if (hit !== undefined) return hit;
  const html = highlight(text, lang);
  // Drop the whole batch rather than track an LRU: the memo is shared
  // module-level across panes, so an overflow clears every pane's entries
  // (bounded, not locality-preserving) and the next pass refills it.
  if (highlightMemo.size >= HIGHLIGHT_MEMO_LIMIT) highlightMemo.clear();
  highlightMemo.set(key, html);
  return html;
}

interface GapState {
  /** Lines already revealed. */
  revealed: number;
  loading: boolean;
  failed: boolean;
  /** Fetched context lines, keyed by new-side line number. */
  lines: Map<number, string>;
}

/**
 * One consumer-supplied line annotation. The viewer knows a COUNT and a
 * TONE and nothing else — what an annotation means (a review thread, a
 * checklist item, a bot finding) stays the consumer's business.
 */
export interface DiffAnnotation {
  /** Annotations on this line; 1 renders as a dot, 2+ as the number. */
  count: number;
  /** `info` (default) is a neutral marker; `attention` marks a line that still needs action. */
  tone?: "info" | "attention";
}

/** Payload of the `line-click` emit: which numbering space, which line. */
export interface DiffLineClick {
  side: "new" | "old";
  line: number;
}

export default defineComponent({
  name: "HkDiffViewer",
  props: {
    /** Unified-diff text (file headers allowed; they are skipped). */
    diff: { type: String, required: true },
    /** highlight.js language id for line highlighting (e.g. "rust"). */
    language: { type: String, default: "" },
    /**
     * Current (new-side) total line count. Enables the trailing collapsed
     * region after the last hunk; omit when unknown.
     */
    totalLines: { type: Number, default: null },
    /** Lines revealed per expand click. */
    contextChunk: { type: Number, default: 40 },
    /**
     * Async fetcher for unchanged lines: `(start, count) => lines | null`,
     * 1-based new-side numbering. Null/throw = failure (inline + retry).
     */
    loadContext: { type: Function, default: null },
    /**
     * Per-line annotation badges keyed by numbering space and line —
     * `new:<line>` / `old:<line>`, the two spaces the gutter already
     * renders — so a consumer can mark the lines that carry a discussion
     * without the viewer knowing what a discussion is. A line with N
     * annotations shows a badge beside THAT side's number (1 = a dot, 2+ =
     * the number; `tone` only picks a colour), and the row carries
     * `data-annotated="new|old|both"`. A line the current fold does not
     * render shows no badge and reappears when its context expands — rows
     * render from the current segment list, so nothing is tracked here.
     *
     * Why a keyed data prop and not a per-line render slot: a slot would
     * make every consumer re-implement the badge and tie the viewer's row
     * count and VDOM shape to whatever the consumer renders; the keyed prop
     * keeps the rows stable and the badge semantics in one place.
     */
    annotations: {
      type: Object as PropType<Record<string, DiffAnnotation> | null>,
      default: null,
    },
  },
  emits: {
    /**
     * The fold-aware scroll map (see `OverlayScrollMapSegment`): document
     * units are NEW-SIDE file lines (deleted rows carry none — they do
     * not exist in the current file), dom units are MEASURED PIXELS of
     * the rows that render (row-count fallback where nothing lays out; a
     * hunk heading is chrome and carries no document extent). The total
     * is FOLD-INVARIANT — expanding a region moves its extent from the
     * divider's rung onto real rows without changing the document — so
     * the scrollbar stays a map of the WHOLE file whatever is folded.
     * Bind it to a HkScrollContainer's `mapSegments`.
     */
    "scroll-map": null as OverlayScrollMapSegment[] | null,
    /**
    * An annotation badge was activated — badges only: a plain row emits
    * nothing (a consumer wanting row clicks composes that later).
    */
    "line-click"(payload: DiffLineClick) {
      return (payload.side === "new" || payload.side === "old") && Number.isInteger(payload.line);
    },
  },
  setup(props, { emit }) {
    const host = ref<HTMLElement | null>(null);
    const { t } = useI18n();
    // Reading this inside the render effect keeps the rows subscribed to the
    // wasm load: when the module lands the epoch changes, the memo drops its
    // plaintext entries and every row re-colors in the same pass.
    const { version: highlightEpoch } = useHighlight();

    const parsed = computed(() => parseUnifiedDiff(props.diff));
    const gaps = computed(() => computeGaps(parsed.value, props.totalLines ?? null));
    /**
     * The annotation lookup, built once per `annotations` change so no row
     * ever re-scans the consumer's record; rows consult it by
     * `<side>:<line>` for the numbers they actually render.
     */
    const annotationMap = computed(() => {
      const map = new Map<string, DiffAnnotation>();
      const source = props.annotations;
      if (source) {
        for (const [key, annotation] of Object.entries(source)) map.set(key, annotation);
      }
      return map;
    });
    const collapsedHunks = ref<Set<number>>(new Set());

    /**
     * Measured pixel heights of the three row kinds, so the map's dom
     * side can be honest in px instead of row counts — a hunk heading is
     * ~1.7 lines tall and a divider ~1.35, and count-units drift the
     * rung boundaries one to two rows off the real geometry (R1's pin
     * plateau sat 17px past the divider). Zero = not measured yet
     * (no-layout environments), and the map falls back to counts.
     */
    const rowKinds = ref({ line: 0, head: 0, gap: 0 });

    function measureRowKinds() {
      const root = host.value;
      if (!root) return;
      const line = root.querySelector<HTMLElement>(".hk-diff-viewer__line");
      const head = root.querySelector<HTMLElement>(".hk-diff-viewer__hunk-head");
      const gap = root.querySelector<HTMLElement>(".hk-diff-viewer__gap");
      const next = {
        line: line?.offsetHeight ?? 0,
        head: head?.offsetHeight ?? 0,
        gap: gap?.offsetHeight ?? 0,
      };
      // Write only on a real change: `rowKinds` feeds the scrollMap
      // computed, and this runs from a watcher on that computed — an
      // unconditional assign (a fresh object with equal values) would
      // re-trigger it and recurse forever.
      const prev = rowKinds.value;
      if (
        next.line !== prev.line || next.head !== prev.head || next.gap !== prev.gap
      ) {
        rowKinds.value = next;
      }
    }

    /** The fold-aware scroll map, in RENDER order (mirrors the tree the
     *  render function interleaves below, rung for rung). */
    const scrollMap = computed<OverlayScrollMapSegment[]>(() => {
      const segs: OverlayScrollMapSegment[] = [];
      const mapOfGap = (gap: UnchangedGap) => {
        const st = gapStates.value.get(gap.start);
        const revealed = st?.revealed ?? 0;
        const remaining = Math.max(gap.count - revealed, 0);
        // Dom side counts the rows that actually RENDER (the same window
        // walk the render does): a host answering an empty batch marks
        // the gap done with zero rows shown, and the map must not claim
        // dom extent for them — the DOCUMENT side keeps the lines.
        const first =
          gap.anchor === "end" ? gap.start + gap.count - revealed : gap.start;
        let rendered = 0;
        for (let no = first; no < first + revealed; no += 1) {
          if (st?.lines.has(no)) rendered += 1;
        }
        const px = rowKinds.value.line > 0 ? rowKinds.value.line : 1;
        const dividerPx =
          rowKinds.value.gap > 0 ? rowKinds.value.gap : rowKinds.value.line > 0 ? rowKinds.value.line : 1;
        const revealedRung = { dom: rendered * px, map: revealed };
        const dividerRung = { dom: remaining > 0 ? dividerPx : 0, map: remaining };
        // Mirror renderGap's order: anchor=end puts the divider ABOVE the
        // revealed rows, anchor=start below them.
        if (gap.anchor === "end") segs.push(dividerRung, revealedRung);
        else segs.push(revealedRung, dividerRung);
      };
      const mapOfHunk = (idx: number) => {
        const hunk = parsed.value.hunks[idx];
        const linePx = rowKinds.value.line > 0 ? rowKinds.value.line : 1;
        const headPx = rowKinds.value.head > 0 ? rowKinds.value.head : 1;
        // The heading is chrome: it occupies a row and no document line.
        segs.push({ dom: headPx, map: 0 });
        const live = hunk.lines.filter((l) => l.kind !== "del").length;
        if (collapsedHunks.value.has(idx)) {
          // Body hidden: the whole new-side extent rides the heading rung.
          segs.push({ dom: 0, map: live });
        } else {
          for (const line of hunk.lines) {
            // Deleted rows render but exist only in the old file.
            segs.push({ dom: linePx, map: line.kind === "del" ? 0 : 1 });
          }
        }
      };
      const gapsByHunk = new Map<number, UnchangedGap>();
      for (const gap of gaps.value) gapsByHunk.set(gap.beforeHunk, gap);
      for (let i = 0; i < parsed.value.hunks.length; i += 1) {
        const gap = gapsByHunk.get(i);
        if (gap) mapOfGap(gap);
        mapOfHunk(i);
      }
      const trailing = gapsByHunk.get(parsed.value.hunks.length);
      if (trailing) mapOfGap(trailing);
      return segs;
    });

    /** Gap states keyed by the gap's new-side start line (stable identity). */
    const gapStates = ref<Map<number, GapState>>(new Map());

    // Emit on every fold change (and once up front) — the consumer feeds
    // it straight into its HkScrollContainer's `mapSegments`. Declared
    // AFTER gapStates: the immediate evaluation reads it, and a watch
    // above the declaration would hit the temporal dead zone.
    watch(scrollMap, (segs) => emit("scroll-map", segs), { immediate: true, flush: "post" });
    // Re-measure after the DOM catches up (mount + every fold change:
    // a first-ever divider/heading may have appeared).
    onMounted(() => measureRowKinds());
    watch([() => props.diff, () => props.totalLines, scrollMap], () => {
      measureRowKinds();
    }, { flush: "post" });

    // A fresh diff invalidates every cached context line and fold state.
    watch(
      () => [props.diff, props.totalLines],
      () => {
        collapsedHunks.value = new Set();
        gapStates.value = new Map();
      },
    );

    function gapState(gap: UnchangedGap): GapState {
      let st = gapStates.value.get(gap.start);
      if (!st) {
        st = { revealed: 0, loading: false, failed: false, lines: new Map() };
        gapStates.value.set(gap.start, st);
      }
      return st;
    }

    function toggleHunk(idx: number) {
      const next = new Set(collapsedHunks.value);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      collapsedHunks.value = next;
    }

    async function expandGap(gap: UnchangedGap) {
      const load = props.loadContext as
        | ((start: number, count: number) => Promise<string[] | null>)
        | null;
      if (!load) return;
      const st = gapState(gap);
      if (st.loading) return;
      const remaining = gap.count - st.revealed;
      if (remaining <= 0) return;
      const take = Math.min(Math.max(1, props.contextChunk), remaining);
      // Anchor policy: the leading gap reveals bottom-up (lines nearest
      // the first hunk first); every later gap reveals top-down.
      const fetchStart =
        gap.anchor === "end" ? gap.start + remaining - take : gap.start + st.revealed;
      st.loading = true;
      st.failed = false;
      try {
        const lines = await load(fetchStart, take);
        // The diff may have changed mid-flight; this gap state is then
        // already discarded and writing into it is harmless.
        if (!lines) {
          st.failed = true;
          return;
        }
        // A host may answer a SHORT window (clipped at EOF). For
        // anchor="end" the render window is bottom-anchored, so the
        // arrived lines must bottom-align too — treating them as the
        // lines nearest the hunk (R1 finding: top-aligning them here
        // permanently hides the lines closest to the first hunk).
        const firstLine =
          gap.anchor === "end" ? fetchStart + (take - lines.length) : fetchStart;
        lines.forEach((text, i) => st.lines.set(firstLine + i, text));
        st.revealed += lines.length;
        if (lines.length === 0) st.revealed = gap.count; // nothing there — done
      } catch {
        st.failed = true;
      } finally {
        st.loading = false;
      }
    }

    /** The gutter badge for one side's annotated line: a real button, so the
     *  click is a real activation and a keyboard user can reach it. The
     *  count is the label; the body shows a digit only from 2 up. */
    function renderBadge(side: "old" | "new", line: number, annotation: DiffAnnotation) {
      const label = (
        side === "new"
          ? t("hikari::diff.annotationsNew", "Annotations on new-side line {line}: {count}")
          : t("hikari::diff.annotationsOld", "Annotations on old-side line {line}: {count}")
      )
        .replace("{line}", String(line))
        .replace("{count}", String(annotation.count));
      return (
        <button
          type="button"
          class="hk-diff-viewer__anno"
          data-side={side}
          data-tone={annotation.tone ?? "info"}
          aria-label={label}
          onClick={() => emit("line-click", { side, line })}
        >
          {annotation.count > 1 ? String(annotation.count) : ""}
        </button>
      );
    }

    /**
     * One gutter cell: the number, plus the badge when the consumer marked
     * this line on this side. A single child expression on purpose — an
     * un-annotated cell is the bare text node master always rendered (no
     * conditional placeholder), and an annotated one is the pair.
     */
    function numberCell(
      side: "old" | "new",
      no: number | null,
      annotation: DiffAnnotation | undefined,
    ): string | number | Array<string | number | VNode> {
      if (no === null || !annotation) return no ?? "";
      return [no, renderBadge(side, no, annotation)];
    }

    function renderLine(line: DiffLine, key: string) {
      const sign = line.kind === "add" ? "+" : line.kind === "del" ? "−" : "";
      // Memoized: a fold toggle re-renders the row, it does not re-parse it.
      const html = props.language
        ? memoHighlight(line.text, props.language, highlightEpoch.value)
        : null;
      // Only a side that renders a number can carry that side's badge (an
      // addition has no old number, a deletion no new one).
      const oldAnnotation =
        line.oldNo !== null ? annotationMap.value.get(`old:${line.oldNo}`) : undefined;
      const newAnnotation =
        line.newNo !== null ? annotationMap.value.get(`new:${line.newNo}`) : undefined;
      const annotated =
        oldAnnotation && newAnnotation
          ? "both"
          : oldAnnotation
            ? "old"
            : newAnnotation
              ? "new"
              : undefined;
      return (
        <div class="hk-diff-viewer__line" data-kind={line.kind} data-annotated={annotated} key={key}>
          <span class="hk-diff-viewer__no">{numberCell("old", line.oldNo, oldAnnotation)}</span>
          <span class="hk-diff-viewer__no">{numberCell("new", line.newNo, newAnnotation)}</span>
          <span class="hk-diff-viewer__sign">{sign}</span>
          {html !== null ? (
            <span class="hk-diff-viewer__code" v-html={html} />
          ) : (
            <span class="hk-diff-viewer__code">{line.text}</span>
          )}
        </div>
      );
    }

    function renderContextLine(newNo: number, text: string, gap: UnchangedGap, key: string) {
      return renderLine(
        { kind: "context", oldNo: newNo - gap.shift, newNo, text },
        key,
      );
    }

    function renderGap(gap: UnchangedGap) {
      const st = gapState(gap);
      const remaining = gap.count - st.revealed;
      const rows = [];

      // Revealed context lines, in file order.
      const revealedRows = [];
      const first =
        gap.anchor === "end" ? gap.start + gap.count - st.revealed : gap.start;
      for (let no = first; no < first + st.revealed; no++) {
        const text = st.lines.get(no);
        if (text !== undefined) {
          revealedRows.push(renderContextLine(no, text, gap, `g${gap.start}:${no}`));
        }
      }

      const interactive = !!props.loadContext && remaining > 0;
      const label = st.failed
        ? t("hikari::diff.loadFailed", "Load failed, click to retry")
        : t("hikari::diff.unchangedLines", "{count} unchanged lines").replace(
            "{count}",
            String(remaining),
          );
      const divider = interactive ? (
        <button
          type="button"
          key={`gap-${gap.start}`}
          class="hk-diff-viewer__gap"
          data-state={st.loading ? "loading" : st.failed ? "failed" : "idle"}
          disabled={st.loading}
          onClick={() => void expandGap(gap)}
        >
          {st.loading ? (
            <HkSpinner size="xs" />
          ) : st.failed ? (
            <AlertTriangle size={13} />
          ) : (
            <UnfoldVertical size={13} />
          )}
          <span class="hk-diff-viewer__gap-label">{label}</span>
        </button>
      ) : remaining > 0 ? (
        <div class="hk-diff-viewer__gap" data-state="static" key={`gap-${gap.start}`}>
          <UnfoldVertical size={13} />
          <span class="hk-diff-viewer__gap-label">{label}</span>
        </div>
      ) : null;

      // anchor=end: the remaining (button) part sits above the revealed
      // lines; anchor=start: revealed lines first.
      if (gap.anchor === "end") rows.push(divider, ...revealedRows);
      else rows.push(...revealedRows, divider);
      return rows;
    }

    function renderHunk(idx: number) {
      const hunk = parsed.value.hunks[idx];
      const collapsed = collapsedHunks.value.has(idx);
      const adds = hunk.lines.filter((l) => l.kind === "add").length;
      const dels = hunk.lines.filter((l) => l.kind === "del").length;
      // The section heading after the second @@ (e.g. the enclosing fn).
      const section = hunk.header.replace(/^@@\s+.*?@@\s*/, "");
      return (
        <div class="hk-diff-viewer__hunk" key={`h${idx}`}>
          <button
            type="button"
            class="hk-diff-viewer__hunk-head"
            aria-expanded={!collapsed}
            onClick={() => toggleHunk(idx)}
          >
            {collapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
            <span class="hk-diff-viewer__hunk-range">{hunk.header.match(/^@@\s+.*?@@/)?.[0] ?? "@@"}</span>
            {section && <span class="hk-diff-viewer__hunk-section">{section}</span>}
            <span class="hk-diff-viewer__hunk-stats">
              {adds > 0 && <em data-kind="add">+{adds}</em>}
              {dels > 0 && <em data-kind="del">−{dels}</em>}
            </span>
          </button>
          {!collapsed && (
            <div class="hk-diff-viewer__hunk-body">
              {hunk.lines.map((line, li) => renderLine(line, `h${idx}:${li}`))}
            </div>
          )}
        </div>
      );
    }

    return () => {
      const { hunks } = parsed.value;
      if (hunks.length === 0) {
        // Unparseable input: degrade to the honest raw text rather than
        // rendering nothing.
        return (
          <div class="hk-diff-viewer">
            <pre class="hk-diff-viewer__raw">{props.diff}</pre>
          </div>
        );
      }
      // Interleave: gaps are tagged with the hunk they precede
      // (beforeHunk === hunks.length marks the trailing gap).
      const gapsByHunk = new Map<number, UnchangedGap>();
      for (const gap of gaps.value) gapsByHunk.set(gap.beforeHunk, gap);
      const blocks = [];
      for (let i = 0; i < hunks.length; i++) {
        const gap = gapsByHunk.get(i);
        if (gap) blocks.push(renderGap(gap));
        blocks.push(renderHunk(i));
      }
      const trailing = gapsByHunk.get(hunks.length);
      if (trailing) blocks.push(renderGap(trailing));
      return (
        <div class="hk-diff-viewer" ref={host}>
          <div class="hk-diff-viewer__body">{blocks}</div>
        </div>
      );
    };
  },
});
