import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref } from "vue";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { HkStatusBar, hkMergeVersionDisplay, hkParseIdentity } from "./HkStatusBar";
import { setLocale } from "../i18n/context";
import type { HkConnectionInfo } from "./HkConnectionInfo";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mountBar(props: Record<string, unknown> = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => h(HkStatusBar, props) });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

/** Mount with a reactive connectionStatus the test can drive through
 *  state transitions (the fixed-props mountBar cannot re-render). */
type BarStatus = "connected" | "disconnected" | "connecting" | "reconnecting";

function mountReactiveStatus(initial: BarStatus) {
  const status = ref(initial);
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () =>
      h(HkStatusBar, {
        version: "1.2.3",
        connectionStatus: status.value,
        connectionInfo: INFO,
      }),
  });
  app.mount(container);
  mounts.push({ app, container });
  return { container, status };
}

function tagOf(container: HTMLElement) {
  return container.querySelector<HTMLElement>(".s-status-bar-tag")!;
}

const INFO: HkConnectionInfo = {
  state: "connected",
  tier: "poll",
  quality: "good",
  latencyMs: 42,
  isLocalhost: false,
  region: "US",
  retryCount: 0,
  maxRetries: 3,
  asn: null,
  attemptNumber: 1,
  countdown: 0,
};

afterEach(() => {
  vi.restoreAllMocks();
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  document.body.innerHTML = "";
});

