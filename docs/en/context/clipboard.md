# The Clipboard: One Context for the Family

A clipboard write either lands or it does not — and the feedback must say
which. The family has ONE clipboard context: hikari's clipboard hub. Every
copy path — Vue hooks, DOM-delegated docs shells, embedded runtimes — writes
through it, shares its history, and never rolls its own
`navigator.clipboard` / `execCommand` sequence.

## The honest-write contract

A write reports success only when it VERIFIABLY landed:

- `navigator.clipboard.writeText` is awaited; a fulfilled promise is the
  browser's own statement that the clipboard now holds the text.
- Outside secure contexts the textarea + `execCommand("copy")` fallback
  runs, and `execCommand`'s FALSE return is read as the failure it is.

The defect this kills, permanently: fire-and-forget writes that resolve
nothing and return true (`writeText(text).catch(() => {}); return true`), and
fallbacks that ignore the falsy return. Both shipped at some point — lagrange's
`lagrangeCopy` reported success for refused writes for months, and a fallback
in hikari itself did the same until #409. A "Copied" toast for a clipboard
that never changed is a lie the reader acts on; it never ships again.

The synchronous-bool limit: a slot whose signature cannot carry a later
result (`ClipboardOps::copy_to_clipboard -> bool` on the tairitsu boundary)
cannot be honest about the async write — there, `true` means "handed to the
browser", and the slot's documentation says so. New contracts take the async
shape.

## The one context

`getClipboardHub()` is the module-scoped singleton every caller in the bundle
shares:

- `copy(text, { source, record })` — the single write sequence, plus the
  per-call history options.
- `history()` — confirmed writes, newest first: a ring (default 50) of
  `{ text, at, source }`. Consecutive duplicates collapse (the freshest
  timestamp wins); a failed write is never recorded.
- `configureClipboardHub({ historyLimit, recordHistory })` — the page-wide
  knobs. `recordHistory: false` turns recording off entirely: on a page
  whose clipboard contents are sensitive enough, keeping them in memory is
  wrong, and each writer must not decide that alone.
  A zero `historyLimit` is the same global off switch — a per-call
  `record: true` cannot bypass it.
- `subscribe(listener)` — notified on every confirmed write and every clear,
  so a host can surface "what was copied" UI without polling.
- `clearHistory()` — drops every recorded entry.
- `writeClipboardText(text)` — the raw write sequence without touching history (exported for tests and the rare caller that needs it).
- `clipboardHubConfig()` — a read-mostly view of the active config.

## A working example

The hook path is the one every Vue component uses: `useClipboardWithToast`
wraps `useClipboard`, delegates the write to the hub and pushes the localized
success or failure toast. The card below copies one line; the toast says whether
the write actually landed, in the active language.

```hikari tsx
import { ref } from "vue";
import { HToast, useClipboardWithToast, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const clipboard = useClipboardWithToast(toast);
    const copied = ref(false);

    async function write() {
      copied.value = await clipboard.copy("hikari copy contract", "Copied the sample line");
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <button type="button" onClick={() => { void write(); }}>
          Copy the sample line
        </button>
        <p>{copied.value ? "The write landed." : "Nothing written yet."}</p>
        <HToast />
      </div>
    );
  },
};
```

Nothing in the card touches `navigator.clipboard` or `execCommand` directly: the
hub performs the write, records it in the page-wide history and notifies
subscribers. `useClipboardWithToast` supplies the two messages from
`hikari::clipboard.copied` and `hikari::clipboard.copyFailed` unless the call
site overrides them.

Non-Vue consumers read the same instance. The next card subscribes to
`getClipboardHub()` and shows the live history and the active configuration
without changing either; `clipboardHubConfig()` is a read-mostly copy of the
page-wide knobs.

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import { clipboardHubConfig, getClipboardHub } from "@celestia-island/hikari";

export default {
  setup() {
    const hub = getClipboardHub();
    const config = clipboardHubConfig();
    const history = ref(hub.history());
    let unsubscribe: (() => void) | null = null;

    onMounted(() => {
      unsubscribe = hub.subscribe(() => {
        history.value = hub.history();
      });
    });
    onUnmounted(() => {
      unsubscribe?.();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Recorded writes: ${history.value.length} / limit ${config.historyLimit}`}</p>
        <ul>
          {history.value.slice(0, 5).map((entry) => (
            <li key={`${entry.at}-${entry.text}`}>{`${entry.source ?? "unattributed"} — ${entry.text.slice(0, 24)}`}</li>
          ))}
        </ul>
      </div>
    );
  },
};
```

The list is the page-wide ring, so a copy from any other card in the docs shell
shows up here too. `history()` returns a snapshot of confirmed writes, newest
first; a write that returned `false` is never in it, and `clearHistory()` (a host
call, not this card) would drop everything.

## Who consumes it

- **Vue hosts** — `useClipboard` / `useClipboardWithToast` delegate to the
  hub internally; the hooks' public surface is unchanged, so existing
  consumers inherit the history and the honest write with no edit.
- **Non-Vue consumers** — import `getClipboardHub` directly and you hold
  the same instance as every Vue hook on the page: one history, one write
  sequence. (The lagrange docs shell's delegated DOM handlers reach the
  same singleton through the `useClipboardWithToast` hook — the hub backs
  it — so hosts can take either door.)
- **Embedded vanilla runtimes** (inline scripts that cannot import a
  bundle) — embed the same write sequence with the same contract, and the
  divergence is documented on both ends (see lagrange's
  `src/comments/clipboard.ts`).
- **The right-click menu** — `clipboardContextMenuDefault` is the module-level
  default contribution for clipboard-bearing fields; see
  [ContextMenuProvider](../components/context-menu-provider.md).

## What does not belong

A host that imports `navigator.clipboard.writeText` or
`document.execCommand("copy")` directly is a fork of the write path: it
re-learns browser quirks the hub already handles, skips the history, and
re-arms the fake-success defect with every new caller. The exception is a
host boundary that cannot reach the bundle at all (the embedded-runtime
case above) — and that one copies the contract, loudly.

## Related pages

- [ContextMenuProvider](../components/context-menu-provider.md) — the default
  clipboard right-click menu contribution.
- [Toast](../components/toast.md) — the renderer the copy feedback lands in.
- [CopyBadge](../components/copy-badge.md) — a ready-made copy control that
  already rides this context.
- [Soft Navigation: One Router Context for the Family](./soft-navigation.md) —
  the sibling MPA context that moved into this section in the same step.
