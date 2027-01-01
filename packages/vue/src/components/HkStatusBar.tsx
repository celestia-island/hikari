import { computed, defineComponent, onBeforeUnmount, ref, watch, type DeepReadonly, type PropType } from "vue";
import { Activity, Wifi, WifiOff, Cable, Monitor, Cog } from "lucide-vue-next";

import { useI18n } from "../i18n/context";
import { HIKARI_FONT_MONO } from "../theme/fontContext";

import HPopover from "./HkPopover";
import { qualityFromLatencyMs, type HkConnectionInfo } from "./HkConnectionInfo";
import { useStatusMessages, type StatusMessage } from "../composables/useStatusMessages";
import { HkCountdownDigit } from "./HkCountdownDigit";
import { HkPlaceholderMarquee } from "./HkPlaceholderMarquee";

/** The rows a host feeds the bar: the reporter's mutable messages OR the
 *  store's read-only view (exactly what `useStatusMessages()` publishes), so
 *  a host never has to copy the list just to hand it over. */
export type HkStatusMessageRow = StatusMessage | DeepReadonly<StatusMessage>;

/** Ceiling for one row's text: the popover sizes the card to its content, so
 *  a pasted stack trace must not grow it past the viewport. The full text
 *  stays reachable through the row's `title`. */
const MESSAGE_TEXT_MAX_PX = 260;

/** ONE detail-row geometry for every label/value row of this popover —
 *  version (panel/engine), stale-lane and extraDetails rows all render
 *  through these three styles.
 *
 *  Vertical: `align-items: baseline`, so label and value share one true
 *  text baseline on every font stack. Plain `center` centers each side's
 *  LINE BOX — but the two sides hit different fonts (CJK label runs inflate
 *  their line box while a Latin-only mono value stays flat), and under
 *  center every such metric difference became a per-row baseline drift:
 *  the 2026-12-20 user screenshot shows labels evenly pitched at one line
 *  height while the values wobbled -2..+1px row by row. Baselines are
 *  engine- and font-independent: exactly equal, always.
 *
 *  Horizontal: ONE geometry for every row family, every row AND the
 *  stale hint capped at one 400px column so every right edge lands
 *  together in every state (render probe: right-edge spread 0.00 in
 *  six locales). The cap is a CAP, not a fixed width — zh-Hans content
 *  measures 308px and is untouched. Timeline the probe pinned down:
 *  at master the stale hint's uncapped sentence drove the card to
 *  475–750px with the fact rows uncapped (stretched to the card
 *  edge, no band); capping the fact rows WITHOUT the hint (the first
 *  cut of this change) exposed a 47–318px empty right band in the
 *  stale state; the hint now shares the 400px column and the band is
 *  0.00. (The retired `space-between` + `min-width: 72px` variant was
 *  contract noise, not a second look: the label's auto margin already
 *  absorbed all positive free space before justify-content could split
 *  it, and `min-width: 72px` only widened an invisible label box —
 *  visible geometry measured identical on both variants; its one
 *  measurable effect was squeezing a long value's ellipsis box under
 *  width pressure, dropped with the variant.)
 *  MUT:statusbar-drift MUT:statusbar-cap
 *
 *  Icons opt OUT of the baseline group (`align-self: center` — an SVG's
 *  baseline is its bottom margin edge, which would hang the glyph above
 *  the caps). */
const DETAIL_ROW_STYLE = {
  display: "flex",
  alignItems: "baseline",
  // 8px so the label column lands at 16px icon cell + 8 = 24px on every
  // row, the heading row included (2026-12-31 user report: the labels
  // did not share one left edge — the heading's wider wifi glyph and its
  // 9px gap started "已连接" 5px right of the detail labels).
  gap: "8px",
  maxWidth: "400px",
} as const;
/** Detail-row icon/glyph wrapper: centered against the line; the row's
 *  width pressure goes to the value cell (min-width: 0) — this wrapper
 *  and the label (flex-shrink: 0) never shrink. No overflow was
 *  reachable at the 300px floor or the 400px cap across the longest
 *  locale labels (probe: scrollWidth == clientWidth throughout).
 *  MUT:statusbar-shrink */
const DETAIL_ICON_STYLE = {
  opacity: 0.5,
  flexShrink: 0,
  // ONE 16px icon column for every icon of this card, so the label
  // column shares one left edge (see DETAIL_ROW_STYLE's gap comment).
  width: "16px",
  display: "inline-flex",
  alignItems: "flex-end",
  justifyContent: "center",
  // Optically centred on the row's TEXT, not on the row box: CJK ink
  // draws low inside its (font-metric-sized) line box, so the plain
  // row-box centre this cell used before read as "icon too high" against
  // the labels (2026-12-31 user report). Anchoring on the BASELINE —
  // the row's one font-independent reference, already shared by label
  // and value — with the glyph's -0.12em bottom margin hangs the icon's
  // centre on baseline − 0.38em: the ideographic em centre, the same
  // optical band HkPageHeader's text-box trim centres on. No per-font
  // nudge anywhere (see MUT:phx-chip-nudge for why none can work).
  // MUT:statusbar-shrink
  alignSelf: "baseline",
} as const;
/** Heading-row icon cell: the SAME 16px column as the detail rows (the
 *  2026-12-29 ruling's ~9px status-word gap is kept as (16−14)/2 + 8).
 *  Plainly centred, NOT baseline-anchored: a baseline item inside this
 *  centre-aligned row would detach from the heading's optical band. */
const HEADING_ICON_STYLE = {
  flexShrink: 0,
  width: "16px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
} as const;
/** Detail-row label: fixed gap after the icon, value right-aligned. */
const DETAIL_LABEL_STYLE = {
  opacity: 0.5,
  flexShrink: 0,
  marginRight: "auto",
} as const;
/** Title-row metadata column: the latency chip on top and the compact
 *  protocol · network sentence right under it. The auto margin parks the
 *  column on the row's right edge; the 400px family cap keeps it from
 *  competing with long status words, and the 45vw ceiling lets the column
 *  give room back on narrow phones instead of forcing a wrap. The region
 *  segment owns truncation (see TRANSPORT_REGION_STYLE), the protocol
 *  tier stays whole. */