describe("HkStatusBar", () => {
  it("suppresses a build hash the version line already shows, keeps drift visible", async () => {
    // Display-layer dedup, set-based since 2026-10-11: the version line
    // and the build stamp are two INDEPENDENT facts, and the merge keys
    // every token by its commit (separator- and case-agnostic) through a
    // set — a token whose key is already shown cannot render again, BY
    // CONSTRUCTION, in either separator generation. A DIFFERENT commit
    // stays visible: that IS the drift signal. The last case is the
    // live 2026-10-11 production pair (single-colon health line against
    // the legacy `::` webui stamp) that printed the panel identity
    // twice on demo.dev.cw.
    const cases: Array<{ version: string; hash: string; expect: string }> = [
      { version: "0.1.0 master:d423747", hash: "d423747", expect: "0.1.0 master:d423747" },
      { version: "0.1.0 master:d423747", hash: "master:d423747", expect: "0.1.0 master:d423747" },
      { version: "0.1.0 master:d423747", hash: "master::d423747", expect: "0.1.0 master:d423747" },
      { version: "0.1 master::d423747", hash: "d423747", expect: "0.1 master::d423747" },
      { version: "0.1 master::d423747", hash: "master::d423747", expect: "0.1 master::d423747" },
      { version: "0.1 master::d423747", hash: "master:d423747", expect: "0.1 master::d423747" },
      { version: "0.1 master::d423747", hash: "badd902", expect: "0.1 master::d423747 badd902" },
      { version: "0.1 master::d423747", hash: "feat/x::badd902", expect: "0.1 master::d423747 feat/x::badd902" },
      { version: "0.1.0 master:d423747", hash: "master:badd902", expect: "0.1.0 master:d423747 master:badd902" },
      { version: "0.1.284", hash: "d423747", expect: "0.1.284 d423747" },
      { version: "0.1.52", hash: "EDW62Q", expect: "0.1.52 EDW62Q" },
      {
        version: "0.1.0 feat/model-usage-selfhosted:770f625",
        hash: "feat/model-usage-selfhosted::770f625",
        expect: "0.1.0 feat/model-usage-selfhosted:770f625",
      },
    ];
    for (const { version, hash, expect: expected } of cases) {
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({
        render: () =>
          h(HkStatusBar, {
            version,
            panelBuildHash: hash,
            connectionStatus: "connected",
            connectionInfo: INFO,
          }),
      });
      app.mount(container);
      await nextTick();
      // The static layer carries the merged text exactly once; the
      // marquee overlay copies are the scrolling mechanism, not content.
      const row = container.querySelector<HTMLElement>(".s-status-bar-version__static")!;
      expect(row.textContent, `${version} + ${hash}`).toBe(expected);
      app.unmount();
      container.remove();
    }
  });

  it("merges version identities duplicate-free by construction (hkMergeVersionDisplay)", () => {
    // The set guarantee, exercised at the unit level: whatever the
    // inputs look like — repeated tokens inside one line, mixed
    // separators, case drift — a key already seen never renders again.
    expect(hkMergeVersionDisplay("0.1.0 master:abc1234", undefined)).toBe("0.1.0 master:abc1234");
    expect(hkMergeVersionDisplay("0.1.0", "master:abc1234")).toBe("0.1.0 master:abc1234");
    // The same commit twice inside ONE line (defensive: a chatty server
    // concatenating its own stamp).
    expect(hkMergeVersionDisplay("0.1.0 master:abc1234 master:abc1234", undefined))
      .toBe("0.1.0 master:abc1234");
    // Cross-separator + case-folded: same commit, either generation.
    expect(hkMergeVersionDisplay("0.1.0 a:1b2c3d4", "a::1B2C3D4")).toBe("0.1.0 a:1b2c3d4");
    // Same commit under a different branch label: the commit IS the
    // identity — the second label names the same atom and adds nothing.
    expect(hkMergeVersionDisplay("0.1.0 feat/x:1b2c3d4", "master::1b2c3d4"))
      .toBe("0.1.0 feat/x:1b2c3d4");
    // Non-git tokens key by raw text and still cannot duplicate.
    expect(hkMergeVersionDisplay("0.1.52 EDW62Q", "EDW62Q")).toBe("0.1.52 EDW62Q");
    expect(hkMergeVersionDisplay("0.1.52", "EDW62Q")).toBe("0.1.52 EDW62Q");
    // Drift stays visible (the stale-embed signal).
    expect(hkMergeVersionDisplay("0.1.0 master:1b2c3d4", "badd902"))
      .toBe("0.1.0 master:1b2c3d4 badd902");
    // Blank stamps never append a phantom token.
    expect(hkMergeVersionDisplay("0.1.0", "  ")).toBe("0.1.0");
    expect(hkMergeVersionDisplay(" 0.1.0 ", "")).toBe("0.1.0");
  });

  it("parses identity atoms in either separator generation (hkParseIdentity)", () => {
    expect(hkParseIdentity("feat/x:770f625")).toEqual({ branch: "feat/x", commit: "770f625" });
    expect(hkParseIdentity("feat/x::770f625")).toEqual({ branch: "feat/x", commit: "770f625" });
    expect(hkParseIdentity("770F625")).toEqual({ commit: "770f625" });
    expect(hkParseIdentity("0.1.0")).toBeUndefined();
    expect(hkParseIdentity("EDW62Q")).toBeUndefined();
    expect(hkParseIdentity(undefined)).toBeUndefined();
  });

  it("renders extraDetails rows capped at 400px with an ellipsized, title-backed value", async () => {
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: INFO,
      extraDetails: [
        { key: "gateway", label: "Gateway", value: "gateway.celestia.world" },
      ],
    });
    await nextTick();
    // Popover content teleports to <body> and only renders once the tag
    // is hovered open (same detail-row grammar as the version rows).
    const tag = container.querySelector<HTMLElement>(".s-status-bar-tag")!;
    tag.dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(panel, "popover opens on hover").toBeTruthy();
    const row = panel!.querySelector('[data-extra-detail="gateway"]');
    expect(row).not.toBeNull();
    expect((row as HTMLElement).style.maxWidth).toBe("400px");
    // Scoped to the extra-detail row: the version cells (always in the
    // popover since the 2026-10-17 wave) are title-bearing spans too.
    const value = row!.querySelector("span[title]") as HTMLElement;
    expect(value.textContent).toBe("gateway.celestia.world");
    expect(value.title).toBe("gateway.celestia.world");
    expect(value.style.textOverflow).toBe("ellipsis");
    // ONE detail-row geometry (2026-12-20): the row baseline-aligns
    // label and value, the icon cell anchors on the baseline (2026-12-31
    // optical fix), and the label carries the shared margin-right:auto
    // label style. (The retired
    // space-between/min-width variant produced identical visible
    // geometry — its auto margin absorbed the free space first; what
    // it leaked was a width-squeezed ellipsis box on long values.)
    expect((row as HTMLElement).style.alignItems).toBe("baseline");
    const icon = row!.querySelector("span:nth-child(1)") as HTMLElement;
    expect(icon.style.alignSelf).toBe("baseline");
    const label = row!.querySelector("span:nth-child(2)") as HTMLElement;
    expect(label.style.minWidth).toBe("");
    expect(label.style.flexShrink).toBe("0");
    expect(label.style.marginRight).toBe("auto");
  });

  it("renders every detail row through the shared baseline geometry", async () => {
    // Stale lanes, fact rows and extra rows render in ONE popover; before
    // the 2026-12-20 unification they carried two different geometries
    // (space-between + min-width label vs margin-right:auto label) and
    // center-aligned line boxes whose baselines drifted per font stack.
    const container = mountBar({
      version: "1.2.3",
      engineVersion: "9.8.7",
      connectionStatus: "connected",
      connectionInfo: INFO,
      dataStatus: "stale",
      dataLanes: [{ key: 1, label: "Lanes / roster", lastOkAt: 1_700_000_000_000 }],
      extraDetails: [
        { key: "gateway", label: "Gateway", value: "gateway.celestia.world" },
      ],
    });
    await nextTick();
    container
      .querySelector<HTMLElement>(".s-status-bar-tag")!
      .dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(panel, "popover opens on hover").toBeTruthy();
    const rows = [
      ...Array.from(panel!.querySelectorAll<HTMLDivElement>("[data-stale-lane]")),
      ...Array.from(panel!.querySelectorAll<HTMLDivElement>("[data-extra-detail]")),
    ];
    // The version rows carry the same shared style object; assert at least
    // the stale-lane and extra rows joined them, then pin the geometry on
    // every row in the card.
    expect(rows.length).toBe(2);
    const card = panel!.querySelector<HTMLElement>("[data-status-bar-card]")!;
    // The heading row is a title band (font-weight 600, center-aligned)
    // and the status-message rows are dot+text rows center-aligned BY
    // INTENT (single font family per row — nothing to drift) — neither
    // is a detail row; exclude both so a future mount carrying message
    // rows does not false-red this pin (mut lane V2'b: dropping the
    // exclusion reds it while a message row is mounted).
    // MUT:statusbar-msg-filter
    const detailRows = Array.from(card.querySelectorAll<HTMLDivElement>(":scope > div"))
      .filter(
        (el) =>
          el.style.display === "flex" &&
          el.style.gap === "8px" &&
          !el.style.fontWeight &&
          el.dataset.statusMessage === undefined,
      );
    expect(detailRows.length).toBeGreaterThanOrEqual(4);
    for (const row of detailRows) {
      expect(row.style.alignItems, "every detail row baseline-aligns").toBe("baseline");
      expect(row.style.justifyContent, "no row space-between-aligns anymore").toBe("");
      const first = row.firstElementChild as HTMLElement;
      // The leading icon cell is BASELINE-anchored (2026-12-31 user
      // report: the row-box centre read as "icon too high" against CJK
      // ink; the baseline is the row's font-independent reference).
      expect(first.style.alignSelf, "the leading icon cell anchors on the baseline").toBe("baseline");
    }
    // The heading row is NOT a detail row (fontWeight 600 title band) and
    // rides its own icon→word gap rung (2026-12-29 user direction: 9px,
    // wider than the detail row's 6px baseline rhythm).
    // MUT:statusbar-heading-gap
    const heading = Array.from(card.querySelectorAll<HTMLDivElement>(":scope > div")).find(
      (el) => el.style.fontWeight === "600",
    );
    expect(heading, "the heading row renders").toBeTruthy();
    // The 2026-12-29 9px icon-to-text rung is now kept by the 16px icon
    // cell + 8px gap ((16−14)/2 + 8 = 9 visual), AND the heading's label
    // joins the detail rows' shared left edge (2026-12-31 user report).
    // MUT:statusbar-heading-gap
    expect(heading!.style.gap, "the heading rides the shared 16+8 column").toBe("8px");
    // No label column keeps the retired minimum width (value cells keep
    // their deliberate min-width:0 shrink contract — only the 72px label
    // floor is gone).
    const retiredLabels = Array.from(card.querySelectorAll<HTMLElement>("span")).filter(
      (el) => el.style.minWidth === "72px",
    );
    expect(retiredLabels.length, "the retired min-width:72px label is gone").toBe(0);
    // The stale-state right-edge pin (2026-12-20 adversarial render probe):
    // the hint sentence is the card's max-content driver — uncapped it
    // widened the card to 475-750px while the capped rows stopped at 400
    // (a 47-318px empty right band). It now rides the same 400px column.
    const hint = Array.from(card.querySelectorAll<HTMLElement>(":scope > div")).find(
      (el) => el.style.fontStyle === "italic",
    );
    expect(hint, "the stale hint renders").toBeTruthy();
    expect(hint!.style.maxWidth, "the hint caps at the shared 400px column").toBe("400px");
  });

  it("renders no extraDetails rows when the prop is absent", async () => {
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: INFO,
    });
    await nextTick();
    container
      .querySelector<HTMLElement>(".s-status-bar-tag")!
      .dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector(".hk-popover-panel");
    expect(panel?.querySelector("[data-extra-detail]")).toBeNull();
  });

  it("mounts with the traffic light and version rows inline, transport summary on hover-open", async () => {
    const container = mountBar({
      version: "1.2.3",
      engineVersion: "9.8.7",
      connectionStatus: "connected",
      connectionInfo: INFO,
      transportTier: "poll",
    });
    await nextTick();

    const tag = container.querySelector<HTMLElement>(".s-status-bar-tag")!;
    expect(tag, "status tag renders").toBeTruthy();
    expect(container.querySelector(".s-status-bar-dot"), "traffic-light dot renders").toBeTruthy();
    // Full mode: the panel/engine version rows ride inline in the tag.
    expect(container.querySelectorAll(".s-status-bar-version").length).toBe(2);
    expect(tag.textContent).toContain("1.2.3");
    expect(tag.textContent).toContain("9.8.7");
    expect(tag.hasAttribute("data-compact")).toBe(false);

    // Hover the tag open: the merged protocol · network summary lives in
    // the title row inside the popover content, teleported to <body>.
    tag.dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(panel, "popover opens on hover").toBeTruthy();
    const summary = panel!.querySelector<HTMLElement>("[data-status-transport]");
    expect(summary, "the merged protocol · network summary renders").toBeTruthy();
    expect(summary!.textContent).toMatch(/^HTTP poll · .+$/);
    expect(summary!.querySelector("[data-status-protocol]")?.textContent).toBe("HTTP poll");
    expect(panel!.textContent).not.toContain("Protocol");
    expect(panel!.textContent).not.toContain("Network");
    // The card's DEFAULT width is a deliberate 300px (2026-10-11 user
    // direction: the version rows read cramped at the old 220px
    // floor), clamped to the popover viewport budget on narrow phones.
    // Hooked via data-status-bar-card — firstElementChild would couple
    // the test to HkPopover's internal panel structure.
    const card = panel!.querySelector<HTMLElement>("[data-status-bar-card]")!;
    expect(card.style.minWidth).toBe(
      "min(300px, calc(100vw - 2 * var(--viewport-gutter, 16px)))",
    );
  });

  it("compact mode collapses the tag to the bare dot with no inline status text", async () => {
    const container = mountBar({
      version: "1.2.3",
      engineVersion: "9.8.7",
      connectionStatus: "connected",
      connectionInfo: INFO,
      compact: true,
    });
    await nextTick();

    const tag = container.querySelector<HTMLElement>(".s-status-bar-tag")!;
    expect(tag.getAttribute("data-compact")).toBe("true");
    // Standing user directive: mobile shows ONLY the traffic light — no
    // translated connection state ("Connected"/"已连接"/…) renders next to
    // the dot in compact mode. The state rides the aria-label, and the
    // full status stays reachable through the tap popover.
    const inlineLabel = tag.querySelector<HTMLElement>(".s-status-bar-tag-label");
    // The only tag-label left in the tag is the CSS-hidden "Panel" row of
    // the version block — its text must NOT be a connection state.
    expect(inlineLabel?.textContent).not.toMatch(/connected|connecting|disconnected/i);
    // The dot itself renders.
    expect(tag.querySelector(".s-status-bar-dot"), "traffic-light dot renders").toBeTruthy();
    // The version rows leave the visible pill: they are hidden inline by
    // the [data-compact] CSS (styles/admin-tokens.scss) and the versions
    // ride the aria-label for assistive tech instead.
    expect(tag.getAttribute("aria-label")).toBe("Connected · 1.2.3 · 9.8.7");
  });

  it("inlineVersions opts a compact tag back into the visible version rows", async () => {
    const container = mountBar({
      version: "1.2.3",
      engineVersion: "9.8.7",
      connectionStatus: "connected",
      connectionInfo: INFO,
      compact: true,
      inlineVersions: true,
    });
    await nextTick();

    const tag = container.querySelector<HTMLElement>(".s-status-bar-tag")!;
    // Both markers ride the tag: compact keeps the dot-only shape and the
    // sheet's narrow fold; inline-versions lets the version grid through.
    expect(tag.getAttribute("data-compact")).toBe("true");
    expect(tag.getAttribute("data-inline-versions")).toBe("true");
    // The version rows render into the pill (the sheet's
    // [data-compact][data-inline-versions] rule shows what [data-compact]
    // alone hides) — panel row, then engine row, same anatomy as full mode.
    const values = tag.querySelectorAll<HTMLElement>(".s-status-bar-version");
    expect(values.length).toBe(2);
    expect(values[0].textContent).toContain("1.2.3");
    expect(values[1].textContent).toContain("9.8.7");
    // The dot still renders: the traffic light is not replaced.
    expect(tag.querySelector(".s-status-bar-dot"), "traffic-light dot renders").toBeTruthy();
  });

  it("inlineVersions without compact is a no-op (the rows already render)", async () => {
    const container = mountBar({
      version: "1.2.3",
      engineVersion: "9.8.7",
      connectionStatus: "connected",
      connectionInfo: INFO,
      inlineVersions: true,
    });
    await nextTick();

    const tag = container.querySelector<HTMLElement>(".s-status-bar-tag")!;
    expect(tag.hasAttribute("data-compact")).toBe(false);
    // The marker only ever pairs with compact — a full tag needs no
    // opt-in for rows it already shows.
    expect(tag.hasAttribute("data-inline-versions")).toBe(false);
    expect(tag.querySelectorAll<HTMLElement>(".s-status-bar-version").length).toBe(2);
  });

  it("a touch tap on a disconnected light fires onRetry exactly once and opens the popover", async () => {
    const onRetry = vi.fn();
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "disconnected",
      connectionInfo: INFO,
      compact: true,
      onRetry,
    });
    await nextTick();
    const tag = container.querySelector<HTMLElement>(".s-status-bar-tag")!;

    // Simulated one-finger tap without any synthesized mouse events —
    // the degenerate case this fix exists for (browsers dropping the
    // click half of the synthesis around mid-gesture DOM mutations).
    const touch = { clientX: 12, clientY: 700 } as Touch;
    const tap = () => {
      tag.dispatchEvent(Object.assign(new Event("touchstart", { bubbles: true, cancelable: true }), {
        touches: [touch],
      }));
      return Object.assign(new Event("touchend", { bubbles: true, cancelable: true }), {
        touches: [],
        changedTouches: [touch],
      });
    };
    const endEvent = tap();
    const preventDefault = vi.spyOn(endEvent, "preventDefault");
    tag.dispatchEvent(endEvent);
    await nextTick();

    expect(onRetry, "tap retriggers the reconnect").toHaveBeenCalledTimes(1);
    expect(preventDefault, "synthesized mouse chain is suppressed").toHaveBeenCalled();
    // The popover opens so the tap gets visible feedback instead of a
    // seemingly dead dot; touch-opened popovers dismiss outside.
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(panel, "popover opens for feedback").toBeTruthy();
    expect(panel!.querySelector("[data-status-transport]")?.textContent).toContain("HTTP poll");

    // A late synthetic click slipping through the suppression must not
    // double-fire within the dedup window.
    tag.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    // A second tap toggles the popover closed WITHOUT another retry.
    tag.dispatchEvent(tap());
    await nextTick();
    expect(onRetry).toHaveBeenCalledTimes(1);
    // Machine era: in no-transition environments (happy-dom's computed
    // durations read 0) the close settles on the microtask queue — the
    // rAF-era lingering leave window is gone. Assert the dismissal
    // completed: the panel unmounted, exactly one retry ever fired.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    expect(document.body.querySelector(".hk-popover-panel")).toBeNull();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("a scroll-like touch ending over the tag does not retry", async () => {
    const onRetry = vi.fn();
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "disconnected",
      connectionInfo: INFO,
      compact: true,
      onRetry,
    });
    await nextTick();
    const tag = container.querySelector<HTMLElement>(".s-status-bar-tag")!;
    const start = { clientX: 12, clientY: 400 } as Touch;
    tag.dispatchEvent(Object.assign(new Event("touchstart", { bubbles: true, cancelable: true }), {
      touches: [start],
    }));
    tag.dispatchEvent(Object.assign(new Event("touchend", { bubbles: true, cancelable: true }), {
      touches: [],
      changedTouches: [{ clientX: 14, clientY: 610 } as Touch],
    }));
    await nextTick();
    expect(onRetry, "flick is not a tap").not.toHaveBeenCalled();
    expect(document.body.querySelector(".hk-popover-panel")).toBeNull();
  });

  it("stays quiet on the first connect: no recovery class on open", async () => {
    vi.useFakeTimers();
    try {
      // The page-open sequence: connecting → connected for the first
      // time in this component's life. No flash — the pill goes green
      // without announcing itself (hosts used to toast here).
      const { container, status } = mountReactiveStatus("connecting");
      await nextTick();
      expect(tagOf(container).className).toContain("s-status-bar-tag-reconnecting");
      status.value = "connected";
      await nextTick();
      expect(tagOf(container).className).not.toContain("s-status-bar-tag-recovered");
      vi.advanceTimersByTime(1500);
      await nextTick();
      expect(tagOf(container).className).not.toContain("s-status-bar-tag-recovered");
    } finally {
      vi.useRealTimers();
    }
  });

  it("flashes the background once when a dropped connection recovers", async () => {
    vi.useFakeTimers();
    try {
      // Mounted while connected (established), drops, then recovers:
      // the recovering class rides the pill for the flash window and
      // is gone after it.
      const { container, status } = mountReactiveStatus("connected");
      await nextTick();
      status.value = "reconnecting";
      await nextTick();
      expect(tagOf(container).className).toContain("s-status-bar-tag-reconnecting");
      status.value = "connected";
      await nextTick();
      expect(tagOf(container).className).toContain("s-status-bar-tag-recovered");
      // Mid-window (t=600ms): the class must still ride the pill — the JS
      // window (1200ms) has to outlive the 1.1s CSS animation, or the class
      // would truncate the decay's tail and snap to the resting color.
      vi.advanceTimersByTime(600);
      await nextTick();
      expect(tagOf(container).className).toContain("s-status-bar-tag-recovered");
      vi.advanceTimersByTime(700);
      await nextTick();
      expect(tagOf(container).className).not.toContain("s-status-bar-tag-recovered");
    } finally {
      vi.useRealTimers();
    }
  });

  it("re-arms the flash on a later drop/recover cycle after the window closes", async () => {
    vi.useFakeTimers();
    try {
      const { container, status } = mountReactiveStatus("connected");
      await nextTick();
      status.value = "disconnected";
      await nextTick();
      status.value = "connected";
      await nextTick();
      expect(tagOf(container).className).toContain("s-status-bar-tag-recovered");
      vi.advanceTimersByTime(1300);
      await nextTick();
      expect(tagOf(container).className).not.toContain("s-status-bar-tag-recovered");
      // Second cycle AFTER the window closed: the class must come back —
      // a one-shot sticky flag or a dead timer would leave it dark.
      status.value = "reconnecting";
      await nextTick();
      status.value = "connected";
      await nextTick();
      expect(tagOf(container).className).toContain("s-status-bar-tag-recovered");
      vi.advanceTimersByTime(1300);
      await nextTick();
      expect(tagOf(container).className).not.toContain("s-status-bar-tag-recovered");
    } finally {
      vi.useRealTimers();
    }
  });

  it("retires the built-in reconnect button; the hint text carries the retry", async () => {
    const onRetry = vi.fn();
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "disconnected",
      connectionInfo: INFO,
      onRetry,
    });
    await nextTick();
    container
      .querySelector<HTMLElement>(".s-status-bar-tag")!
      .dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    // 2026-10-11 user direction: the popover must not stack a built-in
    // "Reconnect now" beside the host's own refresh — the light itself
    // retries on click/tap, so the popover keeps ONE recovery action
    // (the host's, via the slot).
    expect(panel.querySelector("[data-status-actions]")).toBeNull();
    expect(panel.textContent).not.toContain("Reconnect now");
    // The fallback hint is back for hosts without a slot action — but it
    // is a REAL control now: the original hint was retired because its
    // clicks went nowhere, so the text carries the retry itself.
    const hint = panel.querySelector<HTMLElement>("[role='button']")!;
    expect(hint.textContent).toContain("Click to retry");
    hint.click();
    expect(onRetry, "hint click retries").toHaveBeenCalledTimes(1);
    // Keyboard parity: the hint is a role=button control, so Enter (and
    // Space) carry the same retry.
    hint.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(onRetry, "Enter on the hint retries").toHaveBeenCalledTimes(2);
    hint.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    expect(onRetry, "Space on the hint retries").toHaveBeenCalledTimes(2 + 1);
    hint.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(onRetry, "other keys are inert").toHaveBeenCalledTimes(3);
  });

  it("hosts the actions cluster on the status row's right side, not a bottom hairline row", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(HkStatusBar, {
          version: "1.2.3",
          connectionStatus: "disconnected",
          connectionInfo: INFO,
          onRetry: () => {},
        }, {
          actions: () => h("button", { class: "host-refresh" }, "Refresh page"),
        }),
    });
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    container
      .querySelector<HTMLElement>(".s-status-bar-tag")!
      .dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    const clusters = panel.querySelectorAll("[data-status-actions]");
    expect(clusters.length, "exactly one actions cluster").toBe(1);
    // The cluster lives INSIDE the row that carries the status text —
    // status left, actions right, no extra vertical row.
    const statusRow = clusters[0]!.closest("div")!;
    expect(statusRow.textContent).toContain("Disconnected");
    // The old bottom row announced itself with a hairline top border;
    // nothing in the panel may carry it anymore.
    const bordered = [...panel.querySelectorAll<HTMLElement>("*[style*='border']")]
      .filter((el) => el.style.borderTop.includes("solid"));
    expect(bordered, "no hairline actions row remains").toEqual([]);
  });

  it("keeps the fallback hint when no onRetry is wired", async () => {
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "disconnected",
      connectionInfo: INFO,
    });
    await nextTick();
    container
      .querySelector<HTMLElement>(".s-status-bar-tag")!
      .dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    expect(panel.querySelector("[data-status-actions]")).toBeNull();
    expect(panel.textContent).toContain("Click to retry");
  });

  it("renders host actions through the actions slot, connected or not", async () => {
    for (const connectionStatus of ["connected", "disconnected"] as const) {
      document.body.innerHTML = "";
      const onRefresh = vi.fn();
      const container = document.createElement("div");
      document.body.appendChild(container);
      const app = createApp({
        render: () =>
          h(HkStatusBar, {
            version: "1.2.3",
            connectionStatus,
            connectionInfo: INFO,
            onRetry: () => {},
          }, {
            actions: () => h("button", { class: "host-refresh", onClick: onRefresh }, "Refresh page"),
          }),
      });
      app.mount(container);
      mounts.push({ app, container });
      await nextTick();
      container
        .querySelector<HTMLElement>(".s-status-bar-tag")!
        .dispatchEvent(new MouseEvent("mouseenter"));
      await nextTick();
      const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
      const host = panel.querySelector<HTMLButtonElement>(".host-refresh")!;
      expect(host, `host action renders (${connectionStatus})`).toBeTruthy();
      expect(panel.querySelector("[data-status-actions]")).toBeTruthy();
      host.click();
      expect(onRefresh).toHaveBeenCalledTimes(1);
    }
  });

  it("no actions row when connected without host actions", async () => {
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: INFO,
      onRetry: () => {},
    });
    await nextTick();
    container
      .querySelector<HTMLElement>(".s-status-bar-tag")!
      .dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(panel!.querySelector("[data-status-actions]")).toBeNull();
  });

  it("without info the popover states a definite status with versions, never a fetching placeholder", async () => {
    // 2026-10-17 user report: the idle auth pill's popover printed
    // "Fetching connection info..." forever while its steady gray light
    // meant a settled state. The info-null branch is RETIRED: the title
    // row states the definite state and the known versions render up
    // front; the recovery action stays on that title row.
    const onRefresh = vi.fn();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(HkStatusBar, {
          version: "1.2.3",
          connectionStatus: "disconnected",
          connectionInfo: null,
        }, {
          actions: () => h("button", { class: "host-refresh", onClick: onRefresh }, "Refresh page"),
        }),
    });
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    container
      .querySelector<HTMLElement>(".s-status-bar-tag")!
      .dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    const cluster = panel.querySelector<HTMLElement>("[data-status-actions]");
    expect(cluster, "actions cluster renders without info").toBeTruthy();
    // The title row is the DEFINITE state, not a fetching placeholder.
    expect(cluster!.closest("div")!.textContent).toContain("Disconnected");
    expect(panel.textContent).not.toContain("Fetching connection info");
    // Versions are known facts — up front, info or not.
    expect(panel.querySelectorAll(".s-status-bar-popover-value").length).toBeGreaterThanOrEqual(1);
    expect(panel.textContent).toContain("1.2.3");
    // Without probe facts the transport summary stays honest (absent).
    expect(panel.textContent).not.toContain("Protocol");
    expect(panel.querySelector("[data-status-transport]")).toBeNull();
    const button = cluster!.querySelector<HTMLButtonElement>("button")!;
    button.click();
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("renders the version rows in the popover regardless of compact", async () => {
    // 2026-10-17 user direction: the popover is the details card — the
    // versions (panel + engine, merged once) show there up front even in
    // full (non-compact) mode, no longer gated behind `compact`.
    const container = mountBar({
      version: "1.2.3 master:49fe7ae",
      panelBuildHash: "master:49fe7ae",
      engineVersion: "9.8.7",
      engineBuildHash: "engine:abcdef0",
      connectionStatus: "connected",
      connectionInfo: INFO,
    });
    await nextTick();
    tagOf(container).dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    const cells = [...panel.querySelectorAll<HTMLElement>(".s-status-bar-popover-value .s-status-bar-version")]
      .map((el) => el.querySelector(".s-status-bar-version__static")!.textContent ?? "");
    // Set-merged once: the build hash the version line already names is
    // not printed twice in the popover either.
    expect(cells).toContain("1.2.3 master:49fe7ae");
    expect(cells).toContain("9.8.7 engine:abcdef0");
    expect(cells.filter((v) => v.includes("49fe7ae")).length).toBe(1);
  });

  it("idle renders the resting gray light, the Ready title row, and no reconnecting pulse", async () => {
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "idle",
      connectionInfo: null,
    });
    await nextTick();
    const tag = tagOf(container);
    // Steady state: idle must NOT carry the in-flight warning pulse.
    expect(tag.className).not.toContain("s-status-bar-tag-reconnecting");
    // happy-dom drops inline styles whose value carries var() fallbacks,
    // so the gray pin is a source-contract assertion: the idle entry in
    // the dot color map must name the tertiary (resting gray) token —
    // the same contract the 2026-10-17 user direction fixed (#815).
    const source = readFileSync(resolve(__dirname, "./HkStatusBar.tsx"), "utf8");
    expect(source).toMatch(/idle:\s*"rgb\(var\(--color-text-tertiary/);
    // The popover states the definite Ready state (the hikari i18n
    // fallback) with the version row, and offers no transport facts
    // the idle shell does not have.
    // MUT:statusbar-idle-transport — dropping the `info &&` guard from
    // showTransport renders the tier row here and reds the
    // [data-status-transport] absence assertion below.
    tag.dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    expect(panel.textContent).toContain("Ready");
    expect(panel.textContent).toContain("1.2.3");
    expect(panel.textContent).not.toContain("Protocol");
    expect(panel.querySelector("[data-status-transport]")).toBeNull();
    // Idle is a SETTLED state — it must not offer the disconnected-only
    // "Click to retry" hint (R1 mutation catch: the gate survived, the
    // pin was missing).
    expect(panel.textContent).not.toContain("Click to retry");
  });

  it("pins the in-flight breathe pulse contract in admin-tokens.scss", () => {
    // 2026-10-17 user direction: a genuinely in-flight (connecting/
    // reconnecting) light must visibly breathe — a FIXED background
    // means a settled state, which is the gray idle's job now.
    // Reduced-motion users keep the steady tint.
    const scss = readFileSync(resolve(__dirname, "../styles/admin-tokens.scss"), "utf8");
    const rule = /\.s-status-bar-tag-reconnecting\s*\{[^}]*\}/.exec(scss)?.[0] ?? "";
    // Name + loop term, not a frozen shorthand: the duration/easing may be
    // retuned without breaking the claim, while `animation: none` (the
    // settled-state defect) and a lost `infinite` (one-shot pulse) both fail.
    expect(rule, "reconnecting rule carries the breathe animation").toMatch(
      /animation:\s*s-status-bar-reconnecting-breathe\b[^;]*\binfinite/,
    );
    expect(scss).toContain("@keyframes s-status-bar-reconnecting-breathe");
    // One declaration in the rule: an appended `animation: none` would win
    // the cascade while the pinned shorthand above stayed present.
    expect(rule.match(/(?:^|[;{\s])animation\s*:/g) ?? []).toHaveLength(1);
    expect(scss).toMatch(
      /@media[^{]*prefers-reduced-motion[^{]*\{[^@]*?\.s-status-bar-tag-reconnecting\s*\{[^}]*animation:\s*none/s,
    );
  });

  it("connecting carries the in-flight pulse class; idle does not", async () => {
    const connecting = mountBar({
      version: "1.2.3",
      connectionStatus: "connecting",
      connectionInfo: null,
    });
    await nextTick();
    expect(tagOf(connecting).className).toContain("s-status-bar-tag-reconnecting");
    const idle = mountBar({
      version: "1.2.3",
      connectionStatus: "idle",
      connectionInfo: null,
    });
    await nextTick();
    expect(tagOf(idle).className).not.toContain("s-status-bar-tag-reconnecting");
  });

  it("no actions row when the slot renders nothing (wrapper forwards an empty slot)", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(HkStatusBar, {
          version: "1.2.3",
          connectionStatus: "connected",
          connectionInfo: INFO,
        }, {
          // HkConnectionStatus forwards `actions` unconditionally; an
          // empty render must not paint a hairline-only row.
          actions: () => [],
        }),
    });
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    container
      .querySelector<HTMLElement>(".s-status-bar-tag")!
      .dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(panel!.querySelector("[data-status-actions]")).toBeNull();
  });

  it("version value cells scroll like a marquee only when the identity overflows", async () => {
    // 2026-10-11 user direction: long branch identities must not wrap or
    // stretch the footer — the two version positions become marquee
    // windows riding the SHARED HkPlaceholderMarquee (the input
    // placeholder's overflow strategy, consumed as-is). Static layer
    // while the text fits; ghost + scrolling strip once it overflows.
    const LONG = "0.1.0 feat/model-usage-selfhosted:770f625";
    const container = mountBar({
      version: LONG,
      engineVersion: "9.8.7",
      connectionStatus: "connected",
      connectionInfo: INFO,
    });
    await nextTick();
    // Fitting state (jsdom lays out nothing): the static layer shows the
    // merged text, the marquee stays a hidden single-copy probe, no
    // overflow flag, and the title keeps the hover copy.
    const cell = container.querySelector<HTMLElement>(".s-status-bar-version")!;
    expect(cell.querySelector(".s-status-bar-version__static")!.textContent).toBe(LONG);
    expect(cell.querySelector(".hk-placeholder-marquee--hidden"), "hidden probe").toBeTruthy();
    expect(cell.hasAttribute("data-overflowing")).toBe(false);
    expect(cell.title).toBe(LONG);

    // Overflow: the copy (500px) outgrows the window (200px) — the cell
    // flips to the marquee: overflow flag on, strip scrolls with the
    // measured loop geometry, three copies for the seamless wrap.
    const host = cell.querySelector<HTMLElement>(".hk-placeholder-marquee")!;
    const copy = cell.querySelector<HTMLElement>(".hk-placeholder-marquee__copy")!;
    Object.defineProperty(host, "clientWidth", { configurable: true, get: () => 200 });
    vi.spyOn(copy, "getBoundingClientRect").mockReturnValue({ width: 500 } as DOMRect);
    (host as HTMLElement & {
      __vueParentComponent?: { exposed?: { measure?(): void } };
    }).__vueParentComponent?.exposed?.measure?.();
    await nextTick();
    expect(cell.hasAttribute("data-overflowing")).toBe(true);
    const strip = cell.querySelector<HTMLElement>(".hk-placeholder-marquee__strip")!;
    expect(strip.className).toContain("hk-placeholder-marquee__strip--scroll");
    expect(strip.style.getPropertyValue("--hk-marquee-shift")).toBe("-500px");
    expect(cell.querySelectorAll(".hk-placeholder-marquee__copy").length).toBe(3);

    // Fit again (a shorter identity arrives from the server): the cell
    // flips back — overflow flag off, probe hidden again.
    vi.spyOn(copy, "getBoundingClientRect").mockReturnValue({ width: 100 } as DOMRect);
    (host as HTMLElement & {
      __vueParentComponent?: { exposed?: { measure?(): void } };
    }).__vueParentComponent?.exposed?.measure?.();
    await nextTick();
    expect(cell.hasAttribute("data-overflowing")).toBe(false);
    expect(cell.querySelector(".hk-placeholder-marquee--hidden")).toBeTruthy();
  });

  it("compact popover version rows are bounded marquee cells with merged-once text", async () => {
    const container = mountBar({
      version: "0.1.0 feat/model-usage-selfhosted:770f625",
      panelBuildHash: "feat/model-usage-selfhosted::770f625",
      engineVersion: "0.1.0 feat/model-usage-selfhosted:770f625",
      connectionStatus: "connected",
      connectionInfo: INFO,
      compact: true,
    });
    await nextTick();
    container
      .querySelector<HTMLElement>(".s-status-bar-tag")!
      .dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel")!;
    // Both the panel and the engine row ride the bounded popover value
    // cell; the panel pair is the live duplicate fixture — the merged
    // text renders the identity exactly once in each row.
    const cells = panel.querySelectorAll<HTMLElement>(".s-status-bar-popover-value .s-status-bar-version");
    expect(cells.length).toBe(2);
    for (const c of cells) {
      expect(c.querySelector(".s-status-bar-version__static")!.textContent)
        .toBe("0.1.0 feat/model-usage-selfhosted:770f625");
      expect(c.querySelector(".hk-placeholder-marquee"), "marquee overlay wired").toBeTruthy();
    }
  });

  it("pins the status-bar marquee window contract in admin-tokens.scss", () => {
    // Extraction self-check: the selector list form
    // (`.s-status-bar-version, .s-status-bar-version-sep {`) must NOT be
    // the match — the rule asserted here is the dedicated block.
    const scss = readFileSync(resolve(__dirname, "../styles/admin-tokens.scss"), "utf8");
    const versionRule = /\.s-status-bar-version\s*\{[^}]*\}/.exec(scss)?.[0] ?? "";
    expect(versionRule, "dedicated .s-status-bar-version rule exists").toContain("max-width: min(40vw, 24rem)");
    // inline-flex keeps a text baseline for the grid's align-items:
    // baseline — an overflow:hidden block would sink the row.
    expect(versionRule).toContain("display: inline-flex");
    expect(versionRule).toContain("overflow: hidden");
    // Ghost handover: the static layer keeps layout + a11y, only the
    // paint moves to the scrolling overlay.
    expect(scss).toContain(".s-status-bar-version[data-overflowing] .s-status-bar-version__static");
    expect(scss).toMatch(/\.s-status-bar-version\[data-overflowing\][^{]*\{[^}]*opacity:\s*0/s);
    // Measurement parity: the overlay must draw in the cell's own
    // typography, or the overflow flip fires at the wrong width.
    expect(scss).toContain(".s-status-bar-version .hk-placeholder-marquee");
    expect(scss).toMatch(/\.s-status-bar-version \.hk-placeholder-marquee\s*\{[^}]*font-size:\s*inherit/s);
    // Popover bound: a long identity scrolls inside the ~300px card
    // instead of stretching it.
    const popoverRule = /\.s-status-bar-popover-value\s*\{[^}]*\}/.exec(scss)?.[0] ?? "";
    expect(popoverRule, "popover value cell bound exists").toContain("max-width: min(16rem, 60vw)");
    expect(scss).toMatch(/\.s-status-bar-popover-value \.s-status-bar-version\s*\{[^}]*max-width:\s*100%/s);
    // Dead-overlay guard: if the marquee's measurement never fires, a
    // capped cell degrades to an ellipsis cut, never a silent hard clip.
    expect(scss).toMatch(
      /\.s-status-bar-version__static\s*\{[^}]*text-overflow:\s*ellipsis/s,
    );
    // The stale combined selector list (`.s-status-bar-version,
    // .s-status-bar-version-sep { nowrap }`) is gone — the dedicated
    // block owns the version cell's rules (2026-10-11 R1 cleanup).
    expect(scss).not.toMatch(/\.s-status-bar-version,\s*\n\s*\.s-status-bar-version-sep\s*\{/);
  });
});

