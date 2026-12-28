# Overview

The hikari runtime ships a small set of shared contexts: module-scoped singletons,
provide/inject stores, document-level install hooks and the registries that hold
them. They are the state a surface shares with other surfaces instead of
prop-drilling it or subscribing to a private copy. This section is the map of
those contexts; every other page in it owns one context end to end.

## The four kinds

A context is one of four shapes, and the shape decides who may own it:

- **Provide/inject contexts** — an `InjectionKey` provided by a component in its
  setup and read by descendants through a `use*` hook. The scroll scope, the scroll
  window, the scroll-progress registrar, the action bar, the menu group state, the
  context menu and the two connection probes live here. Two independent shells on
  one page never share one of these.
- **Install hooks** — a one-time document or app entry that returns a disposer:
  the tooltip and touch-hint bridges, image fallback, tap highlight, the history and
  navigation safety nets, soft navigation, error reporting and the reduced-motion
  latch. They patch or observe the page once, and installing twice is harmless.
- **Module-level reactive singletons** — a page-wide store every consumer reaches
  through an exported function without a provider: i18n, theme, fonts, the clipboard
  hub, the hyperlink coordinator, the toast family, the schedulers and the page
  lifecycle.
- **Registries and host-shared tables** — module-level Maps and the runtime registry
  that lists the contexts themselves: theme token groups, decor and shader presets,
  wallpaper surface sources, icon packs, messaging transports, and the
  context-of-contexts (`reportHkRuntime` and its readers).

## The runtime registry: the context of contexts

Every module-level context reports itself to one registry the first time it is
installed, first used or imported: an id, a kind (`context`, `hook`, `bus` or
`plugin`), a description, registration and pulse timestamps, a live `read()`
snapshot and an optional `write()` facet. The registration APIs of the subsystems
did not change — reporting is an internal side effect — so the registry answers
which contexts are alive and what they hold from one place.

`useHkRegistry()` returns a reactive `entries` list beside the lower-level helpers:
`listHkRuntime()` (plain state clones), `getHkRuntimeEntry(id)`, `readHkRuntime(id)`
(another subsystem live state without importing it), `writeHkRuntime(id, op)`
(steer it plugin-style), `hkRuntimeSnapshot()` (a JSON-safe full dump) and
`reportHkRuntime(id, report)` for the context itself. The example below calls
`useToast()` so the lazy toast registration exists before reading, then lists what
the registry holds in this running page.

```hikari tsx
import { computed } from "vue";
import { useHkRegistry, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    // The registry reports lazily: this call registers the toast context.
    useToast();
    const { entries } = useHkRegistry();
    const rows = computed(() =>
      entries.value.map((entry) => ({
        id: entry.id,
        kind: entry.kind,
        status: entry.status,
        pulses: entry.pulses,
      })),
    );
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Registered contexts: ${rows.value.length}`}</p>
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>kind</th>
              <th>status</th>
              <th>pulses</th>
            </tr>
          </thead>
          <tbody>
            {rows.value.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.kind}</td>
                <td>{row.status}</td>
                <td>{row.pulses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  },
};
```

The table is the live registry, not a fixture: the contexts the docs shell
already installed appear with their real ids and pulse counts, and any other
demo in this section that registers a subsystem adds a row here.

## A provide/inject example: the menu group state

The sidebar group fold is the smallest provide/inject context.
`HkFaceShell` calls `provideMenuGroupState()` unconditionally; `HkSidebar` injects
it and provides one itself when it sits outside a shell; `HkMenu` reads it and keeps
a group fold across the rail crossfade remounts. A host that owns the sidebar slot
and writes its own content starts the chain at its own setup level, because a slot
content parent is the host rather than the shell. `useMenuGroupState()` returns
`null` when no store is above.

The example provides the store from one component setup and reads it from a child;
the buttons record the user word into that shared store, the same fold `HkMenu`
keeps across a sidebar rail flip.

```hikari tsx
import { defineComponent } from "vue";
import { provideMenuGroupState, useMenuGroupState } from "@celestia-island/hikari";

const GroupReader = defineComponent({
  name: "GroupReader",
  setup() {
    const store = useMenuGroupState();
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`members = ${String(store ? store.get("members") : "no store above")}`}</p>
        <button type="button" onClick={() => { store?.set("members", true); }}>Open the group</button>
        <button type="button" onClick={() => { store?.set("members", false); }}>Close the group</button>
      </div>
    );
  },
});