const STATUS_META_STYLE = {
  marginLeft: "auto",
  display: "inline-flex",
  flexDirection: "column",
  alignItems: "flex-end",
  justifyContent: "center",
  gap: "1px",
  minWidth: 0,
  maxWidth: "min(200px, 45vw)",
  textAlign: "right",
  fontWeight: 400,
  lineHeight: 1.25,
} as const;
/** The second metadata line: protocol tier · network region, baseline
 *  aligned, on one line. The protocol participates in the row's warning
 *  tint only while a probe is in flight; the region segment shrinks and
 *  ellipsizes (the full sentence stays on the line's native title). */
const TRANSPORT_LINE_STYLE = {
  display: "inline-flex",
  alignItems: "baseline",
  justifyContent: "flex-end",
  minWidth: 0,
  maxWidth: "100%",
  fontSize: "0.6875rem",
  fontWeight: 400,
  lineHeight: 1.35,
  whiteSpace: "nowrap",
} as const;
const TRANSPORT_REGION_STYLE = {
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

/**
 * HkStatusBar — connection + version status pill for app footers.
 * (Upstreamed from shittim-chest's plana-legacy layer.)
 *
 * A traffic-light dot plus a two-column-grid version block (panel row,
 * engine row). Hovering/tapping the pill opens an HPopover whose title
 * row is ALWAYS a definite state (Ready/Connected/Connecting/Disconnected)
 * followed by the version rows — both render with or without probe facts
 * (2026-10-17 user direction: the popover must never sit on a perpetual
 * "fetching" placeholder, and the versions show up front). The quality
 * icon, retry countdown and extra rows join once the probe supplies them;
 * the latency chip and the protocol · network summary stack on the title
 * row's right edge (latency first, protocol · region underneath) instead
 * of spending two standalone detail rows.
 * With `compact` the pill collapses to the BARE DOT only (mobile
 * logged-in footers) — no inline status text next to the light; that
 * label is a standing user directive (asked to be removed repeatedly,
 * re-introduced once by an upstreaming wave and reported again on
 * 2026-08-25). The state stays reachable via the tap popover and the
 * compact-mode aria-label; the version rows likewise move into the
 * popover. `inlineVersions` opts a compact host back INTO the inline
 * version rows (wide module-page footers): the sheet restores them and
 * folds them away again below 1024px, so the narrow-screen contract of
 * `compact` is untouched.
 *
 * Styling rides the shared `s-status-bar*` classes from
 * `styles/admin-tokens.scss` (the `[data-compact]` rules hide the inline
 * version block); everything else is inline.
 *
 * The two version values (panel row, engine row) are merged ONCE from
 * the raw facts via hkMergeVersionDisplay — the single set-based,
 * duplicate-free-by-construction rule for the whole family — and each
 * renders in an HkVersionValue cell: static text that hands its paint
 * over to the shared HkPlaceholderMarquee scrolling window when a long
 * branch identity outgrows the cell (2026-10-11 user direction).
 */
/** Locale-aware region name: the political-name i18n keys first (they
 * carry the deliberate political naming per language, e.g. zh-Hans
 * 中国台湾 for TW), Intl.DisplayNames as the generic fallback, raw code
 * last. Replaces a hardcoded Chinese-only map that showed 中国大陆 to
 * English/French/... users regardless of their locale. (Upstreamed from
 * shittim-chest's plana-legacy layer.) */
function regionDisplayName(
  region: string,
  locale: string,
  t: (key: string, fallback?: string) => string,
): string {
  if (!region) return region;
  const keyed = t(`hikari::statusBar.region.${region}`, "");
  if (keyed) return keyed;
  try {
    const name = new Intl.DisplayNames([locale], { type: "region" }).of(region);
    if (name && name !== region) return name;
  } catch {
    // Intl.DisplayNames unsupported, or invalid locale/region code.
  }
  return region;
}

function fmtClock(epoch: number): string {
  // Epoch 0 = "never polled successfully": an em dash reads as absence, a
  // rendered 1970 timestamp would read as a bug.
  if (!epoch) return "—";
  try {
    return new Date(epoch).toLocaleTimeString(undefined, { hour12: false });
  } catch {
    return "—";
  }
}

/** The latency chip's ink. It rides the family's ONE latency ladder
 *  (`qualityFromLatencyMs`, the same rule the probe's own verdict uses):
 *  `<= 120` and `<= 350` are readable, `<= 900` earns the warning tint,
 *  and only a genuinely `poor` round-trip (> 900ms) wears the error tint —
 *  a 100ms panel over a slow uplink is not a fault. `null` (no
 *  measurement) stays muted. */
function latencyColor(ms: number | null): string {
  if (ms === null) return "var(--hi-color-muted, rgb(var(--color-muted)))";
  const quality = qualityFromLatencyMs(ms);
  if (quality === "excellent" || quality === "good") {
    return "var(--hi-color-success-fg, rgb(var(--color-success)))";
  }
  if (quality === "fair") return "var(--hi-color-warning-fg, rgb(var(--color-warning)))";
  // unknown carries no verdict (a non-finite / negative measurement) —
  // muted, never the error ink.
  if (quality === "unknown") return "var(--hi-color-muted, rgb(var(--color-muted)))";
  return "var(--hi-color-danger-fg, rgb(var(--color-error)))";
}

/**
 * How loud each message state is, for the compact pill's accessible name:
 * `error` outranks `warning` outranks `success` outranks `info`. Ties resolve
 * to the EARLIER row (a source that has already spoken keeps the mic).
 *
 * This ranking is display only. It never reaches the traffic light — a
 * message's state is row detail, never a verdict about the link (see the
 * `statusMessages` prop). */
export const STATUS_MESSAGE_RANK: Record<StatusMessage["state"], number> = {
  info: 0,
  success: 1,
  warning: 2,
  error: 3,
};

/** The dot colour of one status-message state. A message's state is a row
 *  detail — the traffic light's own colour never reads this map (see the
 *  `statusMessages` prop). */
const messageStateColor: Record<StatusMessage["state"], string> = {
  info: "rgb(var(--color-text-tertiary, var(--color-text-secondary, 128 128 128)))",
  success: "var(--hi-color-success-fg, rgb(var(--color-success)))",
  warning: "var(--hi-color-warning-fg, rgb(var(--color-warning)))",
  error: "var(--hi-color-danger-fg, rgb(var(--color-error)))",
};

/**
 * The popover rows for this render: the store's rows, then the host's own
 * (a same-source host row REPLACES the store's, so one source is one row).
 * A pure function of both inputs, so the rule is testable without a mount.
 */
export function mergeStatusMessages(
  stored: readonly StatusMessage[],
  extra: readonly HkStatusMessageRow[] | undefined,
): HkStatusMessageRow[] {
  if (!extra || extra.length === 0) return stored.slice();
  const bySource = new Map<string, HkStatusMessageRow>();
  // A host row REPLACES the store's row in PLACE (a Map keeps the first
  // insertion position), so the array order stays registration order — which
  // is what the tie rule in the compact name reads. Appending the host row
  // instead would let a host's message jump ahead of a store row it tied
  // with.
  for (const row of stored) bySource.set(row.source, row);
  for (const row of extra) bySource.set(row.source, row);
  return Array.from(bySource.values());
}

/** The row's own state dot colour — the row's marker, never the light's. */
function qualityIcon(quality: string, tier: string, isLocalhost: boolean, size: number) {
  if (isLocalhost) return <Cable size={size} />;
  if (quality === "excellent" || quality === "good" || quality === "fair") return <Wifi size={size} />;
  if (quality === "unknown") return <Wifi size={size} style={{ opacity: 0.4 }} />;
  return <WifiOff size={size} />;
}

/**
 * One git identity atom: a commit, optionally labeled by its branch.
 * `feat/x:770f625`, the legacy `feat/x::770f625`, and a bare `770f625`
 * all carry the SAME commit — the commit IS the identity (2026-10-08
 * family direction); branch labels are names for it.
 */
export interface HkVersionIdentity {
  branch?: string;
  commit: string;
}

/** `<branch>:<hash7..40>` / legacy `<branch>::<hash>` / bare `<hash>`.
 * Both separators count: the family narrowed `::` → `:` on 2026-10-11
 * and transition-window binaries still speak either shape. Non-git
 * tokens (retired Crockford chunk stamps like `EDW62Q`) carry no commit
 * and return undefined — they can never be "already shown". */
const STAMP_RE = /^(\S+?):+([0-9a-f]{7,40})$/i;
const BARE_COMMIT_RE = /^[0-9a-f]{7,40}$/i;

export function hkParseIdentity(token: string | undefined): HkVersionIdentity | undefined {
  if (!token) return undefined;
  const labeled = token.match(STAMP_RE);
  if (labeled) return { branch: labeled[1], commit: labeled[2].toLowerCase() };
  if (BARE_COMMIT_RE.test(token)) return { commit: token.toLowerCase() };
  return undefined;
}

/**
 * Canonical display merge for a `<version line> + <build stamp>` pair —
 * the ONE rule every identity surface consumes (status bar rows, the
 * hosts' About dialogs; import this instead of re-deriving it). The two
 * inputs are independent facts (the served version line and the
 * client/stamp), so a plain concatenation can print the same commit
 * twice.
 *
 * The merge is SET-BASED and therefore duplicate-free BY CONSTRUCTION:
 * every whitespace token of the version line, then the stamp, is keyed —
 * git tokens by their commit (case-folded, separator-agnostic), non-git
 * tokens by their raw text — and a key already in the set is dropped.
 * No pair of inputs, in either separator generation, can render one
 * identity twice. A stamp whose commit the version line already names
 * adds nothing (the 2026-10-11 seam: single-colon line against legacy
 * `::` stamp and vice versa); a DIFFERENT commit always stays visible,
 * because that drift IS the stale-embed signal.
 */
export function hkMergeVersionDisplay(version: string, hash?: string): string {
  const seen = new Set<string>();
  const out: string[] = [];
  const keyOf = (token: string): string => {
    const id = hkParseIdentity(token);
    return id ? `c:${id.commit}` : `t:${token.toLowerCase()}`;
  };
  for (const token of version.trim().split(/\s+/)) {
    if (!token) continue;
    const key = keyOf(token);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(token);
  }
  const stamp = hash?.trim();
  if (stamp) {
    const key = keyOf(stamp);
    if (!seen.has(key)) out.push(stamp);
  }
  return out.join(" ");
}

/**
 * One version value cell: the static text plus the shared
 * HkPlaceholderMarquee layered over it (the upstream overflow strategy,
 * consumed as-is — nothing is re-invented here). While the text fits,
 * the static layer shows and the marquee stays a hidden measuring
 * probe; once it overflows the window (long branch names), the static
 * layer turns into a transparent layout ghost (opacity, so the text
 * stays in the a11y tree; `title` keeps the hover copy) and the marquee
 * scrolls the text like a storefront sign. Pure-CSS compositor motion;
 * reduced-motion users get a parked first copy (the component's own
 * media handling).
 */
const HkVersionValue = defineComponent({
  name: "HkVersionValue",
  props: { text: { type: String, required: true } },
  setup(props) {
    const overflowing = ref(false);
    return () => (
      <span
        class="s-status-bar-version"
        data-overflowing={overflowing.value || undefined}
        title={props.text}
      >
        <span class="s-status-bar-version__static">{props.text}</span>
        <HkPlaceholderMarquee
          text={props.text}
          onOverflowChange={(v: boolean) => { overflowing.value = v; }}
        />
      </span>
    );
  },
});

export const HkStatusBar = defineComponent({
  name: "HkStatusBar",
  props: {
    version: { type: String, default: "0.1.0" },
    engineVersion: { type: String as PropType<string | null>, default: null },
    panelBuildHash: { type: String as PropType<string | undefined>, default: undefined },
    engineBuildHash: { type: String as PropType<string | undefined>, default: undefined },
    connectionStatus: {
      type: String as PropType<
        "connected" | "degraded" | "reconnecting" | "disconnected" | "connecting" | "idle"
      >,
      default: "disconnected",
    },
    connectionInfo: {
      type: Object as PropType<HkConnectionInfo | null>,
      default: null,
    },
    standalone: { type: Boolean, default: true },
    /** Collapse the tag to the bare traffic-light dot (mobile logged-in
     *  footers where the centered tab strip needs the width). NO inline
     *  status text renders next to the dot (standing user directive);
     *  the connection state rides the aria-label, and the version rows
     *  move into the hover/tap popover. */
    compact: { type: Boolean, default: false },
    /** Keep the version rows INLINE even when `compact` (module-page
     *  footers that share the band with a centered switcher but are wide
     *  enough to afford them: the dot stays, the versions come back).
     *  The shared sheet folds the rows away again below 1024px, where
     *  the switcher's width wins — so the popover/aria fallback of
     *  `compact` remains the narrow-screen behavior unchanged. Without
     *  `compact` this prop is a no-op (the rows already render). */
    inlineVersions: { type: Boolean, default: false },
    onRetry: { type: Function as PropType<() => void>, default: undefined },
    latencyMs: { type: Number, default: null },
    // The sentinel tier "none" suppresses the protocol · network summary
    // under the latency chip — for hosts whose panel is local (the
    // desktop shell: "connected" there only means the local face is up,
    // so neither a transport protocol nor a network region is a fact
    // about the link).
    transportTier: { type: String as PropType<string>, default: undefined },
    attemptNumber: { type: Number, default: undefined },
    countdown: { type: Number, default: undefined },
    /**
     * Optional extra rows appended to the connection-info popover (after
     * the version rows and below the title's protocol/network summary):
     * host-supplied label/value pairs with a prebuilt icon vnode each —
     * the same loose-icon contract as the auth kit's channel rows.
     * Rows grow with their content but cap at 400px; values past the cap
     * ellipsize (full text rides the native title). Lets a host surface
     * stage endpoints (gateway, registry…) inside the popover without
     * forking the component.
     */
    extraDetails: {
      type: Array as PropType<
        Array<{ key: string; icon?: unknown; label: string; value: string }>
      >,
      default: undefined,
    },
    /**
     * The page's data-freshness verdict, from the freshness store
     * (`useDataFreshness`) the page's polling lanes report to. `undefined`
     * (the default) means "no page data verdict" and leaves the light
     * exactly as the transport says — hosts that pass nothing keep today's
     * DOM and behaviour.
     *
     * `stale` while the link is up paints the dot YELLOW: the 2026-12-03
     * ruling retired the per-page refresh button, so this light is the one
     * user-visible signal that a page stopped following its data. The
     * transport verdict outranks it (a disconnected link is red, a
     * connecting one yellow) — a stale verdict only ever shows on a
     * connected light.
     */
    dataStatus: {
      type: String as PropType<"idle" | "fresh" | "stale">,
      default: undefined,
    },
    /** The stale lanes' names, for the popover's detail rows (at most three
     *  render; the rest fold into a "+N" line). */
    dataLanes: {
      type: Array as PropType<Array<{ key: number; label: string; lastOkAt: number }>>,
      default: undefined,
    },
    /** Clicking a YELLOW (stale-data) light re-runs the stale lanes. The
     *  light itself is the button: there is no second refresh affordance. */
    onRefreshData: { type: Function as PropType<() => void>, default: undefined },
    /**
     * EXTRA status messages for the popover rows AFTER the stale-lane rows:
     * one state dot, the reporter's own localized text, and — when the
     * reporter supplied one — an inline recovery action.
     *
     * The bar reads the `useStatusMessage` store ITSELF (a page body posts
     * into a module store; this footer has no ancestor relation to it), so a
     * host that mounts `HkStatusBar` directly needs to pass nothing at all.
     * This prop exists to ADD rows the store does not hold — a host with its
     * own message source — and it wins over the store on a same-source
     * collision. `undefined` (the default) renders only the store's rows;
     * with an empty store that is today's DOM exactly.
     *
     * These rows NEVER touch the traffic light. A message is words, not a
     * verdict (2026-12-03 ruling): an `error` message from a form ("save
     * failed") must leave a healthy link GREEN, because the link is fine.
     * A genuine link-level fault belongs to the probe, not to this lane.
     * The compact pill's accessible name names the loudest message so the
     * corner is not silent on a touched screen — still without repainting.
     */
    statusMessages: {
      type: Array as PropType<readonly HkStatusMessageRow[] | undefined>,
      default: undefined,
    },
  },
  setup(props, { slots }) {
    // The message lane lives in a module store, not in the tree: a page body
    // posts through `useStatusMessage` and this footer (owned by the shell)
    // has no ancestor relation to that page. Reading it HERE is what makes a
    // host that mounts HkStatusBar directly receive messages at all — the
    // host-mounts-the-bar-alone shape. `HkConnectionStatus` reads the same store
    // for the bar it composes; a host passing `statusMessages` adds rows on
    // top (its row wins for the same source).
    const statusStore = useStatusMessages();
    /** The popover rows for this render: the store's, plus the host's own
     *  (a same-source host row replaces the store's). Both the rows and the
     *  compact pill's accessible name read THIS one list, so the name can
     *  never speak a row the popover does not show. */
    const statusRows = computed<readonly HkStatusMessageRow[]>(() =>
      mergeStatusMessages(statusStore.messages.value, props.statusMessages),
    );
    const popupOpen = ref(false);
    const anchorRef = ref<HTMLElement | null>(null);
    let closeTimer: ReturnType<typeof setTimeout> | null = null;
    // Tap-vs-gesture discrimination for the touch activation path below.
    let touchStartedAt = 0;
    let touchStartX = 0;
    let touchStartY = 0;
    // Whether the CURRENTLY open popover was opened by a touch tap
    // (instead of a mouse hover). Touch has no hover model, so such a
    // popover must close on an outside tap rather than on mouseleave —
    // otherwise it would hang open forever on phones.
    const touchOpenedPopover = ref(false);

    /** The page's data verdict. Only a CONNECTED link can wear it: a dead
     *  link is red, a connecting one amber, and both outrank "my data is
     *  old" (there is no fresher data to be had over a broken link). */
    function dataStale(): boolean {
      return props.dataStatus === "stale";
    }

    const dotColorMap: Record<string, string> = {
      connected: "var(--hi-color-success-fg, rgb(var(--color-success)))",
      connecting: "var(--hi-color-warning-fg, rgb(var(--color-warning)))",
      reconnecting: "var(--hi-color-warning-fg, rgb(var(--color-warning)))",
      // Degraded (2026-12-27): the link answers, but badly (a fallback
      // lane won, or the round-trip is poor). The same warning amber a
      // connecting link wears, in a different WORD — red is reserved for
      // "no lane works at all", which is why every host that used to paint
      // this case red now reads a yellow light instead of a false alarm.
      degraded: "var(--hi-color-warning-fg, rgb(var(--color-warning)))",
      disconnected: "var(--hi-color-danger-fg, rgb(var(--color-error)))",
      // Idle (2026-10-17 user direction): the shell is alive but has no
      // session — the login page's resting light. Neutral gray, not red:
      // red means FAULT, and "not yet logged in" is not a fault.
      idle: "rgb(var(--color-text-tertiary, var(--color-text-secondary, 128 128 128)))",
      // Stale page data on a healthy link (2026-12-03): the transport is
      // fine, the PAGE stopped following — the same warning amber a
      // connecting link wears, because both mean "do not trust what you
      // see yet, it is retrying".
      staleData: "var(--hi-color-warning-fg, rgb(var(--color-warning)))",
    };

    // ── Recovery flash ─────────────────────────────────────────────
    // One soft green background blink when the light RETURNS to green
    // after a drop (reconnecting/connecting/disconnected → connected).
    // The FIRST connect of the component's life stays quiet: the flash
    // acknowledges a connection the user saw go down, it is not an
    // open-time announcement (hosts used to fire a toast for exactly
    // this moment; the light now owns that feedback, quietly).
    // `seenConnected` seeds from the initial prop so a component that
    // mounts while already connected still counts as established and a
    // LATER drop/recover pair flashes.
    const RECOVER_FLASH_MS = 1200;
    // "Green" is the WHOLE verdict: a healthy link AND fresh page data. The
    // flash therefore acknowledges both kinds of recovery — a dropped
    // connection coming back, and a stale page catching up. Two consequences
    // are deliberate: a reconnect that both starts and ends inside a stale
    // spell never turns green, so it does not flash; and the first-connect
    // quiet rule reads the same verdict, so a page that is already behind at
    // mount earns its flash the first time it turns green.
    const lightGreen = () => props.connectionStatus === "connected" && dataStale() === false;
    const seenConnected = ref(lightGreen());
    const recovering = ref(false);
    let recoverTimer: ReturnType<typeof setTimeout> | null = null;

    watch(() => lightGreen(), (isGreen) => {
      if (!isGreen) return;
      const wasEstablished = seenConnected.value;
      seenConnected.value = true;
      if (!wasEstablished) return;
      if (recoverTimer) clearTimeout(recoverTimer);
      recovering.value = true;
      recoverTimer = setTimeout(() => {
        recovering.value = false;
        recoverTimer = null;
      }, RECOVER_FLASH_MS);
    });

    onBeforeUnmount(() => {
      if (recoverTimer) clearTimeout(recoverTimer);
    });

    function onTagEnter() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      popupOpen.value = true;
    }
    function closePopover() {
      popupOpen.value = false;
      // Clear the touch-origin marker on EVERY close path so hybrid
      // devices never carry it into a later hover-open popover.
      touchOpenedPopover.value = false;
    }
    function onTagLeave() {
      closeTimer = setTimeout(() => { closePopover(); }, 250);
    }
    function onPopupEnter() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    }
    function onPopupLeave() {
      closePopover();
    }
    // Belt-and-braces echo guard: preventDefault stops the synthesized
    // mouse chain on every mainstream engine, but should one slip
    // through anyway, a synthetic click must never double-fire the
    // retry behind a touch tap. Real user clicks always arrive later
    // than this short window.
    let touchEchoGuardUntil = 0;
    /** Modes whose light answers a click with a TRANSPORT retry: only the
     *  states in which no lane is working. A healthy link needs none, the
     *  resting idle shell is not a fault, and a DEGRADED link works — it is
     *  merely slow — so a click there only opens the card (a silent retry
     *  would look like a dead control doing invisible work, and a retry
     *  cannot improve a link that already answered). */
    function retryOnClick(): boolean {
      return props.connectionStatus === "disconnected"
        || props.connectionStatus === "connecting"
        || props.connectionStatus === "reconnecting";
    }

    function onTagClick() {
      if (Date.now() < touchEchoGuardUntil) return;
      // A YELLOW light on a connected link means the PAGE stopped
      // following: the click re-runs the stale data lanes (the retired
      // refresh button's job, now invisible until it is needed) and opens
      // the popover, so the operator SEES which lane is behind and when it
      // last followed instead of a dot that appears to ignore them.
      if (props.connectionStatus === "connected" && dataStale()) {
        popupOpen.value = true;
        props.onRefreshData?.();
        return;
      }
      // Idle is a SETTLED resting state ("shell alive, no session"), not
      // a fault — clicking the gray light must not fire a silent retry
      // (R3 catch: it looked like a dead control doing invisible work).
      // Degraded joins that settled set (2026-12-27): the link works, so
      // there is nothing for a retry to prove.
      if (retryOnClick()) {
        props.onRetry?.();
      }
    }

    // Popover retry button: the echo guard applies here too — a late
    // synthetic click following the touch activation that opened the
    // popover must not double-fire the retry through the button.
    function onRetryButtonClick() {
      if (Date.now() < touchEchoGuardUntil) return;
      // The row only renders for a disconnected link; the gate spells that
      // out so the control can never retry a live (connected/degraded) or
      // resting (idle) light.
      if (props.connectionStatus === "disconnected") {
        props.onRetry?.();
      }
    }

    // A status message's inline recovery action. It runs the REPORTER's own
    // callback (a form re-running its save), never the transport retry: the
    // message lane carries no verdict about the link, so a stranded row's
    // fix belongs to the page that posted it. Same echo guard as above.
    function onMessageRetryClick(retry: (() => void) | undefined) {
      if (Date.now() < touchEchoGuardUntil) return;
      retry?.();
    }

    /** The loudest message's state, for the compact pill's accessible name:
     *  an operator on a phone never sees the popover body without a tap, and
     *  a corner that is completely silent about a failed save is a defect.
     *  This only SPEAKS the message — it never reaches the dot's colour. */
    function loudestMessageState(): StatusMessage["state"] | null {
      let loudest: StatusMessage["state"] | null = null;
      // Strictly greater: an equal-ranked later row does NOT take over, so
      // the first of the ties speaks (the earlier reporter's wording).
      for (const message of statusRows.value) {
        if (loudest === null || STATUS_MESSAGE_RANK[message.state] > STATUS_MESSAGE_RANK[loudest]) {
          loudest = message.state;
        }
      }
      return loudest;
    }

    // ── Touch activation ────────────────────────────────────────────
    // Mobile tap-to-retry used to ride the SYNTHESIZED mouse chain
    // (touchend → mouseenter → click → mouseleave), which browsers may
    // reorder or drop around mid-gesture DOM mutations — the popover
    // flashing open could swallow the very click that should have
    // re-triggered the reconnect. The pointer path now OWNS taps:
    // preventDefault stops the synthesis entirely, so one touchend
    // performs the action deterministically. Mouse hover and keyboard
    // behavior are untouched.
    function onTouchStart(e: TouchEvent) {
      const t0 = e.touches[0];
      if (!t0) return;
      touchStartedAt = Date.now();
      touchStartX = t0.clientX;
      touchStartY = t0.clientY;
    }

    // A canceled gesture (palm, system gesture edge, incoming call)
    // invalidates the pending tap bookkeeping.
    function onTouchCancel() {
      touchStartedAt = 0;
    }

    function onTouchEnd(e: TouchEvent) {
      // Only single-finger taps count; continuation touches of
      // multi-finger gestures fall through untouched.
      if (e.touches.length > 0) return;
      const t0 = e.changedTouches[0];
      if (!t0 || touchStartedAt === 0) return;
      // A scroll/flick that happens to end over the element is not a
      // tap: require near-zero travel and a short press.
      const moved = Math.hypot(t0.clientX - touchStartX, t0.clientY - touchStartY);
      const heldMs = Date.now() - touchStartedAt;
      touchStartedAt = 0;
      if (moved > 12 || heldMs > 900) return;
      if (e.cancelable) e.preventDefault();

      if (popupOpen.value && touchOpenedPopover.value) {
        // Tapping again toggles the details popover closed. The echo
        // guard re-arms here too: a late synthetic click after this
        // close must not fire an unguarded retry.
        closePopover();
        touchEchoGuardUntil = Date.now() + 400;
        return;
      }
      touchOpenedPopover.value = true;
      popupOpen.value = true;
      // The whole point: a red light answers a tap with an immediate
      // reconnect attempt plus visible feedback — the popover shows the
      // probing/retrying rows instead of leaving a seemingly dead dot.
      // The echo guard arms only AFTER the real activation so it blocks
      // late synthetic clicks, never the tap itself.
      onTagClick();
      touchEchoGuardUntil = Date.now() + 400;
    }

    return () => {
      const { t, locale } = useI18n();
      const info = props.connectionInfo;
      const latency = props.latencyMs ?? info?.latencyMs ?? null;
      const mode = props.connectionStatus;
      const tier = props.transportTier ?? info?.tier ?? "ws";
      const attempt = props.attemptNumber ?? info?.attemptNumber ?? 0;
      const countdown = props.countdown ?? info?.countdown ?? 0;

      const tierLabelKey = `hikari::statusBar.tier.${tier}`;
      // The stale verdict only paints a CONNECTED light (see dataStale).
      const stale = mode === "connected" && dataStale();
      // The dot's colour key: stale data reuses the data table under its
      // own entry so the transport verdict keeps its own mapping.
      const dotMode = stale ? "staleData" : mode;
      const statusText = mode === "idle" ? t("hikari::statusBar.idle", "Ready")
        : stale ? t("hikari::statusBar.staleData", "Connected · data out of date")
        : mode === "connected" ? t("hikari::statusBar.connected", "Connected")
        : mode === "degraded" ? t("hikari::statusBar.degraded", "Connection degraded")
        : mode === "reconnecting" || mode === "connecting" ? t("hikari::statusBar.connecting", "Connecting...")
        : t("hikari::statusBar.disconnected", "Disconnected");

      // The page's posted status messages (useStatusMessage): the STORE's
      // rows (a page body posts into a module store this footer has no
      // ancestor relation to) merged with the host-supplied prop, which wins
      // on a same-source collision. They are POPOVER ROWS ONLY: none of them
      // ever reaches dotMode, the status word or the stale verdict below — a
      // form's failure is not a statement about the link (2026-12-03).
      const statusMessages = statusRows.value;
      const loudest = loudestMessageState();

      const connecting = mode === "reconnecting" || mode === "connecting";
      // The title row's metadata column: the latency chip and, directly
      // under it, the protocol tier · network region sentence. Those two
      // used to be standalone detail rows; the summary keeps the same
      // tier labels and the same region/ASN/localhost facts, only packed
      // into one line. "none" (local panel) and "unknown" (inert shell)
      // are sentinels with no transport facts — they suppress the whole
      // line.
      const showTransport = Boolean(info && tier !== "none" && tier !== "unknown");
      const protocolText = showTransport
        ? connecting
          ? t("hikari::statusBar.probing", "Probing...")
          : t(tierLabelKey, tier)
        : "";
      const networkParts: string[] = [];
      if (showTransport && info) {
        const regionName = regionDisplayName(info.region, locale, t);
        if (regionName) networkParts.push(regionName);
        if (info.asn != null) networkParts.push(`AS${info.asn}`);
        if (info.isLocalhost) networkParts.push(t("hikari::statusBar.local", "Local"));
      }
      const networkText = networkParts.join(" · ");
      const transportText = [protocolText, networkText].filter(Boolean).join(" · ");
      const hasMeta = latency !== null || transportText.length > 0;
      // Recovery actions (2026-10-11 user direction): the old bottom
      // hairline row stacked a built-in "Reconnect now" button beside the
      // host's own refresh icon — on an outage the popover read as TWO
      // buttons doing one job. The built-in labelled button is RETIRED:
      // the traffic light itself already retries on click/tap, and hosts
      // append their single recovery action (e.g. a manual page refresh)
      // through the `actions` slot. The cluster now rides the FIRST
      // popover row's right side — status text left, actions right — so
      // no extra row of vertical space is spent on it.
      // Gate the cluster on RENDERED content, not on the slot function's
      // existence: HkConnectionStatus forwards `actions` unconditionally,
      // so a function-existence gate would paint an empty cluster in the
      // connected state for every host that passed no #actions.
      const actionVnodes = slots.actions?.();
      const hasHostActions = Array.isArray(actionVnodes)
        ? actionVnodes.length > 0
        : Boolean(actionVnodes);
      const hasActionsRow = hasHostActions;

      const pv = hkMergeVersionDisplay(props.version, props.panelBuildHash);
      const ev = props.engineVersion;
      // Version block: panel version on the first row, engine version on
      // the second. The value container is a two-column grid (label column
      // + value column), so both rows share one true left edge — no
      // separator, no mid-token wrapping, at any footer width. Each value
      // cell is an HkVersionValue: merged ONCE above (set semantics — see
      // hkMergeVersionDisplay), rendered once, marquee-scrolled only when
      // the identity outgrows the window.

      const tagClass = [
        "s-status-bar-tag",
        connecting ? "s-status-bar-tag-reconnecting" : "",
        recovering.value ? "s-status-bar-tag-recovered" : "",
      ].filter(Boolean).join(" ");

      const inner = (
        <>
          <span
            ref={anchorRef}
            class={tagClass}
            data-compact={props.compact || undefined}
            data-inline-versions={props.compact && props.inlineVersions ? "true" : undefined}
            role="button"
            tabindex={0}
            aria-label={props.compact
              ? `${statusText} · ${pv}${ev ? ` · ${hkMergeVersionDisplay(ev, props.engineBuildHash)}` : ""}${loudest ? ` · ${statusMessages.find((m) => m.state === loudest)?.text ?? ""}` : ""}`
              : undefined}
            onMouseenter={onTagEnter}
            onMouseleave={onTagLeave}
            onClick={onTagClick}
            onTouchstart={onTouchStart}
            onTouchend={onTouchEnd}
            onTouchcancel={onTouchCancel}
            onKeydown={(e: KeyboardEvent) => {
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTagClick(); }
            }}
            style={{
              position: "relative", zIndex: 51,
            }}
          >
            <span class="s-status-bar-dot" style={{
              background: dotColorMap[dotMode] ?? dotColorMap.disconnected,
            }} />
            <span class="s-status-bar-tag-value">
              <span class="s-status-bar-tag-label">{t("hikari::statusBar.panel", "Panel")}</span>
              <HkVersionValue text={pv} />
              {ev && (
                <>
                  <span class="s-status-bar-tag-label">{t("hikari::statusBar.engine", "Engine")}</span>
                  <HkVersionValue text={hkMergeVersionDisplay(ev, props.engineBuildHash)} />
                </>
              )}
            </span>
          </span>

          <HPopover
            modelValue={popupOpen.value}
            onUpdate:modelValue={(v: boolean) => { popupOpen.value = v; }}
            placement="top-start"
            backdrop={false}
            // Touch has no hover model: a tap-opened popover would only
            // close via the mouseleave timer that never fires, so it
            // dismisses on an outside tap instead. Hover-opened
            // (desktop) popovers keep the leave-timer semantics.
            closeOnBackdrop={touchOpenedPopover.value}
            anchorRef={anchorRef.value}
            title={t("hikari::statusBar.panel")}
          >
            <div
              data-status-bar-card
              onMouseenter={onPopupEnter}
              onMouseleave={onPopupLeave}
              style={{
                // 300px default floor (2026-10-11 user direction: the
                // version rows read cramped at the old 220px),
                // clamped to the popover's own viewport budget so a
                // 320px-class phone never spills past the viewport (the
                // glass chrome eats a few px of the card's inner width
                // at the very narrow end — cosmetic, bounded, R3-note).
                minWidth: "min(300px, calc(100vw - 2 * var(--viewport-gutter, 16px)))",
                padding: "10px 14px",
                fontSize: "0.75rem", lineHeight: 1.6,
                color: "rgb(var(--color-text))",
              }}
            >
              {/* The status heading is the popover's title row and it is
                  ALWAYS a definite state (2026-10-17 user report: the idle
                  auth pill's popover printed "Fetching connection info..."
                  forever while its steady gray light meant a settled state —
                  a genuinely in-flight light pulses the warning tint, it
                  never rests gray). The old info-null fallback is RETIRED;
                  the info-dependent rows below simply don't render until
                  the probe has facts to show. */}
              {/* 8px icon-to-text gap (2026-12-31 optical alignment; 6px read
                  cramped on the phone popover — the wifi glyph sat too close
                  to the status word). Uniform row gap: it also breathes on
                  the latency metadata column and the actions cluster. */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px", fontWeight: 600, fontSize: "0.8125rem" }}>
                <span style={{ ...HEADING_ICON_STYLE }}>
                  {qualityIcon(info?.quality || (mode === "connected" ? "good" : "unknown"), tier, info?.isLocalhost ?? false, 14)}
                </span>
                <span style={{ color: dotColorMap[dotMode] ?? dotColorMap.disconnected }}>
                  {statusText}
                </span>
                {hasMeta && (
                  <span data-status-meta style={{ ...STATUS_META_STYLE }}>
                    {latency !== null && (
                      <span
                        data-status-latency
                        style={{ color: latencyColor(latency), fontFamily: `var(--font-mono, ${HIKARI_FONT_MONO})`, fontWeight: 600, fontSize: "0.6875rem", whiteSpace: "nowrap" }}
                      >
                        {latency} ms
                      </span>
                    )}
                    {transportText && (
                      <span
                        data-status-transport
                        title={transportText}
                        style={{ ...TRANSPORT_LINE_STYLE, color: latencyColor(null) }}
                      >
                        {protocolText && (
                          <span
                            data-status-protocol
                            style={{ flexShrink: 0, color: connecting ? "var(--hi-color-warning-fg, rgb(var(--color-warning)))" : undefined }}
                          >
                            {protocolText}
                          </span>
                        )}
                        {protocolText && networkText && (
                          <span aria-hidden="true" style={{ flexShrink: 0, whiteSpace: "pre" }}>{" · "}</span>
                        )}
                        {networkText && (
                          <span data-status-network style={{ ...TRANSPORT_REGION_STYLE }}>
                            {networkText}
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                )}
                {hasActionsRow && (
                  <span
                    data-status-actions
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      // No metadata column to push against: the cluster
                      // still lands on the row's right edge.
                      marginLeft: hasMeta ? undefined : "auto",
                    }}
                  >
                    {actionVnodes}
                  </span>
                )}
              </div>
              {connecting && attempt > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "var(--hi-color-warning-fg, rgb(var(--color-warning)))", fontSize: "0.6875rem", marginBottom: "4px" }}>
                  <span>
                    {t("hikari::statusBar.retrying", "Retrying {retryCount} / {maxRetries}")
                      .replace("{retryCount}", String(attempt))
                      .replace("{maxRetries}", String(info?.maxRetries && info.maxRetries > 0 ? info.maxRetries : 3))}
                  </span>
                  {countdown > 0 && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontFamily: `var(--font-mono, ${HIKARI_FONT_MONO})`, marginLeft: "8px" }}>
                      <HkCountdownDigit value={countdown} />
                    </span>
                  )}
                </div>
              )}
              {stale && (
                <>
                  <div style={{ fontStyle: "italic", fontSize: "0.6875rem", marginBottom: "4px", opacity: 0.7, maxWidth: "400px" }}>
                    {t(
                      "hikari::statusBar.staleDataHint",
                      "This page could not follow the latest changes. It keeps retrying — click the light to retry now.",
                    )}
                  </div>
                  {(props.dataLanes ?? []).slice(0, 3).map((lane) => (
                    // The SAME geometry as the `extraDetails` rows below
                    // (label column, right-aligned ellipsised value): the
                    // shared DETAIL_* styles, never a second geometry.
                    <div
                      key={lane.key}
                      data-stale-lane={lane.key}
                      style={{ ...DETAIL_ROW_STYLE }}
                    >
                      <span style={{ ...DETAIL_ICON_STYLE }}>
                        <Activity size={12} style={{ marginBottom: "-0.12em", opacity: 0.5 }} />
                      </span>
                      <span style={{ ...DETAIL_LABEL_STYLE }}>{lane.label}</span>
                      <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {t("hikari::statusBar.lastSync", "Last updated {time}").replace("{time}", fmtClock(lane.lastOkAt))}
                      </span>
                    </div>
                  ))}
                  {(props.dataLanes ?? []).length > 3 && (
                    <div style={{ opacity: 0.5, fontSize: "0.6875rem" }}>
                      {`+${(props.dataLanes ?? []).length - 3}`}
                    </div>
                  )}
                </>
              )}
              {statusMessages.length > 0 && statusMessages.map((message) => (
                // One message row, in the SAME geometry family as the
                // stale-lane and `extraDetails` rows: state dot, the
                // reporter's text, then its own recovery action. The row
                // is a MESSAGE, not a verdict — see the `statusMessages`
                // prop for why none of this paints the light.
                <div
                  key={message.source}
                  data-status-message={message.source}
                  style={{ display: "flex", alignItems: "center", gap: "6px", maxWidth: "400px" }}
                >
                  <span
                    class="s-status-bar-dot"
                    data-status-message-state={message.state}
                    style={{
                      width: "6px", height: "6px", borderRadius: "50%", flexShrink: 0,
                      background: messageStateColor[message.state],
                    }}
                  />
                  <span
                    title={message.text}
                    style={{
                      minWidth: 0, maxWidth: `${MESSAGE_TEXT_MAX_PX}px`, overflow: "hidden",
                      textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}
                  >
                    {message.text}
                  </span>
                  {message.retry && (
                    <span
                      role="button"
                      tabindex={0}
                      data-status-message-retry={message.source}
                      onClick={() => { onMessageRetryClick(message.retry); }}
                      onKeydown={(e: KeyboardEvent) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onMessageRetryClick(message.retry);
                        }
                      }}
                      style={{
                        marginLeft: "auto", flexShrink: 0, cursor: "pointer",
                        color: "var(--hi-color-link-fg, rgb(var(--color-primary)))",
                      }}
                    >
                      {t("hikari::statusBar.messageRetry", "Retry")}
                    </span>
                  )}
                </div>
              ))}
              {mode === "disconnected" && !hasActionsRow && (
                // Fallback for hosts without a slot action — and a REAL
                // control this time: the original hint was retired
                // because its clicks went nowhere (the popover body
                // teleports to <body>), so the text now carries the
                // retry itself, echo guard included.
                <div
                  role="button"
                  tabindex={0}
                  onClick={onRetryButtonClick}
                  onKeydown={(e: KeyboardEvent) => {
                    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onRetryButtonClick(); }
                  }}
                  style={{ fontStyle: "italic", fontSize: "0.6875rem", marginBottom: "4px", opacity: 0.7, cursor: "pointer" }}
                >
                  {t("hikari::statusBar.clickReconnect", "Click to retry")}
                </div>
              )}
              {/* Version rows: ALWAYS in the popover (2026-10-17 user
                  direction — versions are known facts, show them up front
                  independent of the probe state; the old gate hid them
                  behind `compact` inside the info branch, which left the
                  idle auth popover versionless). The inline tag keeps its
                  own copy; this card is the details surface. */}
              <div style={{ ...DETAIL_ROW_STYLE }}>
                <span style={{ ...DETAIL_ICON_STYLE }}>
                  <Monitor size={12} style={{ marginBottom: "-0.12em" }} />
                </span>
                <span style={{ ...DETAIL_LABEL_STYLE }}>{t("hikari::statusBar.panel", "Panel")}</span>
                <span
                  class="s-status-bar-popover-value"
                  style={{ fontFamily: `var(--font-mono, ${HIKARI_FONT_MONO})` }}
                >
                  <HkVersionValue text={pv} />
                </span>
              </div>
              {ev && (
                <div style={{ ...DETAIL_ROW_STYLE }}>
                  <span style={{ ...DETAIL_ICON_STYLE }}>
                    <Cog size={12} style={{ marginBottom: "-0.12em" }} />
                  </span>
                  <span style={{ ...DETAIL_LABEL_STYLE }}>{t("hikari::statusBar.engine", "Engine")}</span>
                  <span
                    class="s-status-bar-popover-value"
                    style={{ fontFamily: `var(--font-mono, ${HIKARI_FONT_MONO})` }}
                  >
                    <HkVersionValue text={hkMergeVersionDisplay(ev, props.engineBuildHash)} />
                  </span>
                </div>
              )}
              {info && (props.extraDetails ?? []).map((row) => (
                <div key={row.key} data-extra-detail={row.key} style={{ ...DETAIL_ROW_STYLE }}>
                  <span style={{ ...DETAIL_ICON_STYLE }}>{row.icon}</span>
                  <span style={{ ...DETAIL_LABEL_STYLE }}>{row.label}</span>
                  <span title={row.value} style={{ fontFamily: `var(--font-mono, ${HIKARI_FONT_MONO})`, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.value}</span>
                </div>
              ))}
            </div>
          </HPopover>
        </>
      );

      if (!props.standalone) return inner;

      return (
        <footer class="s-status-bar">
          {inner}
        </footer>
      );
    };
  },
});