// ── The title row's two-line metadata column ─────────────────────────────
describe("the status metadata column (2027-01-02 user direction)", () => {
  async function openCard(
    connectionInfo: Partial<HkConnectionInfo> | null,
    extra: Record<string, unknown> = {},
  ) {
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: connectionInfo === null ? null : { ...INFO, ...connectionInfo },
      ...extra,
    });
    await nextTick();
    tagOf(container).dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(panel, "popover opens on hover").toBeTruthy();
    return panel!;
  }

  it("stacks the latency above one merged protocol · region line and retires the two detail rows", async () => {
    const panel = await openCard({ latencyMs: 37 }, { latencyMs: 37 });
    const meta = panel.querySelector<HTMLElement>("[data-status-meta]");
    expect(meta, "the metadata column renders").toBeTruthy();
    expect(meta!.style.flexDirection, "latency over metadata, not side by side").toBe("column");
    expect(meta!.style.alignItems, "the column hugs the title row's right edge").toBe("flex-end");
    expect(meta!.style.marginLeft, "the column parks on the right edge without actions").toBe("auto");
    expect(meta!.children.length, "two lines only: latency then transport").toBe(2);
    expect(meta!.children[0].hasAttribute("data-status-latency")).toBe(true);
    expect(meta!.children[1].hasAttribute("data-status-transport")).toBe(true);
    const latency = meta!.querySelector<HTMLElement>("[data-status-latency]")!;
    const transport = meta!.querySelector<HTMLElement>("[data-status-transport]")!;
    expect(latency.textContent?.trim()).toBe("37 ms");
    expect(transport.textContent).toBe("HTTP poll · United States");
    expect(transport.title).toBe("HTTP poll · United States");
    expect(transport.querySelector("[data-status-protocol]")?.textContent).toBe("HTTP poll");
    expect(transport.querySelector("[data-status-network]")?.textContent).toBe("United States");
    // The retired standalone rows must not have left label-less ghosts.
    const text = panel.textContent ?? "";
    expect(text).not.toContain("Protocol");
    expect(text).not.toContain("Network");
    const rows = Array.from(panel.querySelectorAll<HTMLElement>("[data-status-bar-card] > div"))
      .filter((el) => el.style.alignItems === "baseline" && el.style.gap === "8px");
    expect(rows.length, "only the version detail row remains below the title").toBe(1);
    expect(rows[0].textContent).not.toContain("Protocol");
    expect(rows[0].textContent).not.toContain("Network");
  });

  it("keeps ASN and localhost facts appended to the merged network segment", async () => {
    const panel = await openCard({ tier: "ws", asn: 3462, isLocalhost: true }, { latencyMs: 12 });
    const transport = panel.querySelector<HTMLElement>("[data-status-transport]")!;
    expect(transport.textContent).toBe("WebSocket · United States · AS3462 · Local");
    const network = transport.querySelector<HTMLElement>("[data-status-network]")!;
    expect(network.textContent).toBe("United States · AS3462 · Local");
    expect(network.style.minWidth).toBe("0");
    expect(network.style.overflow).toBe("hidden");
    expect(network.style.textOverflow).toBe("ellipsis");
    expect(network.style.whiteSpace).toBe("nowrap");
  });

  it("bounds the column and lets only the region segment ellipsize a long value", async () => {
    const panel = await openCard({ asn: 1234567890, isLocalhost: true }, { latencyMs: 12 });
    const meta = panel.querySelector<HTMLElement>("[data-status-meta]")!;
    expect(meta.style.maxWidth).toBe("min(200px, 45vw)");
    expect(meta.style.minWidth).toBe("0");
    const transport = meta.querySelector<HTMLElement>("[data-status-transport]")!;
    expect(transport.style.whiteSpace).toBe("nowrap");
    expect(transport.title).toBe(transport.textContent);
    expect(transport.title).toContain("AS1234567890");
    const protocol = transport.querySelector<HTMLElement>("[data-status-protocol]")!;
    expect(protocol.style.flexShrink).toBe("0");
    expect(transport.querySelector<HTMLElement>("[data-status-network]")!.style.textOverflow)
      .toBe("ellipsis");
  });

  it("renders no latency line without a sample and invents no placeholder", async () => {
    const panel = await openCard({ latencyMs: null }, { latencyMs: null });
    const meta = panel.querySelector<HTMLElement>("[data-status-meta]")!;
    expect(meta.querySelector("[data-status-latency]")).toBeNull();
    expect(meta.children.length, "the transport line alone keeps the column").toBe(1);
    expect(meta.querySelector("[data-status-transport]")?.textContent).toBe("HTTP poll · United States");
    expect(panel.textContent).not.toContain(" ms");
  });

  it("keeps the warning-ink probing label in the protocol slot while connecting", async () => {
    const panel = await openCard(
      { tier: "poll" },
      { connectionStatus: "connecting", latencyMs: 37 },
    );
    const protocol = panel.querySelector<HTMLElement>("[data-status-protocol]")!;
    expect(protocol.textContent).toBe("Probing...");
    expect(protocol.style.color).toContain("warning");
    expect(panel.querySelector("[data-status-network]")?.textContent).toBe("United States");
    expect(panel.querySelector("[data-status-transport]")?.textContent).toBe("Probing... · United States");
  });

  it("composes the line from the existing localized tier and region labels", async () => {
    await setLocale("zh-Hans");
    try {
      const panel = await openCard({ tier: "poll", region: "CN" }, { latencyMs: 37 });
      const transport = panel.querySelector<HTMLElement>("[data-status-transport]")!;
      expect(transport.textContent).toBe("HTTP 轮询 · 中国大陆");
      expect(transport.title).toBe("HTTP 轮询 · 中国大陆");
    } finally {
      await setLocale("en");
    }
  });
});

