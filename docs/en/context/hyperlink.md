# Hyperlinks: One Coordinator for the Family

A link activation inside hikari does not call `window.open` or assign `location.href`: it
classifies the href, lets the host resolve it, and hands it to one environment-aware
opener — this module-scoped coordinator. The browser face opens external URLs in a new
tab and hands `mailto:`/`tel:`/other schemes to the OS; the native shell routes external
URLs to the system browser and refuses to navigate the webview onto its own app origin.
Every anchor surface in the family goes through the one entry.

## The context

`openHyperlink(href, opts?)` is the one entry: `classifyHyperlink(href)` returns one of
`external`, `mailto`, `tel`, `internal` or `other`; `useHyperlinkCoordinator()` returns
the active `{ resolve, open }` pair with host overrides or the built-in defaults filled
in; then the opener runs. The function resolves with the URL that actually opened (or
`null` when the activation was swallowed — a host resolver returning null, a refused
same-origin internal link in the shell, a dangerous scheme, or an opener that failed).
The default resolver returns the href unchanged;
`provideHyperlinkCoordinator(coordinator | null)` registers the host half once at
bootstrap, and `null` resets it to the defaults.

Classification stays strict: anything without an explicit scheme (`#section`, relative or
root paths) is `internal`; `http`/`https` are `external`; `mailto` and `tel` are their own
kinds; every other scheme is `other`, so custom protocols (`vscode:`, `zoommtg:`, …) reach
the OS handler. The opener enforces a dangerous-scheme blocklist at the one entry before
any navigation — a script-capable scheme, including an obfuscated spelling, never reaches
a host-supplied `open` — and the predicate that answers that check is module-internal
(`isDangerousHref` is not a barrel export). `openExternalHyperlink(url)` is the native
shell opener: it tries the documented `__TAURI__` opener, the legacy shell bridge, the
`plugin:opener|open_url` IPC, and falls back to `window.open` last.

An activation carries an optional `source` (`markdown`, `about`, or `host` as the
default) and an optional opaque `linkContext` tag. A host resolver uses the tag to scope
resolution: the chest tags its vendored protocol documents `protocol` and resolves their
relative links onto the docs site, leaving every other link untouched. The host half is a
bootstrap registration, not a component concern, so it lives in a plain `ts` block rather
than a live card:

```ts
import { provideHyperlinkCoordinator } from "@celestia-island/hikari";

provideHyperlinkCoordinator({
  resolve(info) {
    if (info.linkContext === "protocol") {
      return new URL(info.href, "https://docs.celestia.world/meta/").href;
    }
    return info.href;
  },
});
```

The resolver returns the URL to open, or `null` to swallow the activation; the optional
`open(url, info)` half replaces the opener itself, and a false verdict or thrown error is
reported as a refused link. The demo cards below never call this registration: it is
global to the page and belongs to the host bootstrap.

## A working example: classifying hrefs

The card classifies five sample hrefs with the pure `classifyHyperlink` function and
offers one live open button. The button calls `openHyperlink("https://example.com")`,
which uses the coordinator's built-in web opener to open a new tab and reports the URL
it delivered in the status line; the card itself never leaves the page.

```hikari tsx
import { ref } from "vue";
import { classifyHyperlink, openHyperlink } from "@celestia-island/hikari";

const samples = [
  "https://example.com/docs",
  "mailto:help@example.com",
  "tel:+12025550123",
  "./scroll.html",
  "vscode://file/example",
];

export default {
  setup() {
    const opened = ref<string | null>(null);

    function open() {
      void openHyperlink("https://example.com").then((url) => {
        opened.value = url;
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <table>
          <thead>
            <tr>
              <th>href</th>
              <th>kind</th>
            </tr>
          </thead>
          <tbody>
            {samples.map((href) => (
              <tr key={href}>
                <td>{href}</td>
                <td>{classifyHyperlink(href)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" onClick={open}>Open https://example.com through the coordinator</button>
        <p>{`opened: ${opened.value ?? "nothing opened yet"}`}</p>
      </div>
    );
  },
};
```

`classifyHyperlink` is pure, so the table is computed on every render without side
effects; the button is the only live opener, and it opens `https://example.com` in a new
browser tab. `opened` shows the URL the coordinator reports it handed to the opener, or
stays on the placeholder when the browser refuses the popup.

## Who consumes it

- **`HkAboutModal`** — its anchors call `openHyperlink(href, { source: "about" })` so the
  environment picks the destination instead of the webview navigating.
- **`HkMarkdownRenderer`** — its delegated click handler calls
  `openHyperlink(href, { source: "markdown", linkContext })`; the `linkContext` prop tags
  rendered anchors and the chest protocol modal passes `protocol`.
- **The chest host service** — `services/hyperlinkCoordinator.ts` registers a resolver for
  `protocol`-tagged links through `provideHyperlinkCoordinator({ resolve })` and routes
  imperative external links through `openHyperlink`.
- **The native shell** — the default opener routes external URLs through
  `openExternalHyperlink`, which tries the Tauri opener bridges before `window.open`.

## What does not belong

A component or host that calls `window.open` or assigns `location.href` directly is a
fork of the coordinator: it bypasses classification, the dangerous-scheme check and the
native-shell same-origin refusal, and re-opens the login-window 404 defect. A host that
needs different destinations registers `resolve`/`open` once at bootstrap instead of
calling `provideHyperlinkCoordinator` from a component — the coordinator is a page-level
singleton, and a second registration silently replaces the first.

This page owns the runtime coordinator; the anchor surfaces' props and slots live on
their component pages. `isDangerousHref` is module-internal and not a public barrel
export, so it is documented here as behaviour, not as an API to import. There is no Rust
mirror of the hyperlink coordinator, so no Rust fence appears here.

## Related pages

- [AboutModal](../components/about-modal.md) — the anchor surface that calls the
  coordinator with `source: "about"`.
- [MarkdownRenderer](../components/markdown-renderer.md) — the delegated-click surface
  with the `linkContext` prop.
- [ProtocolModal](../components/protocol-modal.md) — the protocol document modal whose
  links a host tags `protocol`.
- [Toast and Overlays: The Feedback Contexts](./toast-and-overlays.md) — the sibling
  feedback contexts.
- [Overview](./overview.md) — the section index and boot-order checklist.
