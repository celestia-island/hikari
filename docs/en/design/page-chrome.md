# Page Chrome: The Action-Bar Grammar

Admin and console pages share ONE header contract: the page owns the top-right
action cluster through declared-purpose slots, and the cluster — not the page
body — is where its primary affordances live.

## The canonical slots

Every registration declares a PURPOSE; the cluster renders canonical slots by
rank, regardless of the order the views register them in:

```text
[create | primary][filter][search][window]
```

The refresh slot is RETIRED (2026-12-03): no page ships a refresh button any
more, so nothing renders in that rank. A registration that still names Refresh
is a leftover — it renders in the custom zone.

Registrations whose purpose is not one of the canonical slots are customs:
they render AFTER the enum zone, stuffed right-to-left in reverse registration
order, so the canonical zone never moves.

## The create rule

A page's primary create action — the affordance that creates a new top-level
entity (a provider, a channel, a group, an access rule, a theme on the shared
line) — is a **solid labelled button** (`HkButton`, `primary`, `sm`: a plus
glyph plus a visible title) at the **LEFT edge of the top-right cluster**. It is
never a bare plus icon, and never a standalone button inside the page body.

The visible label is the button's name, and it stays the accessible name of
the collapsed form; the page keeps owning its own create dialog.

Below 640 px the label collapses into the icon square (`collapseLabel`), and
the accessible name keeps the same string.

