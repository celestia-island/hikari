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

## What does not belong

A host that imports `navigator.clipboard.writeText` or
`document.execCommand("copy")` directly is a fork of the write path: it
re-learns browser quirks the hub already handles, skips the history, and
re-arms the fake-success defect with every new caller. The exception is a
host boundary that cannot reach the bundle at all (the embedded-runtime
case above) — and that one copies the contract, loudly.
