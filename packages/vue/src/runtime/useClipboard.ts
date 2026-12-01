import { ref } from "vue";

import { getClipboardHub } from "./clipboardHub";
import { useI18n } from "../i18n/context";

export function useClipboard() {
  const copied = ref(false);
  // Each success reschedules the reset; the previous timer is cancelled so
  // `copied` flips false 2s after the LAST copy, not the first one that
  // happened to still be ticking.
  let resetTimer: ReturnType<typeof setTimeout> | undefined;

  async function copy(text: string): Promise<boolean> {
    // The ONE write path (user direction 2026-12-01): every hook instance
    // delegates to the page-wide hub, so the write sequence, its fallback
    // quirks and the history ring live in exactly one place.
    const ok = await getClipboardHub().copy(text);
    if (ok) {
      copied.value = true;
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        copied.value = false;
      }, 2000);
    }
    return ok;
  }

  return { copied, copy };
}

/**
 * Clipboard copy with a toast on success/failure.
 * (Upstreamed from shittim-chest's plana-legacy layer.)
 *
 * Wraps the base `useClipboard` above (which now delegates to the shared
 * clipboard hub — the write sequence and the history ring are family-wide,
 * not per-hook) and adds toast feedback; `copied` reflects the 2s copied
 * state. The `toast` argument matches hikari's `useToast()` surface
 * (`success` / `error` message pushers).
 *
 * Default toast messages come from hikari's own i18n
 * (`hikari::clipboard.copied` / `hikari::clipboard.copyFailed`) so a
 * bare `useClipboardWithToast(useToast())` is already localized; pass
 * thunks to override per call site. `copy` resolves to whether the
 * clipboard write succeeded.
 */
export function useClipboardWithToast(
  toast: { success: (msg: string) => void; error: (msg: string) => void },
  defaultSuccessMessage?: () => string,
  defaultErrorMessage?: () => string,
) {
  const { t } = useI18n();
  const { copy: baseCopy, copied } = useClipboard();

  async function copy(text: string, successMessage?: string): Promise<boolean> {
    const ok = await baseCopy(text);
    if (ok) {
      toast.success(
        successMessage ?? defaultSuccessMessage?.() ?? t("hikari::clipboard.copied", "Copied"),
      );
    } else {
      toast.error(defaultErrorMessage?.() ?? t("hikari::clipboard.copyFailed", "Copy failed"));
    }
    return ok;
  }

  return { copy, copied };
}