**In-context adds stay out of the page action bar.** A plus that adds a row to a sub-list inside an
editor, dialog, wizard, or card ("add a model row", "add a member", "add a
mount scheme") is part of that local grammar, not the page's create action.
Its standard form is the section header's add verb: an `HkSectionHeader` above the list with
`add` set — a 24px ghost plus icon button at the trailing edge of the section title<|place_holder_mm_span_0442|>,
whose accessible name defaults to the title and emits `add`. When the trigger needs more than
the verb carries (an anchored menu's `aria-haspopup` / `aria-expanded`, a span anchor), keep
the same standard button in the `actions` slot with those attributes; never fall back to a
labelled button under the list.

## The primary rule

A page whose main entry is NOT a create — it connects, opens a session, runs
something — registers that action as the **primary** slot: a solid, labelled
button (`HkButton`, `primary`, `sm`) wearing the page's OWN glyph, seated at
the cluster's left edge exactly like a create (it is the same seat: "the
page's main entry"). The plus stays the create affordance's shape; a primary
action never borrows it, and it never lives in the page body either.

A page declares a create OR a primary, never both: both sit at rank 0, so
declaring both renders them side by side in registration order. That
includes a create registered by a card in the page's body: a page that
declares a primary keeps those cards from declaring a create.

Reference implementation: `usePagePrimaryAction` (the label and the glyph are
functions, resolved on every header render; `disabled` / `loading` / `title`
carry the page's verdicts). `title` is the ENABLED button's reason channel: a natively disabled control swallows its tooltip, so a page that must explain a refusal keeps the button enabled, states the verdict in `title` and toasts it on the click; `disabled` is for "nothing to do right now". Below 640px the label collapses to the icon
square, as for a create.

## Keeping current (no refresh button)

No page in the family ships a refresh button.

A list or dashboard page keeps itself current instead: it calls `useAutoRefresh`
with `PAGE_POLL_INTERVAL_MS` (30 s), the family default. The poll follows the
tab's visibility — parked while the tab is hidden, one catch-up run when it
comes back — and a tick is SKIPPED while the page's own fetch is `loading`,
never stacked on top of it. A form, settings or editor page never polls: a
poll would wipe what the operator is typing. Those pages instead re-read after
a reconnect and after their own saves.

A poll that fails, times out, or reports the page's own error signal turns the
**status light in the bottom-left corner yellow** — while the link itself is
up. The popover it opens names which data is behind and when it was last
updated; when the page recovers the light goes back to green by itself, with
one recovery flash. Clicking the yellow light re-runs the lagging data channels
immediately: the browser never needs a page reload.

## Status messages

The status corner is not only a traffic light. A page — a form above all —
also needs to TELL the operator something there ("unsaved changes", "saved at
14:02", "save failed — retry"), and that is a different thing from a verdict
about the link. The 2026-12-03 ruling put it on the network context: the
family already injects its transport facts (`HK_CONNECTION_PROBE`,
`HK_ENGINE_HEALTH`), so the message lane is the third member of that family,
not a new provider system.

A page posts with `useStatusMessage(source, initial?)`, which returns
`set({ state, text, retry? })` and `clear()`:

```text
const status = useStatusMessage("invoice-form")
dirty  -> status.set({ state: "warning", text: <the page's own localized wording> })
saved  -> status.set({ state: "success", text: <…> })
failed -> status.set({ state: "error", text: String(err), retry: save })
```

- **One row per source.** A source that reports again REPLACES its own row;
  two saves never stack two lines.
- **It dies with the scope.** The row leaves when the setup scope that
  reported it goes (the same per-scope lifetime as `useAutoRefresh`'s lanes
  and `setFooterCenter`), so a navigating page leaves nothing behind.
- **It never paints the light.** The light's colour stays the transport
  verdict plus the page's data freshness. A form saying "unsaved changes" or
  "save failed" must not turn a healthy link amber: the link is fine. A lane
  that really is a link-level fault is a probe fact — report it through
  `HK_CONNECTION_PROBE`, never through this lane.
- **Ownership is per registration, not per source.** If a page remounts (an
  out-in transition, a re-keyed route) while the outgoing page's row is still
  up, the INCOMING registration owns the source: the outgoing scope's
  disposal cannot delete the new row. A handle whose scope has ended is
  inert — `set()` and `clear()` are silent no-ops, never a throw — so an
  async continuation that settles after its page left posts no ghost row.
- **Where it renders.** The messages are rows in the status bar's popover,
  after the stale-data rows: a state dot, the reporter's own localized text
  (capped in width, the full text on hover), and the optional recovery action
  inline. A compact pill (mobile) names the LOUDEST message in its accessible
  name so the corner is not silent on a touched screen — it still does not
  repaint the light. Loudness has one fixed order, `error` > `warning` >
  `success` > `info` (`STATUS_MESSAGE_RANK`); an equal-ranked tie goes to the
  earlier row.
- **Who reads the store.** `HkStatusBar` reads the message store ITSELF, so a
  host that mounts the bar directly (no `HkConnectionStatus` in between) also
  receives page messages; `HkConnectionStatus` reads the same store for the
  bar it composes. A host with its own message source passes
  `statusMessages` — those rows ADD to the store's and WIN on a same-source
  collision. `useStatusMessages()` publishes the read-only view for a host
  that renders bespoke chrome. With an empty store and no prop, today's DOM
  is unchanged.

## The footer centre

A page-level **subject switcher** — one segmented control, or a dropdown when
the options are data-heavy — is delivered to the shell footer's centre slot
through `useActionBar().setFooterCenter`. It is never a column or list placed
above the content that re-renders what sits below it.

`HkConnectionStatus` carries a `centre` slot that renders into the bar's own
centre band (`s-status-bar-center`), for a lane that is not a switcher — a
site identity line, a filing number. The slot is the only supported way to
put anything in that band; it fills a container the bar already renders and
changes no geometry.

**Read the band's geometry off the sheet, not off the word "centre".** Where
a `centre` payload actually lands depends on the side bands, which the
footer's own sheet owns (this page documents the slot, it does not change
the band):

- With both side bands EMPTY — the usual single-lane footer — `left` and
  `right` both grow (`flex: 1`) and the centre band is content-width, so the
  payload sits on the row's midpoint.
- With SIDE CONTENT of unequal width, the side bands grow equally instead:
  the payload is centred inside the space BETWEEN them, not on the row's
  midpoint. A footer whose left side is much wider than its right puts the
  centre payload right of the row's midpoint.
- Below 767 px the bands switch to a shrink layout (`left` and `center`
  shrink, `right` stays at its content width) for the tab strip's own
  collapse, so the payload follows that geometry there.
- A payload that must be midpoint-centred under side content as well needs a
  band-layout change of its own, with measured evidence, rather than the
  `centre` slot.
- The band has no width budget of its own: a payload wider than the space the
  side bands leave is clipped inside the band — the row itself never
  overflows. On a 320 px viewport with both side bands empty the centre band
  is about 296 px of the row, so a longer filing line (a 338 px one, say)
  loses its tail instead of pushing the light or the right cluster aside.
  Keep a `centre` payload to one short atom, or give the band a wrap/scroll
  contract as a separate slice.

The slot is spelled `centre` to match `HkFaceShellFooterSlot.centre`; the
CSS band keeps its own `center` spelling. Reading
`useActionBarFooterCenter()` in the same scope that just ran
`provideActionBar()` returns `undefined` — the footer band must be a child of
whoever provides the bar, never its sibling.

The header's centre slot stays the layout's (sibling sub-views): a page-level
subject switcher does not compete for it.

On phone widths the control keeps its adaptive form (`HkAdaptiveTabs`, or
`HkSelect` with `sheetOnMobile`).

## Known docs debt

- `page-chrome.md` is authored in English first. **Status messages** and **The
  footer centre** are not yet translated into the other eight locales the docs
  tree ships; until the doc-sync slice lands, the non-English pages describe
  the footer without these sections. (The live code fences of this page carry
  no examples, so the parity gate has nothing to hold them to.)

## The hud zone

A view's live **readout** — a scene's frames-per-second tag, a streaming
counter, a job's queue depth — is a third action-bar zone, registered through
`useActionBar().setHud` and read by the layout that renders it through
`useActionBarHud()`. It sits beside the two centre slots rather than competing
with them:

| zone | who registers it | who renders it | seam |
|---|---|---|---|
| header centre | the layout's sibling sub-views | the layout | `useActionBarCenter` |
| footer centre | the page (its subject switcher) | the shell footer band | `useActionBarFooterCenter` |
| hud | the mounted view (its readout) | the layout's own readout area | `useActionBarHud` |

**The layout owns the geometry, not this grammar.** hikari supplies the
channel; where the band goes is the rendering layout's business, because only
the layout knows what else shares that edge. No shipped hikari layout has a
readout area yet (`HkFaceShell` renders no readout zone of its own, and the
admin header has none), so a console page that needs a readout extends that
header first instead of putting the readout in its body. The channel's first
consumer is a host layout — shittim-chest's chat header mounts the readout
cluster beside its other left-edge chrome; that geometry belongs to chest,
and hikari copies the CHANNEL, not the placement.

The band exists only while something registers a readout: `has()` is read
inside the rendering layout's own render, so a readout that registers after
the first render still repaints the band, and a layout with no registration
renders no empty strip. The registration lives exactly as long as the view
that made it, and a later registration REPLACES the earlier one rather than
stacking with it.

A hud entry is an **indicator**, never a control: buttons, menus and anything
else the operator clicks belong in the right-hand cluster (`setActions`), and
a readout is never the only way to reach an action.

## Geometry

The cluster is one row of chrome: every icon button steps the same size ladder
(`useChromeActionSize`), with 16 px glyphs. A flat fixed-size button beside
ladder-sized neighbors reads as a different button family — compose the
cluster from the shared helpers, never hand-pinned sizes.

The labelled create or primary button stands at the height of its icon siblings — the
same rung of the ladder (28 or 32 px) — with a 16 px glyph.

## Reference implementation

hikari supplies the chrome: `HkAdminHeader`'s action row, `HkIconButton`, and
`useChromeActionSize`. Hosts register through the `provideActionBar` /
`useActionBar` composable pair, which renders the slots above; it is the
reference implementation of this grammar.

## Mobile collapse

A button group anchored to the header's center slot or the footer's
center slot collapses on phone-width viewports (<768,
`useBreakpoint().isMobile` — the sheet family's threshold): the strip
becomes a select-style trigger naming the ACTIVE item, and its options
open as a bottom sheet (`HkSelectPanel` with `sheetOnMobile`). One
value contract drives both forms, so `?tab=` deep links survive the
breakpoint. `HkAdaptiveTabs` is the default implementation; dynamic
project-list switchers with bespoke rows (the platform switcher) are
the exempt special case, not the pattern to copy.

## Picker sheets and the pinned search

A dropdown surface (`HkSelectPanel`, under `HkSelect` / `HkMenu` / the chip
pickers) has two content bands, and which band a thing belongs in is not
negotiable:

- **`default` scrolls.** Rows, cards, catalogs — anything that can outgrow
  the surface.
- **`pinnedHeader` does not.** Chrome that must stay reachable while the
  list scrolls: a live-filter search field, first of all. It renders
  outside the scroll region on both form factors — a band under the
  sheet's title row on the phone, the head of the popout column on the
  desktop (whose body then hosts the single scrollbar). A search field
  inside the scrolling content scrolls away with the first swipe and is a
  defect, not a style choice (2026-11-27).

Phone sheets of the picker/menu family hug their content up to **80% of the
viewport**; longer content scrolls inside. A cap tuned for the desktop popout
(`maxHeight`, e.g. `min(18rem, 45dvh)`) never reaches the sheet. The sheet
also stops scroll chaining: a swipe on the grabber, the title row or the
pinned band never drags the page behind it.

## List motion

Whenever list items change — added, removed, re-ranked — the move runs
through hikari's `HkListTransition` (a keyed `TransitionGroup` whose FLIP is
reported to the runtime animation bus), never a hand-rolled tween. One
default for every list-shaped surface (rows, cards, waterfalls): the move
track is 0.3s, enter and leave are 0.15s each and start at the same time as
the move. A host customizes with the `duration` / `enterDuration` /
`leaveDuration` props (CSS times; a lone `duration` derives the halves).
`surface` is the one exception (rows that are windows keep the window
family's entrance/exit timings).

Two standing rules for hosts: a list that lives directly inside a scroll viewport keeps `move` off (the leave ghost is pinned against the nearest positioned ancestor, which in a scrollport is not the visual list box), and a list row never carries `transition: all` — the primitive's tracks take over the row's `transition` for the length of one choreography, and an `all` track would lose its hover face in that window.

A multi picker (`HkAffixPicker` in `multi` mode, `layout="rows"`) builds
nothing in front of the search for its selection: the checked rows wear the
leading check mark and float to the top in catalog order behind a divider; a
tap toggles the row and it glides to or from its slot. `layout="tags"` is the
value-editor shape (a typed value shown per entry) and keeps the tag list
above the search.

## Footer corner text

Text in any of the six header/footer corners (left/center/right ×2) rides
hikari's `HkCornerText`: one instance = one text lane for one corner.

- `align` sets the corner: `start` (left corners) / `center` (the middle
  lane) / `end` (right corners); wrapped rows keep hugging that edge — a
  right-corner lane that wraps stays right-aligned.
- Entries are `nowrap` atoms: the lane wraps BETWEEN entries, never inside
  one (a filing number must not break mid-sequence).
- Default is muted chrome ink (`text-2xs` + 0.6 opacity); `muted: false`
  restores full ink.
- Several rows in one corner (identity line above the filings line) stack
  instances vertically — the fixed 3rem status band holds two text-2xs
  rows.
- An `items` entry is `{ key, text, href? }`: `key` is the stable identity the
  list renderer keys on, `text` is the display string (a filing number, a
  system name, …), and `href` is optional — omit it and the entry renders as a
  plain `<span>`; set it and it renders as a link.
- Entry with `href` always opens in a new tab: `target="_blank"` plus
  `rel="noopener noreferrer"` (the same contract as the filing number — a
  third-party site must never hold a handle on the login page's window). That
  is the component's own behaviour: hosts must not wrap entries in their own
  `<a>`.
- Link entries use `items` + `as="nav"` + `ariaLabel`;
  free-form content (a status chip) rides the default slot, after `items`.

Hosts must not hand-roll `flex-wrap: nowrap` squeeze lanes or let text
paint outside a fixed-height band. Reference implementation: `HkCornerText`.

## Action cluster overflow

When the top-right action cluster would outgrow its wing of the shared balanced header (two equal `1fr` wings, min-content floor, around a shrinkable centre column), trailing actions fold into ONE "…" overflow trigger instead of pushing the centred slot off the middle. `useActionCluster` reads the resolved grid tracks: it folds from the end of the cluster until the end track is no wider than the start track (a fold that never narrows the track is reverted), and it un-folds when room returns — this is not a phone-only rule; any crowded width folds.

Overflow-menu rows carry the action's own glyph where the trigger exposes one (its own icon prop / icon slot / a component-valued `icon` prop) and the exact localized label its tooltip / aria-label already uses (an action with no label never folds). On desktop the menu opens as the usual anchored popout beside the trigger; on phone widths it opens as a bottom sheet (`HkMenu`'s sheet family). Menu order is the fold order, so the rightmost header action reads first. A page's create / primary entry is the last action to fold. Fixed chrome never folds — “fixed” is a POSITION, not a list: the trailing UNLABELED action VNodes (the notification bell, the settings cluster a host passes at the tail of `actions`), the emergency stop and the theme-toggle slot sit outside the foldable list because an unlabeled VNode cannot name a menu row; a LABELED VNode passed in `actions` is by contract a page action and may fold.

Reference implementation: `useActionCluster` + `actionClusterItemFromVNode` (HkAdminHeader uses it directly; hosts with their own header pass their action VNodes and splice `renderOverflow()` after the visible items).
