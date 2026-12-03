// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref, type App } from "vue";

import { HkStatusBar } from "./HkStatusBar";
import { HK_CONNECTION_PROBE, HkConnectionStatus } from "./HkConnectionStatus";
import {
  __resetDataFreshnessForTests,
  registerDataLane,
  updateDataLane,
} from "../composables/useDataFreshness";
import type { HkConnectionInfo } from "./HkConnectionInfo";

/**
 * The YELLOW stale-data light (2026-12-03 ruling): the per-page refresh
 * button is retired, so the status light is the one user-visible signal that
 * a page's data stopped following. These tests pin the whole chain: the
 * dot's colour, the status word, the popover's lane rows, and the click that
 * re-runs the stale lanes instead of reloading the page.
 *
 * The composed shell (`HkConnectionStatus`) is mounted for the store-wiring
 * cases, so the freshness store's own plumbing is under test rather than
 * just the props.
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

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

function mounted(container: HTMLElement, app: App): HTMLElement {
  document.body.appendChild(container);
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

/** The composed footer, reading a CONNECTED probe from the injection. */
function mountShell(retryNow: () => void = () => {}): HTMLElement {
  const container = document.createElement("div");
  const app = createApp({ render: () => h(HkConnectionStatus, { version: "1.2.3" }) });
  app.provide(HK_CONNECTION_PROBE, {
    result: ref({
      connected: true,
      state: "connected" as const,
      transportTier: "poll",
      tier: "poll",
      latencyMs: 42,
      attemptNumber: 1,
      retryCount: 0,
      retryTotal: 3,
      countdown: 0,
    }),
    retryNow,
  });
  return mounted(container, app);
}

function mountBar(props: Record<string, unknown>): HTMLElement {
  const container = document.createElement("div");
  const app = createApp({ render: () => h(HkStatusBar, props) });
  return mounted(container, app);
}

function dotOf(container: HTMLElement): HTMLElement {
  const dot = container.querySelector<HTMLElement>(".s-status-bar-dot");
  if (!dot) throw new Error("the traffic-light dot did not render");
  return dot;
}

function tagOf(container: HTMLElement): HTMLElement {
  const tag = container.querySelector<HTMLElement>(".s-status-bar-tag");
  if (!tag) throw new Error("the status tag did not render");
  return tag;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  document.body.innerHTML = "";
  __resetDataFreshnessForTests();
});

describe("the status light's stale-data state", () => {
  it("is GREEN while every data lane is fresh", async () => {
    // MUT:stale-dot-always-yellow
    const key = registerDataLane(() => "Rows", () => {});
    updateDataLane(key, { state: "fresh" });
    const container = mountShell();
    await nextTick();
    expect(dotOf(container).style.background).toContain("success");
  });

  it("turns the dot YELLOW when a lane goes stale on a CONNECTED link", async () => {
    // The whole point of the ruling: the operator sees "data is old"
    // without ever clicking a refresh button. MUT:stale-dot-keeps-success-colour
    const key = registerDataLane(() => "Rows", () => {});
    const container = mountShell();
    await nextTick();
    updateDataLane(key, { state: "stale", reason: "failed", lastFailedAt: Date.now() });
    await nextTick();
    expect(dotOf(container).style.background).toContain("warning");
  });

  it("says 'Connected · data out of date' in the tag's accessible name while stale", async () => {
    // The word rides the compact tag's aria-label (the compact form shows no
    // inline text). MUT:stale-status-word-dropped
    const container = mountBar({
      version: "1.2.3",
      compact: true,
      connectionStatus: "connected",
      connectionInfo: INFO,
      dataStatus: "stale",
    });
    await nextTick();
    expect(tagOf(container).getAttribute("aria-label")).toContain("data out of date");
  });

  it("names the stale lane and its last update in the popover", async () => {
    // A bare yellow dot would leave the operator guessing WHICH data is
    // old and how old. MUT:stale-lane-rows-dropped
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "connected",
      connectionInfo: INFO,
      dataStatus: "stale",
      dataLanes: [{ key: 7, label: "Invoices", lastOkAt: Date.parse("2026-12-03T09:15:00") }],
    });
    await nextTick();
    // Open the popover the way a pointer does.
    tagOf(container).dispatchEvent(new MouseEvent("mouseenter"));
    await nextTick();
    const row = document.querySelector("[data-stale-lane]");
    expect(row).not.toBeNull();
    expect(row?.textContent).toContain("Invoices");
    // The row PRINTS when the lane last followed (the `lastSync` key's only
    // consumer must be readable, not a title tooltip), and the VALUE is the
    // lane's own clock — a sentence with an empty cell would pass a
    // wording-only pin. MUT:last-sync-hidden MUT:last-sync-value-dropped
    const expectedClock = new Date(Date.parse("2026-12-03T09:15:00")).toLocaleTimeString(
      undefined,
      { hour12: false },
    );
    expect(row?.textContent).toContain("Last updated");
    expect(row?.textContent).toContain(expectedClock);
  });

  it("re-runs the stale lanes when the yellow light is clicked, and does NOT touch the transport", async () => {
    // The retired refresh button's job, now invisible until it is needed.
    // MUT:stale-click-fires-nothing MUT:stale-click-retries-transport
    const poll = vi.fn();
    const retryNow = vi.fn();
    const key = registerDataLane(() => "Rows", poll);
    const container = mountShell(retryNow);
    await nextTick();
    updateDataLane(key, { state: "stale", reason: "failed" });
    await nextTick();
    tagOf(container).click();
    await nextTick();
    expect(poll).toHaveBeenCalledTimes(1);
    expect(retryNow).not.toHaveBeenCalled();
  });

  it("opens the popover when the yellow light is clicked, so the retry is visible", async () => {
    // A control that answers with an invisible request reads as dead (the
    // R2 finding): the click retries AND shows the lane rows.
    // MUT:stale-click-no-feedback
    const key = registerDataLane(() => "Rows", () => {});
    const container = mountShell();
    await nextTick();
    updateDataLane(key, { state: "stale", reason: "failed" });
    await nextTick();
    expect(document.querySelector("[data-stale-lane]")).toBeNull();
    tagOf(container).click();
    await nextTick();
    expect(document.querySelector("[data-stale-lane]")).not.toBeNull();
  });

  it("does not turn yellow while the link itself is down — the transport verdict outranks it", async () => {
    // A red light is a repair signal; a stale-data amber would hide it.
    // MUT:stale-overrides-disconnected
    const container = mountBar({
      version: "1.2.3",
      connectionStatus: "disconnected",
      connectionInfo: { ...INFO, state: "disconnected" },
      dataStatus: "stale",
    });
    await nextTick();
    expect(dotOf(container).style.background).toContain("error");
  });
});
