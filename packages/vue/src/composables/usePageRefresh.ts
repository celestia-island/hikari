// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { h, type Ref } from "vue";
import { RefreshCw } from "lucide-vue-next";

import HkIconButton from "../components/HkIconButton";
import { useI18n } from "../i18n/context";
import { PageActionSlot, useActionBar } from "./useActionBar";
import { useChromeActionSize } from "./useChromeActionSize";

/** What a page passes to `usePageRefresh` beside its refresh callback. */
export interface UsePageRefreshOptions {
  /** True while the page's fetch is in flight — the button DISABLES, so a
   *  second click cannot stack a second fetch, and re-enables when the ref
   *  clears. */
  loading?: Ref<boolean>;
  /** Accessible label override; defaults to the localized "Refresh"
   *  (`hikari::pageActions.refresh`). */
  label?: string;
  /** False hides the button entirely (the renderer emits nothing) — for
   *  views whose refresh belongs to ONE stage/mode of a longer-lived
   *  component. Evaluated on every header render, so flipping the stage
   *  shows/hides the button reactively; the per-scope registration
   *  contract is unchanged. */
  visible?: () => boolean;
}

/**
 * The standard REFRESH affordance of the page-chrome grammar
 * (`design/page-chrome.md`): THE refresh button of a page, registered in
 * the Refresh slot of the shell header's top-right cluster — the same slot
 * the theme toggle lives in, and the same button geometry (an `HkIconButton`
 * on the `useChromeActionSize` ladder with a 16px glyph). A page either
 * has a refresh, and it is HERE, or it has none: an in-body refresh button
 * beside it is a second source for one verb.
 *
 * The slot's canonical rank (the rank table in `useActionBar.ts`) seats the
 * button right of the search and left of the window opener regardless of
 * the order the page registered its affordances in:
 * [create][filter?][search][refresh][window].
 *
 * Call once from a view's setup; the registration dies with the view's
 * scope (`useActionBar`'s per-scope contract), so switching pages clears
 * the button automatically. Outside any action-bar provider the call is a
 * silent no-op.
 */
export function usePageRefresh(refresh: () => unknown, options?: UsePageRefreshOptions): void {
  const bar = useActionBar();
  const chromeSize = useChromeActionSize();
  const { t } = useI18n();
  bar.setActions(() => {
    if (options?.visible?.() === false) return [];
    // Resolved per render (not captured at setup) so a runtime locale
    // switch re-labels the button like every other header chrome.
    const label = options?.label ?? t("hikari::pageActions.refresh", "Refresh");
    return [
      h(
        HkIconButton,
        {
          size: chromeSize.value,
          variant: "ghost",
          "aria-label": label,
          title: label,
          disabled: options?.loading?.value === true,
          onClick: () => {
            void refresh();
          },
        },
        // h() instead of JSX: composables stay framework-light .ts, and a
        // slot object renders a union-typed child fine.
        { icon: () => h(RefreshCw, { size: 16 }) },
      ),
    ];
  }, PageActionSlot.Refresh);
}
