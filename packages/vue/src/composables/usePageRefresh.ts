// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import type { Ref } from "vue";

/**
 * RETIRED (2026-12-03 user ruling): the per-page refresh button no longer
 * exists anywhere in the family. A page either keeps itself current
 * (`useAutoRefresh`, which also turns the status light yellow when its data
 * stops following), or it shows the data it loaded and says so. The user's
 * words: "所有刷新按钮统统退役不要了，如果没能跟随更新时左下角指示灯直接就变黄
 * 了（相当于无感知更新）" — the user never clicks refresh again.
 *
 * This module stays exported for exactly two reasons:
 *
 *  1. host call sites still import it, and a half-migrated host must keep
 *     compiling (a removed export would break every consumer at once);
 *  2. `UsePageRefreshOptions` is still referenced by those call sites.
 *
 * The function itself registers NOTHING. Migrating a page:
 *
 * - list / dashboard / any page whose data can change under the operator →
 *   `useAutoRefresh(fetch, { intervalMs: PAGE_POLL_INTERVAL_MS, loading, error })`;
 * - editor / settings / wizard → DELETE the call. Its data is what the
 *   operator is editing; a background poll would wipe it. Such a page
 *   re-reads on reconnect and after its own saves.
 *
 * @deprecated The Refresh slot is retired — see the module comment. Do not
 * add new calls; replace existing ones with `useAutoRefresh` or nothing.
 */
export interface UsePageRefreshOptions {
  /** True while the page's fetch is in flight. Retained for source
   *  compatibility only — nothing reads it any more. */
  loading?: Ref<boolean>;
  /** Accessible label override. Retained for source compatibility. */
  label?: string;
  /** Visibility gate. Retained for source compatibility. */
  visible?: () => boolean;
}

/**
 * @deprecated Registers nothing. See {@link UsePageRefreshOptions}.
 */
export function usePageRefresh(_refresh: () => unknown, _options?: UsePageRefreshOptions): void {
  // Deliberately empty: the button is retired. Silence beats a warning here —
  // the call sites are expected to keep compiling while each host migrates,
  // and a per-page console warning would flood the console of every face in
  // the family for the length of that migration.
}
