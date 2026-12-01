/**
 * The family's ONE clipboard context (user direction 2026-12-01: copy paths
 * converge here — hosts stop owning private `navigator.clipboard` /
 * `execCommand` sequences and consume this hub instead).
 *
 * Framework-free on purpose: the Vue hooks (`useClipboard`,
 * `useClipboardWithToast`) wrap it, and non-Vue consumers (the lagrange docs
 * shell's delegated DOM handlers today; any future host runtime) import the
 * same module-scoped singleton, so every writer on a page shares one
 * implementation, one history, one place to fix browser quirks in.
 *
 * The write core NEVER reports success it did not observe:
 *
 *  - `navigator.clipboard.writeText` is awaited; only a fulfilled promise
 *    means "the clipboard now holds the text" (the browser contract).
 *  - Outside secure contexts (and wherever the async API refuses), the
 *    textarea + `execCommand("copy")` fallback runs, and `execCommand`
 *    reports failure by RETURNING false — treating that falsy return as
 *    success is exactly the defect that surfaced "Copied" toasts for writes
 *    that never landed (hikari #409, lagrange #211 follow-ups).
 *
 * History is the first of the hub's fine-grained management features: an
 * in-memory ring of recent writes (newest first) with a subscribe hook, so
 * hosts can surface "what did I copy" UI or audit writes without each
 * consumer rolling its own log. Recording is on by default and can be turned
 * off globally (`configureClipboardHub`) — e.g. on pages where clipboard
 * content is sensitive enough that keeping it in memory is wrong.
 */

export interface ClipboardEntry {
  /** The text that was written. */
  text: string;
  /** Epoch milliseconds at the moment the write was confirmed. */
  at: number;
  /**
   * Optional call-site label (`copy(text, { source: "code-block" })`) —
   * lets a history surface distinguish code blocks, badges, modals…
   */
  source?: string;
}

export interface ClipboardCopyOptions {
  /** Call-site label recorded into history alongside the text. */
  source?: string;
  /** Skip the history ring for this one write (defaults to recording). */
  record?: boolean;
}

export interface ClipboardHubConfig {
  /**
   * Ring capacity; the oldest entry falls off. Default 50, 0 disables.
   * **Zero is the global off switch**: with a zero limit nothing is recorded,
   * and a per-call `record: true` cannot bypass it — a page that decided its
   * clipboard contents must not sit in memory must not be undone by an
   * individual writer.
   */
  historyLimit?: number;
  /** Master switch for history recording. Default true. */
  recordHistory?: boolean;
}

export interface ClipboardHub {
  /**
   * The single write path. Resolves to whether the clipboard verifiably
   * received the text; a confirmed write is appended to history.
   */
  copy(text: string, options?: ClipboardCopyOptions): Promise<boolean>;
  /** Recent confirmed writes, newest first (a readonly snapshot). */
  history(): readonly ClipboardEntry[];
  /** Drops every recorded entry. */
  clearHistory(): void;
  /**
   * Notified after every confirmed write and every clear. Returns the
   * unsubscribe function.
   */
  subscribe(listener: () => void): () => void;
}

/** Module-scope mutable config — `configureClipboardHub` writes it. */
const hubConfig: Required<ClipboardHubConfig> = {
  historyLimit: 50,
  recordHistory: true,
};

const historyRing: ClipboardEntry[] = [];
const listeners = new Set<() => void>();

function notify(): void {
  // A broken consumer must never take down the shared bus (the pageLifecycle
  // idiom): one throwing listener must not reject the write promise that
  // `copy` returned — a landed write would then surface NO feedback at all —
  // and must not starve the listeners registered after it.
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // Deliberately swallowed: subscriber bugs stay in the subscriber.
    }
  }
}

/**
 * The one write sequence every consumer shares. Never returns true unless a
 * write verifiably landed. Exported for tests and for the rare caller that
 * wants the raw write without touching the hub's history.
 */
export async function writeClipboardText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      // execCommand reports failure by RETURNING false (it only throws
      // on unsupported commands) — treating that as success surfaced
      // "Copied" toasts for writes that never landed.
      if (!document.execCommand("copy")) return false;
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
}

export function configureClipboardHub(config: ClipboardHubConfig): void {
  if (config.historyLimit !== undefined) {
    if (config.historyLimit < 0) {
      throw new RangeError("historyLimit must be >= 0");
    }
    hubConfig.historyLimit = config.historyLimit;
    historyRing.splice(hubConfig.historyLimit);
  }
  if (config.recordHistory !== undefined) {
    hubConfig.recordHistory = config.recordHistory;
  }
}

/** Read-mostly view of the active config (tests assert against it). */
export function clipboardHubConfig(): Required<ClipboardHubConfig> {
  return { ...hubConfig };
}

const hub: ClipboardHub = {
  async copy(text, options) {
    const ok = await writeClipboardText(text);
    if (!ok) return false;
    const record = options?.record ?? hubConfig.recordHistory;
    if (record && hubConfig.historyLimit > 0) {
      // Consecutive duplicates collapse: re-writing the same block twice
      // should not grow the ring — the freshest timestamp wins.
      const previous = historyRing[0];
      if (previous && previous.text === text && previous.source === options?.source) {
        previous.at = Date.now();
      } else {
        historyRing.unshift({ text, at: Date.now(), source: options?.source });
        historyRing.splice(hubConfig.historyLimit);
      }
    }
    notify();
    return true;
  },

  history() {
    return [...historyRing];
  },

  clearHistory() {
    historyRing.length = 0;
    notify();
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/**
 * The page-wide clipboard context. Every caller in the same bundle gets the
 * same instance — that is the whole point of the convergence.
 */
export function getClipboardHub(): ClipboardHub {
  return hub;
}