// ── sentinel tiers: a local panel has no transport facts to show ──────────
describe("HkStatusBar sentinel tiers", () => {
  it("hides the protocol and network summary for the local sentinel", async () => {
    const container = mountBar({
      connectionStatus: "connected",
      connectionInfo: { ...INFO, tier: "none", region: "CN", latencyMs: 3 },
      latencyMs: 3,
      version: "0.1.0",
    });
    await nextTick();
    const tag = tagOf(container);
    tag.dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(panel, "popover opens on hover").toBeTruthy();
    const text = panel?.textContent ?? "";
    // Vacuity guard first: the connected status text renders in the panel.
    expect(text).toContain("Connected");
    // A local panel has no transport protocol nor a network region —
    // the summary line must not render at all for the sentinel tier.
    expect(text).not.toContain("Protocol");
    expect(text).not.toContain("Network");
    expect(text).not.toContain("HTTP");
    expect(panel?.querySelector("[data-status-transport]")).toBeNull();
    expect(panel?.querySelector("[data-status-protocol]")).toBeNull();
    expect(panel?.querySelector("[data-status-network]")).toBeNull();
    // The latency sample is still a fact and keeps its own line.
    expect(panel?.querySelector("[data-status-latency]")?.textContent?.trim()).toBe("3 ms");
  });

  it("hides the summary for the unknown sentinel tier too", async () => {
    const container = mountBar({
      connectionStatus: "connected",
      connectionInfo: { ...INFO, tier: "unknown", region: "CN", latencyMs: 5 },
      latencyMs: 5,
      version: "1.2.3",
    });
    await nextTick();
    const tag = tagOf(container);
    tag.dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(panel, "popover opens on hover").toBeTruthy();
    expect(panel?.textContent).toContain("Connected");
    expect(panel?.querySelector("[data-status-transport]")).toBeNull();
    expect(panel?.querySelector("[data-status-protocol]")).toBeNull();
    expect(panel?.querySelector("[data-status-network]")).toBeNull();
    expect(panel?.querySelector("[data-status-latency]")?.textContent?.trim()).toBe("5 ms");
  });
});

