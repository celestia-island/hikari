// AI-generated: developed with the DeepSeek Harness agent (model deepseek-flash); human-directed.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref, type App } from "vue";

import { HkStatusBar } from "./HkStatusBar";
import type { HkConnectionInfo } from "./HkConnectionInfo";

/**
 * The YELLOW degraded light (2026-12-27 ruling): a link that still answers —
 * through a fallback lane, or with a poor round-trip — must read "the link
 * works, it is just slow" instead of the red "no lane works at all". These
 * tests pin the whole contract: the amber dot, the degraded word in the pill's
 * accessible name and in the popover heading, the refusal to retry a link
 * that already answered, and the recovery flash when the link turns healthy
 * again. (The italic hint row retired 2026-12-29: the amber heading word
 * alone carries the verdict — no explanatory sentence under it.)
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

const INFO: HkConnectionInfo = {
  state: "degraded",
  tier: "poll",
  quality: "poor",
  latencyMs: 1500,
  isLocalhost: false,
  region: "US",
  retryCount: 0,
  maxRetries: 3,
  asn: null,
  attemptNumber: 1,
  countdown: 0,
};

type BarStatus = "connected" | "degraded" | "disconnected" | "connecting" | "reconnecting";

function mounted(container: HTMLElement, app: App): HTMLElement {
  document.body.appendChild(container);
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

function mountBar(props: Record<string, unknown> = {}): HTMLElement {
  const container = document.createElement("div");
  const app = createApp({ render: () => h(HkStatusBar, props) });
  return mounted(container, app);
}

/** Mount with a reactive connectionStatus the test can drive through state
 *  transitions (the fixed-props mountBar cannot re-render). */
function mountReactiveStatus(initial: BarStatus, info: HkConnectionInfo = INFO) {
  const status = ref<BarStatus>(initial);
  const container = document.createElement("div");
  const app = createApp({
    render: () => h(HkStatusBar, { version: "1.2.3", connectionStatus: status.value, connectionInfo: info }),
  });
  mounted(container, app);
  return { container, status };
}

function tagOf(container: HTMLElement): HTMLElement {
  const tag = container.querySelector<HTMLElement>(".s-status-bar-tag");
  if (!tag) throw new Error("the status tag did not render");
  return tag;
}

function dotOf(container: HTMLElement): HTMLElement {
  const dot = container.querySelector<HTMLElement>(".s-status-bar-dot");
  if (!dot) throw new Error("the traffic-light dot did not render");
  return dot;
}

/** Open the details card the way a pointer does (hover on the pill). */
async function openCard(container: HTMLElement): Promise<HTMLElement> {
  tagOf(container).dispatchEvent(new MouseEvent("mouseenter"));
  await nextTick();
  const card = document.body.querySelector<HTMLElement>("[data-status-bar-card]");
  if (!card) throw new Error("the details card did not open");
  return card;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  document.body.innerHTML = "";
});

