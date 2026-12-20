import { defineComponent, type PropType, type VNode } from "vue";
import { ChevronLeft, ChevronRight } from "lucide-vue-next";

import { useI18n } from "../i18n/context";
import "./HkPagination.scss";

/**
 * HkPagination — the numbered page bar: prev/next arrows, the collapsed
 * page run (first page, a window around the current one, the last page,
 * an ellipsis wherever pages were folded), and the optional total
 * read-out and size selector.
 *
 * The component is CONTROLLED and stateless: `page` comes in, every
 * request goes out through `update:page` / `change` verbatim — no
 * clamping, no local copy of the page. The host owns the value; a host
 * that ignores a request keeps its page. Buttons are the existing
 * Button family's DOM vocabulary sized through this sheet.
 *
 * ```tsx
 * <HkPagination page={page.value} pageCount={12} onChange={(p: number) => (page.value = p)} />
 * ```
 */

/** One entry of the collapsed page run: a page button or an ellipsis mark. */
export interface PageMark {
  kind: "page" | "ellipsis-left" | "ellipsis-right";
  page: number;
}

/**
 * The collapsed page run — first page, the window around the current one
 * (`siblings` pages on each side), the last page, and an ellipsis wherever
 * a run of unlisted pages was folded. Page 1 is never folded away (the
 * window already reaches it when it is within `siblings + 1` of the
 * current page), and the same holds for the last page. A degenerate
 * `pageCount` (`<= 1`) renders the single first-page button with no
 * ellipsis. The anchors always carry the edges; the window never
 * duplicates them.
 */
export function paginationPageMarks(
  page: number,
  pageCount: number,
  siblings: number,
): PageMark[] {
  const count = Math.max(1, pageCount);
  const first = Math.max(1, page - siblings);
  const last = Math.min(count, page + siblings);
  const collapseLeft = first > 2;
  const collapseRight = last < count - 1;
  const marks: PageMark[] = [{ kind: "page", page: 1 }];
  if (collapseLeft) marks.push({ kind: "ellipsis-left", page: 1 });
  for (let p = first; p <= last; p += 1) {
    // The anchors carry the edges: a window page that IS an edge is the
    // anchor itself, and rendering both would duplicate the square.
    if (p === 1 || p === count) continue;
    marks.push({ kind: "page", page: p });
  }
  if (collapseRight) marks.push({ kind: "ellipsis-right", page: count });
  if (count > 1) marks.push({ kind: "page", page: count });
  return marks;
}

/** The sizer options (the legacy crate default list). */
export const PAGINATION_SIZER_OPTIONS: readonly number[] = [10, 20, 50, 100];

/** The size the sizer displays when the caller passes none. */
export const PAGINATION_DEFAULT_PAGE_SIZE = 10;

/**
 * The sizer's option list: the default four, plus the host's own size
 * when it runs something the list does not carry (sorted, so the current
 * size reads in order).
 */
export function paginationSizerOptions(pageSize: number): number[] {
  return PAGINATION_SIZER_OPTIONS.includes(pageSize)
    ? [...PAGINATION_SIZER_OPTIONS]
    : [pageSize, ...PAGINATION_SIZER_OPTIONS].sort((a, b) => a - b);
}

/** The read-out's first delivered item (1-based), clamped at the total. */
export function paginationTotalStart(page: number, total: number, pageSize: number): number {
  return Math.min((page - 1) * pageSize + 1, total);
}

/** The read-out's last delivered item, clamped at the total. */
export function paginationTotalEnd(page: number, total: number, pageSize: number): number {
  return Math.min(page * pageSize, total);
}