describe("the popover's icon column and its optical anchor (2026-12-31 user report)", () => {
  async function openCard(extra: Record<string, unknown> = {}) {
    const container = mountBar({
      version: "1.2.3",
      engineVersion: "0.5.0",
      connectionStatus: "connected",
      connectionInfo: INFO,
      ...extra,
    });
    await nextTick();
    tagOf(container).dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const panel = document.body.querySelector<HTMLElement>(".hk-popover-panel");
    expect(panel, "popover opens on hover").toBeTruthy();
    return panel!;
  }

  it("sits every icon on ONE 16px column so the label column shares a left edge", async () => {
    const panel = await openCard({
      dataStatus: "stale",
      dataLanes: [{ key: 1, label: "Lanes / roster", lastOkAt: 1_700_000_000_000 }],
    });
    const card = panel.querySelector<HTMLElement>("[data-status-bar-card]")!;
    // The heading's wider wifi glyph and the 12px detail glyphs used to
    // start their labels 5px apart (heading 14px icon + 9px gap vs
    // 12px + 6px); every icon now rides the same 16px column, glyph
    // centred, with every row on the same 8px gap — so every label
    // (heading included) lands 24px from its row's left edge.
    const iconCells = Array.from(card.querySelectorAll<HTMLElement>("span")).filter(
      (el) => el.style.width === "16px" && el.style.display === "inline-flex" && el.querySelector("svg"),
    );
    expect(
      iconCells.length,
      "heading wifi + panel + engine (+ stale lanes)",
    ).toBeGreaterThanOrEqual(4);
    for (const cell of iconCells) {
      expect(cell.style.justifyContent, "glyph centred in the column").toBe("center");
    }
    const heading = card.firstElementChild as HTMLElement;
    expect(heading.style.gap, "heading row joins the 16+8 column").toBe("8px");
    const detailRows = Array.from(card.querySelectorAll<HTMLDivElement>(":scope > div")).filter(
      (el) => el.style.gap === "8px" && el.style.alignItems === "baseline",
    );
    expect(detailRows.length, "panel/engine (+ stale lanes)").toBeGreaterThanOrEqual(3);
  });

  it("anchors the detail icons on the baseline's ideographic centre, not the font-metric row box", async () => {
    const panel = await openCard();
    const card = panel.querySelector<HTMLElement>("[data-status-bar-card]")!;
    const anchored = Array.from(card.querySelectorAll<HTMLElement>("span")).filter(
      (el) => el.style.alignSelf === "baseline" && el.style.width === "16px",
    );
    expect(anchored.length, "panel/engine icons (+ stale lanes)").toBeGreaterThanOrEqual(2);
    for (const cell of anchored) {
      expect(cell.style.alignItems, "glyph hangs off the cell's baseline edge").toBe("flex-end");
      const svg = cell.querySelector("svg")!;
      expect(svg.style.marginBottom, "-0.12em puts the icon centre at baseline - 0.38em").toBe("-0.12em");
    }
    // The heading is centre-aligned BY INTENT: a baseline item inside a
    // centre-aligned row would detach from the heading's optical band.
    const headingCell = card.firstElementChild?.querySelector<HTMLElement>("span");
    expect(headingCell?.style.alignSelf, "heading stays on the row centre").toBe("");
  });

  it("keeps the detail rows' baseline contract intact while the icons move", async () => {
    const panel = await openCard();
    const card = panel.querySelector<HTMLElement>("[data-status-bar-card]")!;
    const detailRows = Array.from(card.querySelectorAll<HTMLDivElement>(":scope > div")).filter(
      (el) => el.style.gap === "8px" && el.style.alignItems === "baseline",
    );
    expect(detailRows.length).toBeGreaterThanOrEqual(2);
    for (const row of detailRows) {
      expect(row.style.alignItems, "labels and values still share one baseline").toBe("baseline");
    }
  });
});