describe("the status light's degraded state", () => {
  it("paints the dot the WARNING amber, never the error red", async () => {
    // MUT:degraded-dot-red
    const container = mountBar({ version: "1.2.3", connectionStatus: "degraded", connectionInfo: INFO });
    await nextTick();
    expect(dotOf(container).style.background).toContain("warning");
    expect(dotOf(container).style.background).not.toContain("error");
  });

  it("says 'Connection degraded' in the compact accessible name", async () => {
    // A dot-only pill has no visible text: the word lives in the aria-label
    // (MUT:degraded-word-dropped).
    const container = mountBar({
      version: "1.2.3",
      compact: true,
      connectionStatus: "degraded",
      connectionInfo: INFO,
    });
    await nextTick();
    expect(tagOf(container).getAttribute("aria-label")).toBe("Connection degraded · 1.2.3");
  });

  it("heads the card with the degraded word and no explanatory row", async () => {
    // MUT:degraded-hint-lingers MUT:degraded-heading-stale
    const container = mountBar({ version: "1.2.3", connectionStatus: "degraded", connectionInfo: INFO });
    await nextTick();
    const card = await openCard(container);
    expect(card.textContent).toContain("Connection degraded");
    // 2026-12-29 user direction: the sentence under the heading is gone —
    // the amber heading word alone says "the link works, it is just slow"
    // (MUT:degraded-hint-lingers: these absence pins catch any hint row
    // that renders again).
    expect(card.querySelector("[data-degraded-hint]")).toBeNull();
    expect(card.textContent).not.toContain("The link is still up");
  });

  it("keeps the hint out of every other state", async () => {
    // No state shows a hint row any more; the connected light (the state
    // most prone to growing a "slow link" aside) must not show one either
    // (MUT:degraded-hint-everywhere).
    const connected = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: { ...INFO, state: "connected", quality: "good", latencyMs: 42 },
    });
    await nextTick();
    const card = await openCard(connected);
    expect(card.textContent).toContain("Connected");
    expect(card.querySelector("[data-degraded-hint]")).toBeNull();
  });

  it("does NOT retry on click — the link already answered — but still opens the card", async () => {
    // The retry is for a DEAD lane: retrying a link that just answered is a
    // silent no-op the operator reads as a dead control (MUT:degraded-click-retries).
    const onRetry = vi.fn();
    const onRefreshData = vi.fn();
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "degraded",
      connectionInfo: INFO,
      onRetry,
      onRefreshData,
    });
    await nextTick();
    tagOf(container).click();
    await nextTick();
    expect(onRetry).not.toHaveBeenCalled();
    // The stale-data action is a CONNECTED light's job; a degraded light
    // must not fire it either.
    expect(onRefreshData).not.toHaveBeenCalled();
    // The card is still reachable: one hover and the degraded heading shows,
    // with no hint row under it (MUT:degraded-hint-lingers).
    const card = await openCard(container);
    expect(card.querySelector("[data-degraded-hint]")).toBeNull();
  });

  it("renders no retry ladder and no click-to-retry row", async () => {
    // A degraded link has nothing to retry, so neither the "Retrying n / m"
    // row nor the disconnected fallback hint may appear (MUT:degraded-retry-ladder).
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "degraded",
      connectionInfo: INFO,
      attemptNumber: 2,
      countdown: 3,
      onRetry: vi.fn(),
    });
    await nextTick();
    const card = await openCard(container);
    expect(card.textContent).not.toContain("Retrying");
    expect(card.textContent).not.toContain("Click to retry");
    expect(card.querySelector("[data-status-actions]")).toBeNull();
  });

  it("flashes the background when the degraded link turns healthy again", async () => {
    // "Green" is the whole verdict: a degraded light is not green, so
    // leaving it for a healthy link IS a recovery and earns the flash
    // (MUT:degraded-no-recovery-flash).
    vi.useFakeTimers();
    const { container, status } = mountReactiveStatus("connected");
    await nextTick();
    status.value = "degraded";
    await nextTick();
    expect(tagOf(container).className).not.toContain("s-status-bar-tag-recovered");
    status.value = "connected";
    await nextTick();
    expect(tagOf(container).className).toContain("s-status-bar-tag-recovered");
    vi.advanceTimersByTime(1300);
    await nextTick();
    expect(tagOf(container).className).not.toContain("s-status-bar-tag-recovered");
  });

  it("stays quiet when the component OPENS degraded and only then connects", async () => {
    // The first connect of the component's life is not a recovery: nobody
    // saw this link go down. Same rule the connecting → connected open uses.
    vi.useFakeTimers();
    const { container, status } = mountReactiveStatus("degraded");
    await nextTick();
    status.value = "connected";
    await nextTick();
    expect(tagOf(container).className).not.toContain("s-status-bar-tag-recovered");
  });

  it("does not wear the in-flight pulse class (degraded is settled)", async () => {
    // The breathe pulse belongs to connecting/reconnecting; a degraded link
    // rests, so the operator can tell "waiting" from "slow" by motion.
    const container = mountBar({ version: "1.2.3", connectionStatus: "degraded", connectionInfo: INFO });
    await nextTick();
    expect(tagOf(container).className).not.toContain("s-status-bar-tag-reconnecting");
  });

  it("colors the latency chip with the shared thresholds", async () => {
    // The ONE latency ladder: <= 120 and <= 350 read as healthy, <= 900 is
    // the warning tint, and only a > 900ms round-trip is the error ink
    // (MUT:latency-chip-stale-thresholds).
    const cases: Array<{ latency: number; ink: string }> = [
      { latency: 120, ink: "success" },
      { latency: 121, ink: "success" },
      { latency: 350, ink: "success" },
      { latency: 351, ink: "warning" },
      { latency: 900, ink: "warning" },
      { latency: 901, ink: "error" },
    ];
    for (const { latency, ink } of cases) {
      const container = mountBar({
        version: "1.2.3",
        connectionStatus: "connected",
        connectionInfo: { ...INFO, state: "connected", latencyMs: latency, quality: "good" },
        latencyMs: latency,
      });
      await nextTick();
      const card = await openCard(container);
      const chip = Array.from(card.querySelectorAll<HTMLElement>("span")).find((span) =>
        (span.textContent ?? "").trim().endsWith(" ms"),
      );
      expect(chip, latency + "ms chip renders").toBeTruthy();
      expect(chip!.style.color, latency + "ms chip ink").toContain(ink);
      app_unmount_last();
    }
  });
});

/** Unmount the most recently mounted app (the latency sweep mounts one per
 *  case; the shared afterEach covers the rest). */
function app_unmount_last() {
  const entry = mounts.pop();
  if (!entry) return;
  entry.app.unmount();
  entry.container.remove();
}