export default defineComponent({
  name: "HkPagination",
  props: {
    /** The current page (1-based). The host owns it; nothing here stores one. */
    page: { type: Number, required: true },
    /** How many pages exist (the host's own division; never derived here). */
    pageCount: { type: Number, required: true },
    /** Full item count (renders the total read-out with `showTotal`). */
    total: { type: Number, default: undefined },
    /** Items per page (sizes the sizer and the total read-out). */
    pageSize: { type: Number, default: undefined },
    /** Refuses every control on the bar. */
    disabled: { type: Boolean, default: false },
    /** Size rung (`hk-pagination-{size}`). */
    size: { type: String as PropType<"sm" | "md" | "lg">, default: "md" },
    /** Render the "start–end of total" read-out (needs `total` + `pageSize`). */
    showTotal: { type: Boolean, default: false },
    /** Render the size selector. */
    showSizer: { type: Boolean, default: false },
    /** Unlisted pages kept visible on each side of the current one. */
    siblings: { type: Number, default: 1 },
  },
  emits: {
    /** A page was asked for (v-model:page). Verbatim: never clamped. */
    "update:page": (_page: number) => true,
    /** The same request, spelled for an explicit listener. */
    change: (_page: number) => true,
    /** A sizer option was picked (v-model:pageSize). */
    "update:pageSize": (_size: number) => true,
    /** The same size request, spelled for an explicit listener. */
    sizeChange: (_size: number) => true,
  },
  setup(props, { emit }) {
    const { t } = useI18n();

    /** A page request: the host owns the value, so every request goes
     *  out verbatim — no clamping (a stale host page outside the new
     *  range still produces the buttons the contract renders, and a
     *  request for page 0 is the host's business, not ours). */
    const requestPage = (page: number) => {
      emit("update:page", page);
      emit("change", page);
    };

    const requestPageSize = (size: number) => {
      emit("update:pageSize", size);
      emit("sizeChange", size);
    };

    return () => {
      const disabled = props.disabled;
      const displaySize = props.pageSize ?? PAGINATION_DEFAULT_PAGE_SIZE;
      const pages: VNode[] = paginationPageMarks(
        props.page,
        props.pageCount,
        props.siblings,
      ).map((mark) =>
        mark.kind === "page" ? (
          <button
            key={`p-${mark.page}`}
            type="button"
            class={["hk-pagination-item", mark.page === props.page ? "hk-pagination-active" : ""]}
            aria-current={mark.page === props.page ? "page" : undefined}
            disabled={disabled}
            onClick={() => requestPage(mark.page)}
          >
            {mark.page}
          </button>
        ) : (
          <span key={mark.kind} class="hk-pagination-ellipsis" aria-hidden="true">
            …
          </span>
        ),
      );

      const sections: VNode[] = [];
      if (props.showTotal && typeof props.total === "number" && typeof props.pageSize === "number") {
        sections.push(
          <div class="hk-pagination-total">
            {t("hikari::pagination.totalRange", "{start}–{end} of {total}")
              .replace("{start}", String(paginationTotalStart(props.page, props.total, props.pageSize)))
              .replace("{end}", String(paginationTotalEnd(props.page, props.total, props.pageSize)))
              .replace("{total}", String(props.total))}
          </div>,
        );
      }
      if (props.showSizer) {
        sections.push(
          <div class="hk-pagination-size-selector">
            <span class="hk-pagination-size-selector-label">
              {t("hikari::pagination.perPage", "Per page")}
            </span>
            <select
              class="hk-pagination-size-select"
              disabled={disabled}
              onChange={(event: Event) => {
                const value = Number((event.target as HTMLSelectElement).value);
                if (!Number.isNaN(value)) requestPageSize(value);
              }}
            >
              {paginationSizerOptions(displaySize).map((option) => (
                <option key={option} value={option} selected={option === displaySize}>
                  {option}
                </option>
              ))}
            </select>
          </div>,
        );
      }

      return (
        <nav class={["hk-pagination", `hk-pagination-${props.size}`]} aria-label={t("hikari::pagination.ariaLabel", "Pagination")}>
          {sections}
          <div class="hk-pagination-pages">
            <button
              type="button"
              class="hk-pagination-item hk-pagination-prev"
              aria-label={t("hikari::pagination.previous", "Previous page")}
              disabled={disabled || props.page <= 1}
              onClick={() => requestPage(props.page - 1)}
            >
              <span class="hk-pagination-glyph" aria-hidden="true">
                <ChevronLeft size={16} />
              </span>
            </button>
            {pages}
            <button
              type="button"
              class="hk-pagination-item hk-pagination-next"
              aria-label={t("hikari::pagination.next", "Next page")}
              disabled={disabled || props.page >= props.pageCount}
              onClick={() => requestPage(props.page + 1)}
            >
              <span class="hk-pagination-glyph" aria-hidden="true">
                <ChevronRight size={16} />
              </span>
            </button>
          </div>
        </nav>
      );
    };
  },
});
