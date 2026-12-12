// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { computed, h, ref, type ComputedRef, type Ref } from "vue";

import HkSearchTrigger from "../components/HkSearchTrigger";
import { PageActionSlot, useActionBar } from "./useActionBar";

/** What a page passes to `usePageSearch`. */
export interface UsePageSearchOptions {
  /** Accessible label / sheet title; defaults to `HkSearchTrigger`'s own
   *  localized "Search". */
  label?: string;
  /** Input placeholder; defaults to the localized "Search…". */
  placeholder?: string;
  /** Commit debounce while typing, ms (`HkSearchTrigger`'s own default is
   *  300; Enter commits immediately). */
  debounce?: number;
  /** Drafts shorter than this never commit (`HkSearchTrigger`'s own
   *  default is 1; 0 disables the floor). */
  minLength?: number;
  /** Initial keyword (deep-link restore); default "". */
  initial?: string;
  /** False hides the trigger entirely (evaluated on every header render) —
   *  for keep-mounted panes that must not show their search chrome while
   *  another pane is active. */
  visible?: () => boolean;
}

/** What `usePageSearch` hands back: the page's keyword model. */
export interface UsePageSearchReturn {
  /** The trimmed active keyword ("" = none). Reactive. */
  search: ComputedRef<string>;
  /** The raw keyword ref, for hosts that need to write it directly. */
  keyword: Ref<string>;
}

/**
 * The standard SEARCH affordance of the page-chrome grammar
 * (`design/page-chrome.md`) — the search-behaviour half of a list page.
 * One trigger (hikari's `HkSearchTrigger`, the chrome twin of the filter
 * trigger) registered in the Search slot of the shell header's top-right
 * cluster, one keyword namespace: the page decides WHAT the keyword
 * matches (its fetcher maps it onto its own query params), the trigger
 * decides HOW search behaves (draft panel, debounce, clear,
 * commit-on-close).
 *
 * The cluster orders itself by slot rank, so the order this composable is
 * called in relative to `usePageCreateAction` / `usePageRefresh` does not
 * matter — the header reads [create | primary][filter?][search][window] (the refresh
 * slot between them was retired on 2026-12-03).
 *
 *   const { search } = usePageSearch();
 *   const rows = useTableFetch(fetcher, { params: () => ({ search: search.value }) });
 *
 * The returned `search` is the TRIMMED keyword ("" = none) — feed it into
 * the page's query params. The model is two-way: a commit from the trigger
 * (typed, pasted or cleared) writes `keyword`, and a host that writes
 * `keyword` itself re-renders the trigger with the new active keyword.
 *
 * Call once from a view's setup; the registration dies with that scope
 * (`useActionBar`'s per-scope contract). Outside any action-bar provider
 * the registration is a silent no-op and the keyword model still works.
 */
export function usePageSearch(options?: UsePageSearchOptions): UsePageSearchReturn {
  const bar = useActionBar();
  const keyword = ref(options?.initial ?? "");

  // The Search slot is the search behavior's ONE home; the trigger's own
  // prop defaults (label, debounce, minLength) stay the single source, so
  // an option the page omitted is passed through as undefined.
  bar.setActions(() => {
    if (options?.visible?.() === false) return [];
    return [
      h(HkSearchTrigger, {
        modelValue: keyword.value,
        label: options?.label,
        placeholder: options?.placeholder,
        debounce: options?.debounce,
        minLength: options?.minLength,
        "onUpdate:modelValue": (v: string) => {
          keyword.value = v;
        },
      }),
    ];
  }, PageActionSlot.Search);

  const search = computed(() => keyword.value.trim());
  return { search, keyword };
}