export default defineComponent({
  name: "MenuGroupDemo",
  setup() {
    provideMenuGroupState();
    return () => <GroupReader />;
  },
});
```

The reader starts at `members = undefined`, which means untouched: the fold is
absent until one of the buttons writes it, and the store is one object for every
generation a rail flip mounts.

## The index

Every context has exactly one owning page. The table maps the context to that page;
the rows that point outside this section are the contexts whose grammar already has
a home elsewhere and is not copied here.

| Context | Owning page |
| --- | --- |
| Scroll scope, arbiter and scroll windows | [Scroll: One Scope, One Arbiter](./scroll.md) |
| Clipboard hub and copy contracts | [The Clipboard: One Context for the Family](./clipboard.md) |
| Soft navigation for MPA hosts | [Soft Navigation: One Router Context for the Family](./soft-navigation.md) |
| i18n singleton and locale catalog | [i18n: The Locale Context](./i18n.md) |
| Theme, fonts, wallpaper and the theme registries | [Theme: The Document Context and Its Fonts](./theme.md) |
| Toast family, overlays, popup manager and messaging | [Toast and Overlays: The Feedback Contexts](./toast-and-overlays.md) |
| Frame, cron and interval buses plus page lifecycle | [Frame and Timer Buses: The Shared Schedulers](./frame-bus.md) |
| Hyperlink coordinator | [Hyperlinks: One Coordinator for the Family](./hyperlink.md) |
| Action bar (provide/inject) | [Page Chrome: The Action-Bar Grammar](../design/page-chrome.md) and `useActionBar.ts` |
| Notification journal design | [Notification Center: The Dismissal Grammar](../design/notification-center.md) |
| Rust `ThemeProvider` and `ThemeContext` | [Theme System](../system/theme.md) |
| Font token rules | [Font Stacks](../guides/fonts.md) |
| Rust i18n and the `use_i18n()` guide | [i18n](../guides/i18n.md) |
| Animation library and presets | [Animation System](../guides/01-animation-system.md) and [Animation](../system/animation.md) |
| Per-component contracts | The component pages linked from each context page consumers list |

## Boot order and the host checklist

A host paints the shared contexts in a fixed order; the details live on each page,
and this is the summary checklist:

- `initTheme()` and `initFontContext()` before the first paint; `initWallpaper(...)`
  when the host wants the backdrop.
- `setLocale(...)` and `mergeMessages(...)` for the host language and its own
  namespaces.
- The document bridges — `installHkTooltipBridge`, `installHkTouchHintBridge`,
  `installHkImageFallback`, `installHkTapHighlight` — once per document, before the
  first render that can show a title or an image.
- `useReducedMotion()` once at boot; it is a latch, not a per-component hook.
- `installSoftNavigation(host, options)` once per MPA page, with the history and
  navigation safety nets and `createAuthGuard` where a router exists.
- Mount the feedback hosts once at the shell level: `<HToast />`,
  `<HBlockingToast />`, `<HEmergencyAlert />`, `<HkScreenIdentifyHost />`,
  `<HkProgressDialog />` and `<HkNotificationBell />`.
- Provide the host stores: `provideActionBar()` on the shell that owns the header,
  `provideMenuGroupState()` above a host-owned sidebar slot, `HK_CONNECTION_PROBE`
  and `HK_ENGINE_HEALTH` for the connection widget, `<HkContextMenuProvider>` at the
  root, and `provideHyperlinkCoordinator(...)` plus `configurePopupInsets(...)` for
  app chrome.

## What does not belong

This section indexes contexts; it does not restate component contracts, the
action-bar grammar or the Rust crate tutorials. The action bar slot order lives in
[Page Chrome: The Action-Bar Grammar](../design/page-chrome.md), with its
runtime ranking table `SLOT_RANK` in `useActionBar.ts`; the notification journal grammar lives in
[Notification Center: The Dismissal Grammar](../design/notification-center.md); the
Rust theme provider lives in [Theme System](../system/theme.md); the font token
rules live in [Font Stacks](../guides/fonts.md); the Rust i18n guide lives in
[i18n](../guides/i18n.md); animation API and presets live in the animation pages.
When a context ships a component surface, that component page owns the props and
slots and the context page links to it instead of copying it.

## Related pages

- [Page Chrome: The Action-Bar Grammar](../design/page-chrome.md) — the action-bar
  context grammar and slot owner.
- [Notification Center: The Dismissal Grammar](../design/notification-center.md) —
  the notification journal design owner.
- [Theme System](../system/theme.md) — the Rust theme crate provider and tokens.
- [Font Stacks](../guides/fonts.md) — the three font token roles.
- [i18n](../guides/i18n.md) — the Rust i18n guide.
- [Animation System](../guides/01-animation-system.md) and [Animation](../system/animation.md) —
  the animation library and its presets.
- [FaceShell](../components/face-shell.md) and [AdminShell](../components/admin-shell.md) —
  the shells that provide the scroll scope, the menu group state and the action bar.
